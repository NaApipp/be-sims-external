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

const picSchema = z.object({
  name: z
    .string({ error: "Nama PIC wajib diisi." })
    .trim()
    .min(1, "Nama PIC wajib diisi.")
    .max(100, "Nama PIC maksimal 100 karakter."),
  email: z
    .string({ error: "Email PIC wajib diisi." })
    .trim()
    .min(1, "Email PIC wajib diisi.")
    .email("Format email PIC tidak valid.")
    .max(100, "Email PIC maksimal 100 karakter."),
  whatsapp: z
    .string({ error: "No WhatsApp PIC wajib diisi." })
    .trim()
    .min(1, "No WhatsApp PIC wajib diisi.")
    .regex(/^[0-9+\s()-]+$/, "Nomor WhatsApp PIC harus berupa angka.")
    .min(8, "Nomor WhatsApp PIC minimal 8 karakter.")
    .max(20, "Nomor WhatsApp PIC maksimal 20 karakter."),
});

const rawCreateSchoolBodySchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, "Nama sekolah minimal 3 karakter.")
    .max(150, "Nama sekolah maksimal 150 karakter.")
    .optional(),
  schoolName: z
    .string()
    .trim()
    .min(3, "Nama sekolah minimal 3 karakter.")
    .max(150, "Nama sekolah maksimal 150 karakter.")
    .optional(),
  npsn: z
    .string({ error: "NPSN wajib diisi." })
    .trim()
    .regex(/^\d{8}$/, "NPSN wajib berupa 8 digit angka."),
  level: z
    .enum(["SD", "SMP", "SMA", "SMK", "MA", "YAYASAN"], {
      error: "Jenjang pendidikan tidak valid.",
    })
    .optional(),
  educationLevel: z
    .enum(["SD", "SMP", "SMA", "SMK", "MA", "YAYASAN"], {
      error: "Jenjang pendidikan tidak valid.",
    })
    .optional(),
  address: z.string().trim().max(100).nullable().optional(),
  studentCount: z.preprocess(
    (val) => {
      if (val === "" || val === undefined || val === null) return null;
      if (typeof val === "string") {
        const trimmed = val.trim();
        return trimmed === "" ? null : Number(trimmed);
      }
      return val;
    },
    z
      .number({ error: "Jumlah siswa harus berupa angka." })
      .int("Jumlah siswa harus berupa bilangan bulat.")
      .nonnegative("Jumlah siswa tidak boleh negatif.")
      .nullable()
      .optional(),
  ),
  billingCycle: z.enum(["yearly", "monthly"], {
    error: "Siklus tagihan wajib dipilih (yearly atau monthly).",
  }),
  pic: picSchema,
  moduleIds: moduleIdsSchema.optional(),
  modules: moduleIdsSchema.optional(),
});

export const createSchoolSchema = z.object({
  body: rawCreateSchoolBodySchema.superRefine((data, ctx) => {
    if (!data.name && !data.schoolName) {
      ctx.addIssue({
        code: "custom",
        path: ["name"],
        message: "Nama sekolah wajib diisi.",
      });
    }
    if (!data.level && !data.educationLevel) {
      ctx.addIssue({
        code: "custom",
        path: ["level"],
        message: "Jenjang pendidikan wajib dipilih.",
      });
    }
    if (!data.moduleIds && !data.modules) {
      ctx.addIssue({
        code: "custom",
        path: ["moduleIds"],
        message: "Minimal satu modul wajib dipilih.",
      });
    }
  }),
});

export const updateSchoolModulesSchema = z.object({
  body: z
    .object({
      moduleIds: moduleIdsSchema.optional(),
      modules: moduleIdsSchema.optional(),
    })
    .superRefine((data, ctx) => {
      if (!data.moduleIds && !data.modules) {
        ctx.addIssue({
          code: "custom",
          path: ["moduleIds"],
          message: "Minimal satu modul wajib dipilih.",
        });
      }
    }),
});
