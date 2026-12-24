import { Request, Response } from "express";
import { ObjectId } from "mongodb";
import { Resend } from "resend";
import {
  DEFAULT_DUE_DAYS,
  addBillingCycleToDateString,
  addDaysToDateString,
  escapeRegex,
  getCurrentMonthRangeJakarta,
  getJakartaDateString,
  isInvoiceOverdue,
  parseObjectId,
  parsePagination,
  sendApiError,
} from "../utils/invoice";
import {
  ensureSchoolDatabase,
  generateNextInvoiceNumber,
  getDashboardDb,
} from "../utils/db";
import { generateInvoicePdfBuffer } from "../utils/pdf";
import { buildInvoiceReminderEmail } from "../utils/emailTemplate";
import {
  BillingCycle,
  PricedInvoiceItem,
  calculateInvoicePricing,
} from "../utils/pricing";
import { SchoolDocument } from "./schoolsController";

export interface InvoiceDocument {
  number: string;
  schoolId: ObjectId;
  schoolName: string;
  billingCycle: BillingCycle;
  discountPercent: number;
  taxPercent: number;
  items: PricedInvoiceItem[];
  subtotal: number;
  tax: number;
  total: number;
  status: "unpaid" | "paid" | "cancelled";
  issuedDate: string;
  issuedAt: Date;
  dueDate: string;
  paidAt: Date | null;
  paidDate: string | null;
  createdAt: Date;
  updatedAt: Date;
}

const REMINDER_COOLDOWN_MS = 24 * 60 * 60 * 1000;

export const previewInvoice = async (req: Request, res: Response) => {
  try {
    const { billingCycle, moduleIds } = req.body as {
      billingCycle: BillingCycle;
      moduleIds: string[];
    };

    const pricing = calculateInvoicePricing(billingCycle, moduleIds);
    const issuedDate = getJakartaDateString();
    const dueDate = addDaysToDateString(issuedDate, DEFAULT_DUE_DAYS);

    return res.status(200).json({
      success: true,
      data: {
        items: pricing.items.map(({ moduleId, name, amount }) => ({
          moduleId,
          name,
          amount,
        })),
        discountPercent: pricing.discountPercent,
        subtotal: pricing.subtotal,
        taxPercent: pricing.taxPercent,
        tax: pricing.tax,
        total: pricing.total,
        dueDate,
      },
    });
  } catch (error) {
    console.error("previewInvoice failed:", error);
    return sendApiError(res, 500, "INTERNAL_ERROR", "Terjadi kesalahan server");
  }
};

export const getInvoiceStats = async (req: Request, res: Response) => {
  try {
    const db = await getDashboardDb();
    const invoicesCol = db.collection<InvoiceDocument>("invoices");

    const now = new Date();
    const todayJakarta = getJakartaDateString(now);
    const { monthStart, nextMonthStart } = getCurrentMonthRangeJakarta(now);

    const [monthlyAgg, pendingCount, overdueCount] = await Promise.all([
      invoicesCol
        .aggregate<{ _id: string; totalAmount: number }>([
          {
            $match: {
              status: { $ne: "cancelled" },
              issuedDate: { $gte: monthStart, $lt: nextMonthStart },
            },
          },
          {
            $group: {
              _id: "$status",
              totalAmount: { $sum: "$total" },
            },
          },
        ])
        .toArray(),
      invoicesCol.countDocuments({ status: "unpaid" }),
      invoicesCol.countDocuments({
        status: "unpaid",
        dueDate: { $lt: todayJakarta },
      }),
    ]);

    let billedThisMonth = 0;
    let paidThisMonth = 0;
    for (const row of monthlyAgg) {
      billedThisMonth += row.totalAmount;
      if (row._id === "paid") {
        paidThisMonth += row.totalAmount;
      }
    }

    return res.status(200).json({
      success: true,
      data: {
        billedThisMonth,
        paidThisMonth,
        pendingCount,
        overdueCount,
      },
    });
  } catch (error) {
    console.error("getInvoiceStats failed:", error);
    return sendApiError(res, 500, "INTERNAL_ERROR", "Terjadi kesalahan server");
  }
};

export const getInvoices = async (req: Request, res: Response) => {
  try {
    const db = await getDashboardDb();
    const invoicesCol = db.collection<InvoiceDocument>("invoices");

    const filter: Record<string, unknown> = {};
    const status = typeof req.query.status === "string" ? req.query.status.trim() : "";
    if (status && ["unpaid", "paid", "cancelled"].includes(status)) {
      filter.status = status;
    }

    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
    if (search) {
      const regex = new RegExp(escapeRegex(search), "i");
      filter.$or = [{ number: regex }, { schoolName: regex }];
    }

    const { page, limit, skip } = parsePagination(
      req.query as Record<string, unknown>,
    );

    const [docs, total] = await Promise.all([
      invoicesCol
        .find(filter)
        .sort({ issuedAt: -1 })
        .skip(skip)
        .limit(limit)
        .toArray(),
      invoicesCol.countDocuments(filter),
    ]);

    const todayJakarta = getJakartaDateString();
    const data = docs.map((doc) => ({
      id: doc._id.toString(),
      number: doc.number,
      school: {
        id: doc.schoolId.toString(),
        name: doc.schoolName,
      },
      moduleCount: doc.items.length,
      billingCycle: doc.billingCycle,
      total: doc.total,
      dueDate: doc.dueDate,
      status: doc.status,
      isOverdue: isInvoiceOverdue(doc.status, doc.dueDate, todayJakarta),
    }));

    return res.status(200).json({
      success: true,
      data,
      meta: { page, limit, total },
    });
  } catch (error) {
    console.error("getInvoices failed:", error);
    return sendApiError(res, 500, "INTERNAL_ERROR", "Terjadi kesalahan server");
  }
};

export const createInvoice = async (req: Request, res: Response) => {
  try {
    const { schoolId: rawSchoolId, billingCycle, moduleIds } = req.body as {
      schoolId: string;
      billingCycle: BillingCycle;
      moduleIds: string[];
    };

    const schoolId = parseObjectId(rawSchoolId);
    if (!schoolId) {
      return sendApiError(
        res,
        400,
        "VALIDATION_ERROR",
        "schoolId tidak valid.",
        "schoolId",
      );
    }

    const db = await getDashboardDb();
    const school = await db
      .collection<SchoolDocument>("schools")
      .findOne({ _id: schoolId });

    if (!school) {
      return sendApiError(
        res,
        404,
        "NOT_FOUND",
        "Sekolah tidak ditemukan.",
        "schoolId",
      );
    }

    const invoicesCol = db.collection<InvoiceDocument>("invoices");

    const existingUnpaid = await invoicesCol.findOne({
      schoolId,
      billingCycle,
      status: "unpaid",
    });
    if (existingUnpaid) {
      return sendApiError(
        res,
        409,
        "UNPAID_INVOICE_EXISTS",
        "Sekolah masih memiliki invois yang belum dibayar untuk siklus yang sama.",
      );
    }

    const pricing = calculateInvoicePricing(billingCycle, moduleIds);
    const oneTimeIds = pricing.items
      .filter((item) => item.type === "one_time")
      .map((item) => item.moduleId);

    if (oneTimeIds.length > 0) {
      const billedOneTime = await invoicesCol.findOne({
        schoolId,
        status: { $ne: "cancelled" },
        "items.moduleId": { $in: oneTimeIds },
      });
      if (billedOneTime) {
        return sendApiError(
          res,
          409,
          "ONE_TIME_MODULE_ALREADY_BILLED",
          "Modul sekali bayar sudah pernah ditagihkan untuk sekolah ini.",
          "moduleIds",
        );
      }
    }

    const now = new Date();
    const issuedDate = getJakartaDateString(now);
    const dueDate = addDaysToDateString(issuedDate, DEFAULT_DUE_DAYS);
    const number = await generateNextInvoiceNumber(db, now);

    const invoiceDoc: InvoiceDocument = {
      number,
      schoolId,
      schoolName: school.name,
      billingCycle: pricing.billingCycle,
      discountPercent: pricing.discountPercent,
      taxPercent: pricing.taxPercent,
      items: pricing.items,
      subtotal: pricing.subtotal,
      tax: pricing.tax,
      total: pricing.total,
      status: "unpaid",
      issuedDate,
      issuedAt: now,
      dueDate,
      paidAt: null,
      paidDate: null,
      createdAt: now,
      updatedAt: now,
    };

    const insertResult = await invoicesCol.insertOne(invoiceDoc);

    return res.status(201).json({
      success: true,
      data: {
        id: insertResult.insertedId.toString(),
        number,
        total: pricing.total,
        status: "unpaid",
        dueDate,
      },
    });
  } catch (error) {
    console.error("createInvoice failed:", error);
    return sendApiError(res, 500, "INTERNAL_ERROR", "Terjadi kesalahan server");
  }
};

export const getInvoicePdf = async (req: Request, res: Response) => {
  try {
    const rawId = typeof req.params.id === "string" ? req.params.id : "";
    const invoiceId = parseObjectId(rawId);
    if (!invoiceId) {
      return sendApiError(
        res,
        400,
        "VALIDATION_ERROR",
        "ID invois tidak valid.",
        "id",
      );
    }

    const db = await getDashboardDb();
    const invoice = await db
      .collection<InvoiceDocument>("invoices")
      .findOne({ _id: invoiceId });

    if (!invoice) {
      return sendApiError(res, 404, "NOT_FOUND", "Invois tidak ditemukan.");
    }

    const school = await db
      .collection<SchoolDocument>("schools")
      .findOne({ _id: invoice.schoolId });

    const pdfBuffer = generateInvoicePdfBuffer({
      number: invoice.number,
      schoolName: invoice.schoolName,
      npsn: school?.npsn,
      picName: school?.pic?.name,
      picEmail: school?.pic?.email,
      billingCycle: invoice.billingCycle,
      issuedDate: invoice.issuedDate,
      dueDate: invoice.dueDate,
      status: invoice.status,
      items: invoice.items,
      subtotal: invoice.subtotal,
      discountPercent: invoice.discountPercent,
      taxPercent: invoice.taxPercent,
      tax: invoice.tax,
      total: invoice.total,
    });

    const safeFileName = invoice.number.replace(/\//g, "-");
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${safeFileName}.pdf"`,
    );
    return res.status(200).send(pdfBuffer);
  } catch (error) {
    console.error("getInvoicePdf failed:", error);
    return sendApiError(res, 500, "INTERNAL_ERROR", "Terjadi kesalahan server");
  }
};

export const payInvoice = async (req: Request, res: Response) => {
  try {
    const rawId = typeof req.params.id === "string" ? req.params.id : "";
    const invoiceId = parseObjectId(rawId);
    if (!invoiceId) {
      return sendApiError(
        res,
        400,
        "VALIDATION_ERROR",
        "ID invois tidak valid.",
        "id",
      );
    }

    const { amount, paidAt: paidAtRaw, method, note } = req.body as {
      amount: number;
      paidAt: string;
      method: string;
      note?: string;
    };

    const db = await getDashboardDb();
    const invoicesCol = db.collection<InvoiceDocument>("invoices");
    const invoice = await invoicesCol.findOne({ _id: invoiceId });

    if (!invoice) {
      return sendApiError(res, 404, "NOT_FOUND", "Invois tidak ditemukan.");
    }

    if (invoice.status === "paid") {
      return sendApiError(
        res,
        409,
        "INVOICE_ALREADY_PAID",
        "Invois sudah berstatus lunas.",
      );
    }

    if (invoice.status === "cancelled") {
      return sendApiError(
        res,
        409,
        "INVOICE_CANCELLED",
        "Invois sudah dibatalkan.",
      );
    }

    if (amount !== invoice.total) {
      return sendApiError(
        res,
        422,
        "AMOUNT_MISMATCH",
        "Nominal pembayaran tidak sama dengan total tagihan.",
        "amount",
      );
    }

    const now = new Date();
    const paidDateObj = new Date(paidAtRaw);
    const paidDate = getJakartaDateString(paidDateObj);

    // Transisi status atomik untuk mencegah konfirmasi ganda paralel
    const updatedInvoice = await invoicesCol.findOneAndUpdate(
      { _id: invoiceId, status: "unpaid" },
      {
        $set: {
          status: "paid",
          paidAt: paidDateObj,
          paidDate,
          updatedAt: now,
        },
      },
      { returnDocument: "after" },
    );

    if (!updatedInvoice) {
      return sendApiError(
        res,
        409,
        "INVOICE_ALREADY_PAID",
        "Invois sudah berstatus lunas.",
      );
    }

    await db.collection("payments").insertOne({
      invoiceId,
      schoolId: invoice.schoolId,
      amount,
      method,
      note: note ?? null,
      paidAt: paidDateObj,
      confirmedBy: req.user?._id ?? null,
      gatewayRef: null,
      createdAt: now,
    });

    const schoolsCol = db.collection<SchoolDocument>("schools");
    const school = await schoolsCol.findOne({ _id: invoice.schoolId });
    const todayJakarta = getJakartaDateString(now);
    const baseDate =
      school?.subscriptionEndsAt && school.subscriptionEndsAt > todayJakarta
        ? school.subscriptionEndsAt
        : paidDate;
    const subscriptionEndsAt = addBillingCycleToDateString(
      baseDate,
      invoice.billingCycle,
    );

    const schoolNameForDb = school?.name ?? invoice.schoolName;
    const provisionedDbName = await ensureSchoolDatabase({
      schoolId: invoice.schoolId.toString(),
      name: schoolNameForDb,
      npsn: school?.npsn ?? "",
      level: school?.level ?? "",
      billingCycle: invoice.billingCycle,
      modules: school?.modules ?? invoice.items.map((item) => item.moduleId),
      subscriptionEndsAt,
      pic: school?.pic ?? { name: "", email: "", whatsapp: "" },
      existingDbName: school?.dbName ?? null,
    });

    await schoolsCol.updateOne(
      { _id: invoice.schoolId },
      {
        $set: {
          status: "paid",
          dbName: provisionedDbName,
          subscriptionEndsAt,
          updatedAt: now,
        },
      },
    );

    return res.status(200).json({
      success: true,
      data: {
        invoiceId: invoiceId.toString(),
        status: "paid",
        dbName: provisionedDbName,
      },
    });
  } catch (error) {
    console.error("payInvoice failed:", error);
    return sendApiError(res, 500, "INTERNAL_ERROR", "Terjadi kesalahan server");
  }
};

export const sendInvoiceReminder = async (req: Request, res: Response) => {
  try {
    const rawId = typeof req.params.id === "string" ? req.params.id : "";
    const invoiceId = parseObjectId(rawId);
    if (!invoiceId) {
      return sendApiError(
        res,
        400,
        "VALIDATION_ERROR",
        "ID invois tidak valid.",
        "id",
      );
    }

    const channels: Array<"email" | "whatsapp"> = req.body?.channels?.length
      ? req.body.channels
      : ["email"];

    const db = await getDashboardDb();
    const invoice = await db
      .collection<InvoiceDocument>("invoices")
      .findOne({ _id: invoiceId });

    if (!invoice) {
      return sendApiError(res, 404, "NOT_FOUND", "Invois tidak ditemukan.");
    }

    if (invoice.status === "paid") {
      return sendApiError(
        res,
        409,
        "INVOICE_ALREADY_PAID",
        "Invois sudah lunas.",
      );
    }

    if (invoice.status === "cancelled") {
      return sendApiError(
        res,
        409,
        "INVOICE_CANCELLED",
        "Invois sudah dibatalkan.",
      );
    }

    const now = new Date();
    const cooldownCutoff = new Date(now.getTime() - REMINDER_COOLDOWN_MS);
    const remindersCol = db.collection("invoice_reminders");

    const recentReminder = await remindersCol.findOne({
      invoiceId,
      channel: { $in: channels },
      status: "sent",
      sentAt: { $gte: cooldownCutoff },
    });

    if (recentReminder) {
      return sendApiError(
        res,
        429,
        "REMINDER_COOLDOWN",
        "Pengingat baru saja dikirim. Silakan coba lagi setelah 24 jam.",
      );
    }

    const school = await db
      .collection<SchoolDocument>("schools")
      .findOne({ _id: invoice.schoolId });

    const resendApiKey = process.env.RESEND_API_KEY;
    const resendFrom =
      process.env.RESEND_FROM_EMAIL ?? "SIMS Admin <onboarding@resend.dev>";

    for (const channel of channels) {
      let status: "sent" | "failed" = "sent";
      let errorMessage: string | null = null;

      if (channel === "email" && resendApiKey && school?.pic?.email) {
        try {
          const resend = new Resend(resendApiKey);
          const emailContent = buildInvoiceReminderEmail({
            invoiceNumber: invoice.number,
            schoolName: invoice.schoolName,
            picName: school.pic.name,
            billingCycle: invoice.billingCycle,
            dueDate: invoice.dueDate,
            items: invoice.items,
            subtotal: invoice.subtotal,
            discountPercent: invoice.discountPercent,
            taxPercent: invoice.taxPercent,
            tax: invoice.tax,
            total: invoice.total,
          });
          const { error: resendError } = await resend.emails.send({
            from: resendFrom,
            to: school.pic.email,
            subject: emailContent.subject,
            html: emailContent.html,
            text: emailContent.text,
          });
          if (resendError) {
            status = "failed";
            errorMessage = resendError.message ?? "Gagal mengirim email.";
          }
        } catch (err) {
          status = "failed";
          errorMessage =
            err instanceof Error ? err.message : "Gagal mengirim email.";
        }
      }

      await remindersCol.insertOne({
        invoiceId,
        channel,
        status,
        errorMessage,
        sentBy: req.user?._id ?? null,
        sentAt: now,
      });

      if (status === "failed") {
        return sendApiError(
          res,
          502,
          "REMINDER_DELIVERY_FAILED",
          `Pengiriman pengingat via ${channel} gagal: ${errorMessage}`,
        );
      }
    }

    return res.status(200).json({
      success: true,
      data: {
        sentAt: now.toISOString(),
        channels,
      },
    });
  } catch (error) {
    console.error("sendInvoiceReminder failed:", error);
    return sendApiError(res, 500, "INTERNAL_ERROR", "Terjadi kesalahan server");
  }
};
