
import { z } from "zod";

export const consultationSchema = z.object({
  body: z.object({
    fullName: z
      .string()
      .trim()
      .min(1, "Nama lengkap wajib diisi.")
      .min(3, "Nama lengkap minimal 3 karakter.")
      .max(100, "Nama lengkap maksimal 100 karakter."),

    contact: z
      .string()
      .trim()
      .min(1, "Email atau No Whatsapp wajib diisi."),

    schoolName: z
      .string()
      .trim()
      .min(1, "Nama institusi wajib diisi.")
      .min(3, "Nama institusi minimal 3 karakter.")
      .max(150, "Nama institusi maksimal 150 karakter."),

    educationLevel: z.enum(["SD", "SMP", "SMA", "YAYASAN"], {
      error: "Jenjang pendidikan wajib dipilih.",
    }),

    notes: z
      .string()
      .trim()
      .min(1, "Pesan konsultasi wajib diisi.")
      .min(10, "Pesan minimal 10 karakter."),
  }),
});

export type ConsultationFormData = z.infer<typeof consultationSchema>["body"];
