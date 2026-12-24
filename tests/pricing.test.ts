import test from "node:test";
import assert from "node:assert/strict";
import { calculateInvoicePricing, getPublicModules } from "../src/utils/pricing";
import { generateInvoicePdfBuffer } from "../src/utils/pdf";
import { buildInvoiceReminderEmail } from "../src/utils/emailTemplate";
import {
  DEFAULT_DUE_DAYS,
  addDaysToDateString,
  formatSchoolDbName,
  isInvoiceOverdue,
} from "../src/utils/invoice";
import { previewInvoiceSchema } from "../src/schema/invoice.schema";
import { createSchoolSchema } from "../src/schema/school.schema";

test("UI 1 example: yearly core, schedule, attendance, grading, dapodik equals 10.178.700", () => {
  const result = calculateInvoicePricing("yearly", [
    "core",
    "schedule",
    "attendance",
    "grading",
    "dapodik",
  ]);

  assert.equal(result.discountPercent, 15);
  assert.equal(result.taxPercent, 11);
  assert.equal(result.subtotal, 9170000);
  assert.equal(result.tax, 1008700);
  assert.equal(result.total, 10178700);

  assert.deepEqual(
    result.items.map((item) => ({
      moduleId: item.moduleId,
      name: item.name,
      amount: item.amount,
    })),
    [
      {
        moduleId: "core",
        name: "Data Induk Siswa & Guru (Inti)",
        amount: 3570000,
      },
      {
        moduleId: "schedule",
        name: "Jadwal Pelajaran Terpusat",
        amount: 1530000,
      },
      {
        moduleId: "attendance",
        name: "Absensi Digital & Rekap",
        amount: 1530000,
      },
      {
        moduleId: "grading",
        name: "Penilaian, Leger & Rapor",
        amount: 2040000,
      },
      {
        moduleId: "dapodik",
        name: "Pendampingan Migrasi Dapodik",
        amount: 500000,
      },
    ],
  );
});

test("UI 3 examples match yearly pricing calculations", () => {
  // SMK Telkom Harapan: 4 modul (core, schedule, attendance, grading) = Rp 9.623.700
  const inv141 = calculateInvoicePricing("yearly", [
    "core",
    "schedule",
    "attendance",
    "grading",
  ]);
  assert.equal(inv141.total, 9623700);

  // SMA Negeri 1 Nusantara: 5 modul bulanan (core, schedule, attendance, grading, mobile) = Rp 11.888.100
  const inv139 = calculateInvoicePricing("yearly", [
    "core",
    "schedule",
    "attendance",
    "grading",
    "mobile",
  ]);
  assert.equal(inv139.total, 11888100);
});

test("monthly billing cycle applies 0% discount and 11% tax", () => {
  const result = calculateInvoicePricing("monthly", ["core", "dapodik"]);

  assert.equal(result.discountPercent, 0);
  assert.equal(result.subtotal, 850000);
  assert.equal(result.tax, 93500);
  assert.equal(result.total, 943500);
});

test("calculateInvoicePricing rejects missing core, duplicates, or unknown IDs", () => {
  assert.throws(
    () => calculateInvoicePricing("yearly", ["schedule"]),
    /core/,
  );
  assert.throws(
    () => calculateInvoicePricing("yearly", ["core", "core"]),
    /duplikat/i,
  );
  assert.throws(
    () => calculateInvoicePricing("yearly", ["core", "unknown"]),
    /tidak valid/i,
  );
});

test("previewInvoiceSchema validates UI 1 payload and dueDate adds 14 days", () => {
  const parsed = previewInvoiceSchema.safeParse({
    body: {
      billingCycle: "yearly",
      moduleIds: ["core", "schedule", "attendance", "grading", "dapodik"],
    },
  });
  assert.equal(parsed.success, true);

  assert.equal(
    addDaysToDateString("2026-12-23", DEFAULT_DUE_DAYS),
    "2027-01-06",
  );
  assert.equal(isInvoiceOverdue("unpaid", "2026-12-20", "2026-12-24"), true);
  assert.equal(isInvoiceOverdue("paid", "2026-12-20", "2026-12-24"), false);
});

test("createSchoolSchema accepts address and studentCount as number, string, or empty", () => {
  const basePayload = {
    name: "SMA Bina Bangsa",
    npsn: "20108876",
    level: "SMA",
    billingCycle: "yearly",
    pic: {
      name: "Dra. Ratna Sari",
      email: "tu@smabinabangsa.sch.id",
      whatsapp: "081200000000",
    },
    moduleIds: ["core", "schedule"],
  };

  const withStringCount = createSchoolSchema.safeParse({
    body: { ...basePayload, address: "Jl. Merdeka No. 1, Jakarta", studentCount: "640" },
  });
  assert.equal(withStringCount.success, true);
  if (withStringCount.success) {
    assert.equal(withStringCount.data.body.address, "Jl. Merdeka No. 1, Jakarta");
    assert.equal(withStringCount.data.body.studentCount, 640);
  }

  const withEmptyCount = createSchoolSchema.safeParse({
    body: { ...basePayload, address: "", studentCount: "" },
  });
  assert.equal(withEmptyCount.success, true);
  if (withEmptyCount.success) {
    assert.equal(withEmptyCount.data.body.studentCount, null);
  }
});

test("generateInvoicePdfBuffer produces valid PDF 1.4 header and footer", () => {
  const pricing = calculateInvoicePricing("yearly", [
    "core",
    "schedule",
    "attendance",
    "grading",
    "dapodik",
  ]);
  const pdf = generateInvoicePdfBuffer({
    number: "INV/SIMS/2026/12/0143",
    schoolName: "SMA Bina Bangsa",
    npsn: "20108876",
    picName: "Dra. Ratna Sari",
    picEmail: "tu@smabinabangsa.sch.id",
    billingCycle: "yearly",
    issuedDate: "2026-12-24",
    dueDate: "2027-01-07",
    status: "unpaid",
    items: pricing.items,
    subtotal: pricing.subtotal,
    discountPercent: pricing.discountPercent,
    taxPercent: pricing.taxPercent,
    tax: pricing.tax,
    total: pricing.total,
  });

  const pdfText = pdf.toString("utf8");
  assert.ok(pdfText.startsWith("%PDF-1.4\n"));
  assert.ok(pdfText.includes("INV/SIMS/2026/12/0143"));
  assert.ok(pdfText.includes("Rp 10.178.700"));
  assert.ok(pdfText.trimEnd().endsWith("%%EOF"));
});

test("buildInvoiceReminderEmail generates escaped HTML and text fallback", () => {
  const pricing = calculateInvoicePricing("yearly", [
    "core",
    "schedule",
    "attendance",
    "grading",
    "dapodik",
  ]);
  const email = buildInvoiceReminderEmail({
    invoiceNumber: "INV/SIMS/2026/12/0143",
    schoolName: "SMA <Bina> & Bangsa",
    picName: "Dra. Ratna Sari",
    billingCycle: "yearly",
    dueDate: "2027-01-07",
    items: pricing.items,
    subtotal: pricing.subtotal,
    discountPercent: pricing.discountPercent,
    taxPercent: pricing.taxPercent,
    tax: pricing.tax,
    total: pricing.total,
  });

  assert.ok(email.subject.includes("INV/SIMS/2026/12/0143"));
  assert.ok(email.html.includes("SMA &lt;Bina&gt; &amp; Bangsa"));
  assert.ok(email.html.includes("Rp 10.178.700"));
  assert.ok(email.html.includes("Data Induk Siswa &amp; Guru (Inti)"));
  assert.ok(email.text.includes("Total Tagihan: Rp 10.178.700"));
});

test("catalog includes homeroom_account module and calculates its yearly pricing", () => {
  const modules = getPublicModules();
  const homeroom = modules.find((m) => m.id === "homeroom_account");
  assert.ok(homeroom);
  assert.equal(homeroom.name, "Kelola Wali Kelas & Akun");
  assert.equal(homeroom.price, 150000);
  assert.equal(homeroom.type, "monthly");

  const pricing = calculateInvoicePricing("yearly", ["core", "homeroom_account"]);
  // (350.000 + 150.000) * 12 * 0.85 = 5.100.000; + PPN 11% (561.000) = 5.661.000
  assert.equal(pricing.subtotal, 5100000);
  assert.equal(pricing.tax, 561000);
  assert.equal(pricing.total, 5661000);
});

test("formatSchoolDbName sanitizes school names into valid MongoDB database names", () => {
  assert.equal(formatSchoolDbName("SMA Bina Bangsa"), "sma_bina_bangsa");
  assert.equal(
    formatSchoolDbName("SMK Negeri 1 / Jakarta (Pusat)."),
    "smk_negeri_1_jakarta_pusat",
  );
  assert.equal(formatSchoolDbName("!!!", "abc123"), "school_abc123");
});
