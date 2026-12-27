import { Request, Response } from "express";
import { Db, MongoServerError } from "mongodb";
import {
  DEFAULT_DUE_DAYS,
  addDaysToDateString,
  escapeRegex,
  getJakartaDateString,
  parseObjectId,
  parsePagination,
  sendApiError,
} from "../utils/invoice";
import { generateNextInvoiceNumber, getDashboardDb } from "../utils/db";
import { BillingCycle, calculateInvoicePricing } from "../utils/pricing";

export interface SchoolDocument {
  name: string;
  npsn: string;
  level: string;
  address: string | null;
  studentCount: number | null;
  billingCycle: BillingCycle;
  pic: {
    name: string;
    email: string;
    whatsapp: string;
  };
  modules: string[];
  status: "unpaid" | "paid" | "cancelled";
  dbName?: string | null;
  subscriptionEndsAt: string | null;
  createdAt: Date;
  updatedAt: Date;
}

let schoolIndexesEnsured = false;

async function ensureSchoolIndexes(db: Db) {
  if (schoolIndexesEnsured) return;
  await db.collection("schools").createIndex({ npsn: 1 }, { unique: true });
  await db.collection("schools").createIndex({ status: 1 });
  schoolIndexesEnsured = true;
}

export const createSchool = async (req: Request, res: Response) => {
  try {
    const body = req.body ?? {};
    const name: string = (body.name ?? body.schoolName).trim();
    const npsn: string = body.npsn.trim();
    const level: string = body.level ?? body.educationLevel;
    const address: string | null = body.address?.trim() || null;
    const studentCount: number | null =
      typeof body.studentCount === "number" ? body.studentCount : null;
    const billingCycle: BillingCycle = body.billingCycle;
    const pic = {
      name: body.pic.name.trim(),
      email: body.pic.email.trim(),
      whatsapp: body.pic.whatsapp.trim(),
    };
    const moduleIds: string[] = body.moduleIds ?? body.modules;

    const db = await getDashboardDb();
    await ensureSchoolIndexes(db);

    const schoolsCol = db.collection<SchoolDocument>("schools");
    const existing = await schoolsCol.findOne({ npsn });
    if (existing) {
      return sendApiError(
        res,
        409,
        "NPSN_EXISTS",
        "NPSN sudah terdaftar",
        "npsn",
      );
    }

    const pricing = calculateInvoicePricing(billingCycle, moduleIds);
    const now = new Date();
    const issuedDate = getJakartaDateString(now);
    const dueDate = addDaysToDateString(issuedDate, DEFAULT_DUE_DAYS);

    const schoolDoc: SchoolDocument = {
      name,
      npsn,
      level,
      address,
      studentCount,
      billingCycle,
      pic,
      modules: moduleIds,
      status: "unpaid",
      subscriptionEndsAt: null,
      createdAt: now,
      updatedAt: now,
    };

    let schoolInsertResult;
    try {
      schoolInsertResult = await schoolsCol.insertOne(schoolDoc);
    } catch (err) {
      if (err instanceof MongoServerError && err.code === 11000) {
        return sendApiError(
          res,
          409,
          "NPSN_EXISTS",
          "NPSN sudah terdaftar",
          "npsn",
        );
      }
      throw err;
    }

    const schoolId = schoolInsertResult.insertedId;

    try {
      const invoiceNumber = await generateNextInvoiceNumber(db, now);
      const invoiceDoc = {
        number: invoiceNumber,
        schoolId,
        schoolName: name,
        billingCycle: pricing.billingCycle,
        discountPercent: pricing.discountPercent,
        taxPercent: pricing.taxPercent,
        items: pricing.items,
        subtotal: pricing.subtotal,
        tax: pricing.tax,
        total: pricing.total,
        status: "unpaid" as const,
        issuedDate,
        issuedAt: now,
        dueDate,
        paidAt: null,
        paidDate: null,
        createdAt: now,
        updatedAt: now,
      };

      const invoiceInsertResult = await db
        .collection("invoices")
        .insertOne(invoiceDoc);

      return res.status(201).json({
        success: true,
        message: "Mitra sekolah berhasil ditambahkan dan invois diterbitkan.",
        data: {
          schoolId: schoolId.toString(),
          invoiceId: invoiceInsertResult.insertedId.toString(),
          invoiceNumber,
          total: pricing.total,
        },
      });
    } catch (invoiceError) {
      // Compensating rollback agar sekolah & invois pertama selalu konsisten
      await schoolsCol.deleteOne({ _id: schoolId }).catch(() => undefined);
      throw invoiceError;
    }
  } catch (error) {
    console.error("createSchool failed:", error);
    return sendApiError(res, 500, "INTERNAL_ERROR", "Terjadi kesalahan server");
  }
};

export const getSchoolStats = async (req: Request, res: Response) => {
  try {
    const db = await getDashboardDb();
    const schoolsCol = db.collection("schools");

    const grouped = await schoolsCol
      .aggregate<{ _id: string; count: number }>([
        { $group: { _id: "$status", count: { $sum: 1 } } },
      ])
      .toArray();

    const counts: Record<string, number> = {
      unpaid: 0,
      paid: 0,
      cancelled: 0,
    };
    let total = 0;

    for (const row of grouped) {
      total += row.count;
      if (row._id in counts) {
        counts[row._id] = row.count;
      }
    }

    return res.status(200).json({
      success: true,
      data: {
        total,
        unpaid: counts.unpaid,
        paid: counts.paid,
        cancelled: counts.cancelled,
      },
    });
  } catch (error) {
    console.error("getSchoolStats failed:", error);
    return sendApiError(res, 500, "INTERNAL_ERROR", "Terjadi kesalahan server");
  }
};

export const getSchools = async (req: Request, res: Response) => {
  try {
    const db = await getDashboardDb();
    const schoolsCol = db.collection<SchoolDocument>("schools");

    const filter: Record<string, unknown> = {};
    const status = typeof req.query.status === "string" ? req.query.status.trim() : "";
    if (status && ["unpaid", "paid", "cancelled"].includes(status)) {
      filter.status = status;
    }

    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
    if (search) {
      const regex = new RegExp(escapeRegex(search), "i");
      filter.$or = [{ name: regex }, { npsn: regex }];
    }

    const { page, limit, skip } = parsePagination(
      req.query as Record<string, unknown>,
    );

    const [docs, total] = await Promise.all([
      schoolsCol
        .find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .toArray(),
      schoolsCol.countDocuments(filter),
    ]);

    const data = docs.map((doc) => ({
      id: doc._id.toString(),
      name: doc.name,
      npsn: doc.npsn,
      level: doc.level,
      address: doc.address ?? null,
      pic: doc.pic
        ? {
            name: doc.pic.name,
            email: doc.pic.email,
            whatsapp: doc.pic.whatsapp,
          }
        : null,
      studentCount: doc.studentCount ?? null,
      modules: doc.modules,
      status: doc.status,
      billingCycle: doc.billingCycle,
    }));

    return res.status(200).json({
      success: true,
      data,
      meta: { page, limit, total },
    });
  } catch (error) {
    console.error("getSchools failed:", error);
    return sendApiError(res, 500, "INTERNAL_ERROR", "Terjadi kesalahan server");
  }
};

export const getSchoolById = async (req: Request, res: Response) => {
  try {
    const rawId = typeof req.params.id === "string" ? req.params.id : "";
    const schoolId = parseObjectId(rawId);
    if (!schoolId) {
      return sendApiError(
        res,
        400,
        "VALIDATION_ERROR",
        "ID sekolah tidak valid.",
        "id",
      );
    }

    const db = await getDashboardDb();
    const doc = await db
      .collection<SchoolDocument>("schools")
      .findOne({ _id: schoolId });

    if (!doc) {
      return sendApiError(
        res,
        404,
        "NOT_FOUND",
        "Sekolah tidak ditemukan.",
      );
    }

    return res.status(200).json({
      success: true,
      data: {
        id: doc._id.toString(),
        name: doc.name,
        npsn: doc.npsn,
        level: doc.level,
        address: doc.address ?? null,
        studentCount: doc.studentCount ?? null,
        status: doc.status,
        billingCycle: doc.billingCycle,
        pic: doc.pic,
        modules: doc.modules,
      },
    });
  } catch (error) {
    console.error("getSchoolById failed:", error);
    return sendApiError(res, 500, "INTERNAL_ERROR", "Terjadi kesalahan server");
  }
};

export const updateSchoolModules = async (req: Request, res: Response) => {
  try {
    const rawId = typeof req.params.id === "string" ? req.params.id : "";
    const schoolId = parseObjectId(rawId);
    if (!schoolId) {
      return sendApiError(
        res,
        400,
        "VALIDATION_ERROR",
        "ID sekolah tidak valid.",
        "id",
      );
    }

    const moduleIds: string[] = req.body.moduleIds ?? req.body.modules;
    const db = await getDashboardDb();
    const result = await db.collection("schools").updateOne(
      { _id: schoolId },
      { $set: { modules: moduleIds, updatedAt: new Date() } },
    );

    if (result.matchedCount === 0) {
      return sendApiError(
        res,
        404,
        "NOT_FOUND",
        "Sekolah tidak ditemukan.",
      );
    }

    return res.status(200).json({
      success: true,
      data: {
        schoolId: schoolId.toString(),
        modules: moduleIds,
      },
    });
  } catch (error) {
    console.error("updateSchoolModules failed:", error);
    return sendApiError(res, 500, "INTERNAL_ERROR", "Terjadi kesalahan server");
  }
};
