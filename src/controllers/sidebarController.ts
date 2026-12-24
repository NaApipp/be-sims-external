import { Request, Response } from "express";
import { sendApiError } from "../utils/invoice";
import { getDashboardDb } from "../utils/db";

export const getSidebarCounts = async (req: Request, res: Response) => {
  try {
    const db = await getDashboardDb();

    const [consultations, schools, unpaidInvoices] = await Promise.all([
      db.collection("lp_message").countDocuments(),
      db.collection("schools").countDocuments(),
      db.collection("invoices").countDocuments({ status: "unpaid" }),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        consultations,
        schools,
        unpaidInvoices,
        faqs: null,
      },
    });
  } catch (error) {
    console.error("getSidebarCounts failed:", error);
    return sendApiError(res, 500, "INTERNAL_ERROR", "Terjadi kesalahan server");
  }
};
