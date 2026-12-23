import { z } from "zod";

export const changePasswordSchema = z
  .object({
    oldPassword: z
      .string({ error: "Password lama wajib diisi." })
      .min(1, "Password lama wajib diisi."),

    newPassword: z
      .string({ error: "Password baru wajib diisi." })
      .min(1, "Password baru wajib diisi.")
      .min(8, "Password baru minimal 8 karakter.")
      .max(72, "Password baru maksimal 72 karakter.")
      .regex(/[a-z]/, "Password baru harus mengandung huruf kecil.")
      .regex(/[A-Z]/, "Password baru harus mengandung huruf besar.")
      .regex(/[0-9]/, "Password baru harus mengandung angka."),
  })
  .refine((data) => data.oldPassword !== data.newPassword, {
    message: "Password baru tidak boleh sama dengan password lama.",
    path: ["newPassword"],
  });
