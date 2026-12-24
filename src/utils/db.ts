import { Db } from "mongodb";
import clientPromise from "../lib/mongodb";
import { getJakartaDateString } from "./invoice";

export async function getDashboardDb(): Promise<Db> {
  const dbName = process.env.DB_DASHBOARD_ADMIN;
  if (!dbName) {
    throw new Error("DB_DASHBOARD_ADMIN is not configured");
  }
  const client = await clientPromise;
  return client.db(dbName);
}

/**
 * Menghasilkan nomor invois unik berurutan per tahun dengan format INV/SIMS/YYYY/MM/NNNN.
 */
export async function generateNextInvoiceNumber(
  db: Db,
  issuedAt: Date = new Date(),
): Promise<string> {
  const jakartaDate = getJakartaDateString(issuedAt);
  const [yearStr, monthStr] = jakartaDate.split("-");
  const year = Number(yearStr);

  const sequenceDoc = await db
    .collection<{ year: number; lastNumber: number }>("invoice_sequences")
    .findOneAndUpdate(
      { year },
      { $inc: { lastNumber: 1 } },
      { upsert: true, returnDocument: "after" },
    );

  const seq = sequenceDoc?.lastNumber ?? 1;
  const paddedSeq = String(seq).padStart(4, "0");

  return `INV/SIMS/${yearStr}/${monthStr}/${paddedSeq}`;
}
