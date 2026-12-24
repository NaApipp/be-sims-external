import { Db } from "mongodb";
import clientPromise from "../lib/mongodb";
import { formatSchoolDbName, getJakartaDateString } from "./invoice";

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

export interface ProvisionSchoolDbInput {
  schoolId: string;
  name: string;
  npsn: string;
  level: string;
  billingCycle: string;
  modules: string[];
  subscriptionEndsAt: string;
  pic: {
    name: string;
    email: string;
    whatsapp: string;
  };
  existingDbName?: string | null;
}

/**
 * Membuat database MongoDB baru sesuai nama sekolah (idempoten) saat status berubah menjadi paid.
 */
export async function ensureSchoolDatabase(
  input: ProvisionSchoolDbInput,
): Promise<string> {
  const dbName =
    input.existingDbName || formatSchoolDbName(input.name, input.schoolId);
  const client = await clientPromise;
  const schoolDb = client.db(dbName);
  const now = new Date();

  await schoolDb.collection<{ _id: string }>("school_profile").updateOne(
    { _id: "profile" },
    {
      $set: {
        schoolId: input.schoolId,
        name: input.name,
        npsn: input.npsn,
        level: input.level,
        billingCycle: input.billingCycle,
        modules: input.modules,
        subscriptionEndsAt: input.subscriptionEndsAt,
        pic: input.pic,
        updatedAt: now,
      },
      $setOnInsert: {
        createdAt: now,
      },
    },
    { upsert: true },
  );

  return dbName;
}
