import { z } from "zod";
import { validateModuleIds } from "../utils/pricing";

const moduleIdsSchema = z
  .array(z.string().trim().min(1))
  .min(1, "Minimal satu modul wajib dipilih.")
  .superRefine((ids, ctx) => {
    const check = validateModuleIds(ids);
    if (!check.valid) {
      ctx.addIssue({
        code: "custom",
        message: check.message ?? "Daftar modul tidak valid.",
      });
    }
  });

export const previewInvoiceSchema = z.object({
  body: z.object({
    billingCycle: z.enum(["yearly", "monthly"], {
      error: "Siklus tagihan wajib dipilih (yearly atau monthly).",
    }),
    moduleIds: moduleIdsSchema,
  }),
});

export const createInvoiceSchema = z.object({
  body: z.object({
    schoolId: z
      .string({ error: "schoolId wajib diisi." })
      .trim()
      .min(1, "schoolId wajib diisi."),
    billingCycle: z.enum(["yearly", "monthly"], {
      error: "Siklus tagihan wajib dipilih (yearly atau monthly).",
    }),
    moduleIds: moduleIdsSchema,
  }),
});

export const payInvoiceSchema = z.object({
  body: z.object({
    amount: z
      .number({ error: "Nominal pembayaran wajib diisi." })
      .int("Nominal pembayaran harus berupa bilangan bulat.")
      .positive("Nominal pembayaran harus lebih dari 0."),
    paidAt: z
      .string({ error: "Tanggal pembayaran wajib diisi." })
      .trim()
      .min(1, "Tanggal pembayaran wajib diisi.")
      .refine((val) => !Number.isNaN(Date.parse(val)), {
        message: "Format tanggal paidAt tidak valid.",
      }),
    method: z
      .string({ error: "Metode pembayaran wajib diisi." })
      .trim()
      .min(1, "Metode pembayaran wajib diisi.")
      .max(50, "Metode pembayaran maksimal 50 karakter."),
    note: z.string().trim().max(500).optional(),
  }),
});

export const sendReminderSchema = z.object({
  body: z
    .object({
      channels: z
        .array(z.enum(["email", "whatsapp"]))
        .min(1, "Minimal satu channel pengingat wajib dipilih.")
        .optional(),
    })
    .optional(),
});
