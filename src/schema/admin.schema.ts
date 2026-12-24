import { z } from "zod";

export const addUserAdminSchema = z.object({
  body: z.object({
    username: z
      .string({ error: "Username wajib diisi." })
      .trim()
      .min(1, "Username wajib diisi.")
      .min(3, "Username minimal 3 karakter.")
      .max(50, "Username maksimal 50 karakter.")
      .regex(
        /^[a-zA-Z0-9._-]+$/,
        "Username hanya boleh berisi huruf, angka, titik, garis bawah, atau strip.",
      ),

    fullName: z
      .string({ error: "Nama lengkap wajib diisi." })
      .trim()
      .min(1, "Nama lengkap wajib diisi.")
      .min(3, "Nama lengkap minimal 3 karakter.")
      .max(100, "Nama lengkap maksimal 100 karakter."),

    email: z
      .string({ error: "Email wajib diisi." })
      .trim()
      .min(1, "Email wajib diisi.")
      .email("Format email tidak valid.")
      .max(100, "Email maksimal 100 karakter."),

    phoneNumber: z
      .string({ error: "Nomor telepon wajib diisi." })
      .trim()
      .min(1, "Nomor telepon wajib diisi.")
      .regex(
        /^[0-9+\s()-]+$/,
        "Nomor telepon hanya boleh berisi angka dan karakter +, -, (), atau spasi.",
      )
      .min(8, "Nomor telepon minimal 8 karakter.")
      .max(20, "Nomor telepon maksimal 20 karakter."),

    role: z.enum(["super_admin", "staff", "admin", "super_service"], {
      error: "Jenjang pendidikan wajib dipilih.",
    }),

    password: z
      .string({ error: "Password wajib diisi." })
      .min(1, "Password wajib diisi.")
      .min(8, "Password minimal 8 karakter.")
      .max(72, "Password maksimal 72 karakter.")
      .regex(/[a-z]/, "Password harus mengandung huruf kecil.")
      .regex(/[A-Z]/, "Password harus mengandung huruf besar.")
      .regex(/[0-9]/, "Password harus mengandung angka."),
  }),
  query: z.object({}).optional(),
  params: z.object({}).optional(),
});

export const updateUserAdminSchema = z.object({
  body: z.object({
    username: z
      .string({ error: "Username wajib diisi." })
      .trim()
      .min(1, "Username wajib diisi.")
      .min(3, "Username minimal 3 karakter.")
      .max(50, "Username maksimal 50 karakter.")
      .regex(
        /^[a-zA-Z0-9._-]+$/,
        "Username hanya boleh berisi huruf, angka, titik, garis bawah, atau strip.",
      ),

    fullName: z
      .string({ error: "Nama lengkap wajib diisi." })
      .trim()
      .min(1, "Nama lengkap wajib diisi.")
      .min(3, "Nama lengkap minimal 3 karakter.")
      .max(100, "Nama lengkap maksimal 100 karakter."),

    email: z
      .string({ error: "Email wajib diisi." })
      .trim()
      .min(1, "Email wajib diisi.")
      .email("Format email tidak valid.")
      .max(100, "Email maksimal 100 karakter."),

    phoneNumber: z
      .string({ error: "Nomor telepon wajib diisi." })
      .trim()
      .min(1, "Nomor telepon wajib diisi.")
      .regex(
        /^[0-9+\s()-]+$/,
        "Nomor telepon hanya boleh berisi angka dan karakter +, -, (), atau spasi.",
      )
      .min(8, "Nomor telepon minimal 8 karakter.")
      .max(20, "Nomor telepon maksimal 20 karakter."),

    role: z.enum(["super_admin", "staff", "admin", "super_service"], {
      error: "Jenjang pendidikan wajib dipilih.",
    }),

    password: z
      .string({ error: "Password wajib diisi." })
      .min(1, "Password wajib diisi.")
      .min(8, "Password minimal 8 karakter.")
      .max(72, "Password maksimal 72 karakter.")
      .regex(/[a-z]/, "Password harus mengandung huruf kecil.")
      .regex(/[A-Z]/, "Password harus mengandung huruf besar.")
      .regex(/[0-9]/, "Password harus mengandung angka."),
  }),
  query: z.object({}).optional(),
  params: z.object({}).optional(),
});


