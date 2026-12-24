import { ObjectId } from "mongodb";
import { BillingCycle } from "./pricing";

export const JAKARTA_TIME_ZONE = "Asia/Jakarta";
export const DEFAULT_DUE_DAYS = 14;

/**
 * Mengambil tanggal kalender (YYYY-MM-DD) pada zona waktu Asia/Jakarta.
 */
export function getJakartaDateString(date: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: JAKARTA_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const year = parts.find((p) => p.type === "year")?.value;
  const month = parts.find((p) => p.type === "month")?.value;
  const day = parts.find((p) => p.type === "day")?.value;

  return `${year}-${month}-${day}`;
}

/**
 * Menambahkan sejumlah hari kalender ke tanggal YYYY-MM-DD dan mengembalikan YYYY-MM-DD.
 */
export function addDaysToDateString(dateStr: string, days: number): string {
  const [year, month, day] = dateStr.split("-").map(Number);
  const utc = new Date(Date.UTC(year, month - 1, day + days));
  return utc.toISOString().slice(0, 10);
}

/**
 * Menambahkan durasi langganan (12 bulan untuk yearly, 1 bulan untuk monthly) ke tanggal YYYY-MM-DD.
 */
export function addBillingCycleToDateString(
  dateStr: string,
  billingCycle: BillingCycle,
): string {
  const [year, month, day] = dateStr.split("-").map(Number);
  const monthsToAdd = billingCycle === "yearly" ? 12 : 1;
  const utc = new Date(Date.UTC(year, month - 1 + monthsToAdd, day));
  return utc.toISOString().slice(0, 10);
}

/**
 * Rentang awal dan akhir bulan berjalan berdasarkan zona Asia/Jakarta dalam bentuk ISO date string (YYYY-MM-DD).
 */
export function getCurrentMonthRangeJakarta(date: Date = new Date()): {
  monthStart: string;
  nextMonthStart: string;
} {
  const today = getJakartaDateString(date);
  const [year, month] = today.split("-").map(Number);
  const monthStart = `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-01`;
  const nextMonth = new Date(Date.UTC(year, month, 1));
  const nextMonthStart = nextMonth.toISOString().slice(0, 10);
  return { monthStart, nextMonthStart };
}

export function isInvoiceOverdue(
  status: string,
  dueDate: string,
  todayJakarta: string = getJakartaDateString(),
): boolean {
  return status === "unpaid" && dueDate < todayJakarta;
}

export function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Mengubah nama sekolah menjadi nama database MongoDB yang valid (huruf kecil, snake_case, maks 63 karakter).
 */
export function formatSchoolDbName(
  schoolName: string,
  fallbackId?: string,
): string {
  const sanitized = schoolName
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 63)
    .replace(/_+$/g, "");

  if (sanitized) {
    return sanitized;
  }

  return fallbackId ? `school_${fallbackId}` : "school_db";
}

export function parseObjectId(id: string): ObjectId | null {
  if (typeof id !== "string" || !ObjectId.isValid(id)) {
    return null;
  }
  return new ObjectId(id);
}

export function parsePagination(query: Record<string, unknown>): {
  page: number;
  limit: number;
  skip: number;
} {
  const rawPage = Number(query.page);
  const rawLimit = Number(query.limit);
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;
  const limit =
    Number.isFinite(rawLimit) && rawLimit >= 1
      ? Math.min(Math.floor(rawLimit), 100)
      : 20;
  return { page, limit, skip: (page - 1) * limit };
}

export function sendApiError(
  res: { status: (code: number) => { json: (body: unknown) => unknown } },
  statusCode: number,
  code: string,
  message: string,
  field?: string,
) {
  return res.status(statusCode).json({
    success: false,
    message,
    error: {
      code,
      message,
      ...(field ? { field } : {}),
    },
  });
}
