export const openApiSpec = {
  openapi: "3.0.3",
  info: {
    title: "API SIMS Documentation",
    version: "1.0.0",
    description:
      "Dokumentasi API untuk layanan SIMS (Vendor Auth, Konsultasi/Pesan, Manajemen Vendor Admin, Katalog Modul, Mitra Sekolah, Invois & Tagihan, serta Sidebar Counts).\n\n" +
      "**Autentikasi:** Kirim token dari `/api/vendor_auth/login` pada header `Authorization: Bearer <token>`. " +
      "Middleware `authMiddleware` memverifikasi token menggunakan `JWT_SECRET` dan menetapkan payload JWT ke `req.user` pada seluruh endpoint yang dilindungi.",
  },
  servers: [
    {
      url: "/",
      description: "Host aktif saat ini (otomatis mengikuti lokal / Vercel)",
    },
    {
      url: "http://localhost:3000",
      description: "Server pengembangan lokal",
    },
  ],
  tags: [
    {
      name: "Health",
      description: "Pengecekan status layanan API",
    },
    {
      name: "Vendor Auth",
      description: "Autentikasi dan manajemen akun admin vendor (`/api/vendor_auth`)",
    },
    {
      name: "Message",
      description: "Form konsultasi dan daftar pesan (`/api/message`)",
    },
    {
      name: "Vendor Admin",
      description: "Manajemen data user vendor admin (`/api/vendor_admin`)",
    },
    {
      name: "Module",
      description: "Katalog modul layanan SIMS (`/api/module`)",
    },
    {
      name: "Schools",
      description: "Manajemen sekolah mitra dan modul aktif (`/api/schools`)",
    },
    {
      name: "Invoices",
      description: "Pratinjau, penerbitan, PDF, pengingat, dan pembayaran invois (`/api/invoices`)",
    },
    {
      name: "Sidebar",
      description: "Ringkasan jumlah badge navigasi sidebar (`/api/sidebar`)",
    },
  ],
  paths: {
    "/": {
      get: {
        tags: ["Health"],
        summary: "Cek status API",
        description: "Mengembalikan status aktif layanan API SIMS.",
        responses: {
          "200": {
            description: "API aktif",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    message: {
                      type: "string",
                      example: "API SIMS Active",
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    "/api/vendor_auth/login": {
      post: {
        tags: ["Vendor Auth"],
        summary: "Login vendor admin",
        description:
          "Melakukan autentikasi menggunakan `username` atau `email` beserta `password` pada koleksi `vendor_admin`, lalu mengembalikan JWT token (`JWT_EXPIRES_IN`, default `1d`). " +
          "Payload token berisi `_id`, `username`, serta `role` dan `fullName` bila tersedia.",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/LoginRequest",
              },
              examples: {
                byUsername: {
                  summary: "Login dengan username",
                  value: {
                    username: "admin_sims",
                    password: "Password123",
                  },
                },
                byEmail: {
                  summary: "Login dengan email",
                  value: {
                    email: "admin@example.com",
                    password: "Password123",
                  },
                },
              },
            },
          },
        },
        responses: {
          "200": {
            description: "Login berhasil",
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/LoginResponse",
                },
              },
            },
          },
          "400": {
            description: "Username/email atau password tidak diisi",
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/ErrorMessageResponse",
                },
                example: {
                  success: false,
                  message: "Username / Email dan password wajib diisi.",
                },
              },
            },
          },
          "401": {
            description: "Username/email atau password salah",
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/ErrorMessageResponse",
                },
                example: {
                  success: false,
                  message: "Username atau password salah.",
                },
              },
            },
          },
          "500": {
            description: "Kesalahan konfigurasi environment atau server",
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/ErrorMessageResponse",
                },
                examples: {
                  missingJwtSecret: {
                    summary: "JWT_SECRET belum diset",
                    value: {
                      success: false,
                      message: "Konfigurasi JWT_SECRET belum diset.",
                    },
                  },
                  missingDbName: {
                    summary: "DB_DASHBOARD_ADMIN belum diset",
                    value: {
                      success: false,
                      message: "Konfigurasi DB_DASHBOARD_ADMIN belum diset.",
                    },
                  },
                  serverError: {
                    summary: "Kesalahan server",
                    value: {
                      success: false,
                      message: "Terjadi kesalahan server",
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    "/api/vendor_auth/logout": {
      post: {
        tags: ["Vendor Auth"],
        summary: "Logout vendor admin",
        description:
          "Menghapus cookie `token` (jika ada) dan mengatur header `Cache-Control: no-store`. Karena JWT bersifat stateless dan disimpan di `sessionStorage` frontend, client harus menghapus token dari `sessionStorage` setelah logout.",
        security: [],
        responses: {
          "200": {
            description: "Logout berhasil",
            headers: {
              "Cache-Control": {
                schema: { type: "string", example: "no-store" },
                description: "Mencegah caching response logout",
              },
            },
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    message: {
                      type: "string",
                      example: "Logout berhasil.",
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    "/api/vendor_auth/me": {
      get: {
        tags: ["Vendor Auth"],
        summary: "Ambil profil user aktif",
        description:
          "Mengembalikan profil dari payload JWT yang telah diverifikasi oleh `authMiddleware` dengan header `Cache-Control: no-store`.",
        security: [{ bearerAuth: [] }],
        responses: {
          "200": {
            description: "Profil user aktif berhasil diambil",
            headers: {
              "Cache-Control": {
                schema: { type: "string", example: "no-store" },
                description: "Mencegah caching data profil",
              },
            },
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/MeResponse",
                },
              },
            },
          },
          "401": {
            description: "Token tidak ditemukan, tidak valid, atau kedaluwarsa",
            content: {
              "application/json": {
                schema: {
                  oneOf: [
                    { $ref: "#/components/schemas/UnauthorizedResponse" },
                    { $ref: "#/components/schemas/ErrorMessageResponse" },
                  ],
                },
              },
            },
          },
        },
      },
    },
    "/api/vendor_auth/change_password": {
      post: {
        tags: ["Vendor Auth"],
        summary: "Ganti password vendor admin",
        description:
          "Mengubah password akun vendor admin yang sedang login (`req.user._id`), memvalidasi `oldPassword` dan `newPassword` menggunakan `changePasswordSchema`, menyimpan `passwordHash` baru, `passwordChangedAt`, dan `time.updatedAt`, serta mengembalikan header `Cache-Control: no-store`.\n\n" +
          "Setelah berhasil (`200`), frontend harus menghapus token dari `sessionStorage` dan mengarahkan user untuk login ulang.",
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/ChangePasswordRequest",
              },
            },
          },
        },
        responses: {
          "200": {
            description: "Password berhasil diubah",
            headers: {
              "Cache-Control": {
                schema: { type: "string", example: "no-store" },
                description: "Mencegah caching response perubahan password",
              },
            },
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    message: {
                      type: "string",
                      example:
                        "Password berhasil diubah, silakan login ulang.",
                    },
                  },
                },
              },
            },
          },
          "400": {
            description:
              "Validasi gagal, ID user pada token tidak valid, atau password lama salah",
            content: {
              "application/json": {
                schema: {
                  oneOf: [
                    {
                      $ref: "#/components/schemas/ChangePasswordValidationErrorResponse",
                    },
                    { $ref: "#/components/schemas/ErrorMessageResponse" },
                  ],
                },
                examples: {
                  validationFailed: {
                    summary: "Validasi Zod gagal",
                    value: {
                      success: false,
                      message: "Validasi gagal",
                      errors: [
                        {
                          field: "newPassword",
                          message:
                            "Password baru tidak boleh sama dengan password lama.",
                        },
                      ],
                    },
                  },
                  wrongOldPassword: {
                    summary: "Password lama salah",
                    value: {
                      success: false,
                      message: "Password lama salah.",
                    },
                  },
                  invalidUserId: {
                    summary: "ID user tidak valid",
                    value: {
                      success: false,
                      message: "ID user tidak valid.",
                    },
                  },
                },
              },
            },
          },
          "401": {
            description: "Token tidak ditemukan, tidak valid, atau kedaluwarsa",
            content: {
              "application/json": {
                schema: {
                  oneOf: [
                    { $ref: "#/components/schemas/UnauthorizedResponse" },
                    { $ref: "#/components/schemas/ErrorMessageResponse" },
                  ],
                },
              },
            },
          },
          "404": {
            description: "User tidak ditemukan",
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/ErrorMessageResponse",
                },
                example: {
                  success: false,
                  message: "User tidak ditemukan.",
                },
              },
            },
          },
          "500": {
            description: "Kesalahan konfigurasi environment atau server",
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/ErrorMessageResponse",
                },
                examples: {
                  missingDbName: {
                    summary: "DB_DASHBOARD_ADMIN belum diset",
                    value: {
                      success: false,
                      message: "Konfigurasi DB_DASHBOARD_ADMIN belum diset.",
                    },
                  },
                  serverError: {
                    summary: "Kesalahan server",
                    value: {
                      success: false,
                      message: "Terjadi kesalahan server",
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    "/api/message": {
      post: {
        tags: ["Message"],
        summary: "Kirim pesan konsultasi",
        description:
          "Endpoint publik untuk mengirim formulir konsultasi ke koleksi `lp_message` dengan validasi `consultationSchema`.",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/CreateMessageRequest",
              },
            },
          },
        },
        responses: {
          "201": {
            description: "Pesan konsultasi berhasil disimpan",
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/CreateMessageResponse",
                },
              },
            },
          },
          "400": {
            description: "Validasi gagal atau field wajib kosong",
            content: {
              "application/json": {
                schema: {
                  oneOf: [
                    { $ref: "#/components/schemas/ValidationErrorResponse" },
                    { $ref: "#/components/schemas/ErrorMessageWithTitleResponse" },
                  ],
                },
              },
            },
          },
          "500": {
            description: "Terjadi kesalahan server",
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/ServerErrorDetailResponse",
                },
              },
            },
          },
        },
      },
      get: {
        tags: ["Message"],
        summary: "Ambil semua pesan konsultasi",
        description:
          "Mengambil seluruh dokumen pesan dari koleksi `lp_message`. Endpoint dilindungi oleh `authMiddleware`.",
        security: [{ bearerAuth: [] }],
        responses: {
          "200": {
            description: "Daftar pesan berhasil diambil",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: {
                      type: "array",
                      items: {
                        $ref: "#/components/schemas/MessageItem",
                      },
                    },
                  },
                },
              },
            },
          },
          "401": {
            description: "Token tidak ditemukan, tidak valid, atau kedaluwarsa",
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/UnauthorizedResponse",
                },
              },
            },
          },
          "500": {
            description: "Terjadi kesalahan server",
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/SimpleServerErrorResponse",
                },
              },
            },
          },
        },
      },
    },
    "/api/vendor_admin": {
      post: {
        tags: ["Vendor Admin"],
        summary: "Tambah user vendor admin",
        description:
          "Membuat user admin baru pada koleksi `vendor_admin` dengan validasi `addUserAdminSchema`, proteksi `authMiddleware`, dan hashing password menggunakan bcrypt.",
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/VendorAdminInput",
              },
            },
          },
        },
        responses: {
          "201": {
            description: "User vendor admin berhasil ditambahkan",
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/CreateVendorAdminResponse",
                },
              },
            },
          },
          "400": {
            description: "Validasi Zod gagal atau field wajib belum lengkap",
            content: {
              "application/json": {
                schema: {
                  oneOf: [
                    { $ref: "#/components/schemas/ValidationErrorResponse" },
                    { $ref: "#/components/schemas/ErrorMessageResponse" },
                  ],
                },
              },
            },
          },
          "401": {
            description: "Token tidak ditemukan, tidak valid, atau kedaluwarsa",
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/UnauthorizedResponse",
                },
              },
            },
          },
          "500": {
            description: "Terjadi kesalahan server",
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/ServerErrorDetailResponse",
                },
              },
            },
          },
        },
      },
      get: {
        tags: ["Vendor Admin"],
        summary: "Ambil semua user vendor admin",
        description:
          "Mengambil seluruh data dari koleksi `vendor_admin`. Endpoint dilindungi oleh `authMiddleware`.",
        security: [{ bearerAuth: [] }],
        responses: {
          "200": {
            description: "Daftar vendor admin berhasil diambil",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    msg_tittle: {
                      type: "string",
                      example: "Get data Succes",
                    },
                    data: {
                      type: "object",
                      properties: {
                        message: {
                          type: "array",
                          items: {
                            $ref: "#/components/schemas/VendorAdminItem",
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
          "401": {
            description: "Token tidak ditemukan, tidak valid, atau kedaluwarsa",
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/UnauthorizedResponse",
                },
              },
            },
          },
          "500": {
            description: "Terjadi kesalahan server",
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/SimpleServerErrorResponse",
                },
              },
            },
          },
        },
      },
    },
    "/api/vendor_admin/{_id}": {
      get: {
        tags: ["Vendor Admin"],
        summary: "Ambil detail user vendor admin berdasarkan ID",
        description:
          "Mengambil satu dokumen user vendor admin berdasarkan MongoDB ObjectId (`_id`). Field `passwordHash` dikecualikan dari hasil response. Endpoint dilindungi oleh `authMiddleware`.",
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            $ref: "#/components/parameters/AdminObjectId",
          },
        ],
        responses: {
          "200": {
            description: "Detail vendor admin ditemukan",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: {
                      $ref: "#/components/schemas/VendorAdminPublicItem",
                    },
                  },
                },
              },
            },
          },
          "400": {
            description: "Format ID tidak valid",
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/ErrorMessageResponse",
                },
                example: {
                  success: false,
                  message: "ID user tidak valid.",
                },
              },
            },
          },
          "401": {
            description: "Token tidak ditemukan, tidak valid, atau kedaluwarsa",
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/UnauthorizedResponse",
                },
              },
            },
          },
          "404": {
            description: "User tidak ditemukan",
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/ErrorMessageResponse",
                },
                example: {
                  success: false,
                  message: "User tidak ditemukan.",
                },
              },
            },
          },
          "500": {
            description: "Terjadi kesalahan server",
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/ErrorMessageResponse",
                },
                example: {
                  success: false,
                  message: "Terjadi kesalahan server",
                },
              },
            },
          },
        },
      },
      patch: {
        tags: ["Vendor Admin"],
        summary: "Perbarui data user vendor admin",
        description:
          "Memperbarui data user vendor admin berdasarkan MongoDB ObjectId (`_id`) dengan validasi `updateUserAdminSchema` dan proteksi `authMiddleware`. " +
          "Sesuai schema saat ini, seluruh field pada body wajib dikirim.",
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            $ref: "#/components/parameters/AdminObjectId",
          },
        ],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/VendorAdminInput",
              },
            },
          },
        },
        responses: {
          "200": {
            description: "Data vendor admin berhasil diperbarui",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: {
                      $ref: "#/components/schemas/MongoUpdateResult",
                    },
                  },
                },
              },
            },
          },
          "400": {
            description: "Validasi gagal atau ID tidak valid",
            content: {
              "application/json": {
                schema: {
                  oneOf: [
                    { $ref: "#/components/schemas/ValidationErrorResponse" },
                    { $ref: "#/components/schemas/ErrorMessageResponse" },
                  ],
                },
              },
            },
          },
          "401": {
            description: "Token tidak ditemukan, tidak valid, atau kedaluwarsa",
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/UnauthorizedResponse",
                },
              },
            },
          },
          "404": {
            description: "User tidak ditemukan",
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/ErrorMessageResponse",
                },
                example: {
                  success: false,
                  message: "User tidak ditemukan",
                },
              },
            },
          },
          "500": {
            description: "Terjadi kesalahan server",
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/SimpleServerErrorResponse",
                },
              },
            },
          },
        },
      },
      delete: {
        tags: ["Vendor Admin"],
        summary: "Hapus user vendor admin",
        description:
          "Menghapus satu user vendor admin dari koleksi `vendor_admin` berdasarkan MongoDB ObjectId (`_id`). Endpoint dilindungi oleh `authMiddleware`.",
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            $ref: "#/components/parameters/AdminObjectId",
          },
        ],
        responses: {
          "200": {
            description: "User vendor admin berhasil dihapus",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: {
                      $ref: "#/components/schemas/MongoDeleteResult",
                    },
                  },
                },
              },
            },
          },
          "400": {
            description: "Format ID tidak valid",
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/ErrorMessageResponse",
                },
                example: {
                  success: false,
                  message: "ID user tidak valid.",
                },
              },
            },
          },
          "401": {
            description: "Token tidak ditemukan, tidak valid, atau kedaluwarsa",
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/UnauthorizedResponse",
                },
              },
            },
          },
          "404": {
            description: "User tidak ditemukan",
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/ErrorMessageResponse",
                },
                example: {
                  success: false,
                  message: "User tidak ditemukan",
                },
              },
            },
          },
          "500": {
            description: "Terjadi kesalahan server",
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/SimpleServerErrorResponse",
                },
              },
            },
          },
        },
      },
    },
    "/api/module": {
      get: {
        tags: ["Module"],
        summary: "Ambil daftar katalog modul",
        description:
          "Mengambil seluruh daftar katalog modul layanan SIMS beserta harga, tipe penagihan (`monthly` atau `one_time`), dan status wajib. Endpoint dilindungi oleh `authMiddleware`.",
        security: [{ bearerAuth: [] }],
        responses: {
          "200": {
            description: "Daftar modul berhasil diambil",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: {
                      type: "array",
                      items: {
                        $ref: "#/components/schemas/ModuleItem",
                      },
                    },
                  },
                },
                example: {
                  success: true,
                  data: [
                    {
                      id: "core",
                      name: "Data Induk & Dasbor Inti",
                      description: "Siswa, guru, kelas & tahun ajaran.",
                      price: 350000,
                      type: "monthly",
                      required: true,
                    },
                    {
                      id: "schedule",
                      name: "Jadwal Pelajaran",
                      description: "Deteksi bentrok & portal jadwal.",
                      price: 150000,
                      type: "monthly",
                      required: false,
                    },
                    {
                      id: "attendance",
                      name: "Absensi Digital",
                      description: "Presensi harian & per jam ajar.",
                      price: 150000,
                      type: "monthly",
                      required: false,
                    },
                    {
                      id: "grading",
                      name: "Penilaian & Rapor",
                      description: "Input nilai, leger & cetak rapor.",
                      price: 200000,
                      type: "monthly",
                      required: false,
                    },
                    {
                      id: "mobile",
                      name: "Portal Siswa Mobile",
                      description: "Akses jadwal, nilai & info via HP.",
                      price: 200000,
                      type: "monthly",
                      required: false,
                    },
                    {
                      id: "dapodik",
                      name: "Migrasi Dapodik",
                      description: "Impor awal data siswa & guru.",
                      price: 500000,
                      type: "one_time",
                      required: false,
                    },
                    {
                      id: "homeroom_account",
                      name: "Kelola Wali Kelas & Akun",
                      description:
                        "Penugasan wali kelas serta pengelolaan akun guru, siswa & staf.",
                      price: 150000,
                      type: "monthly",
                      required: false,
                    },
                  ],
                },
              },
            },
          },
          "401": {
            description: "Token tidak ditemukan, tidak valid, atau kedaluwarsa",
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/UnauthorizedResponse",
                },
              },
            },
          },
          "500": {
            description: "Terjadi kesalahan server",
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/ServerErrorDetailResponse",
                },
              },
            },
          },
        },
      },
    },
    "/api/schools/stats": {
      get: {
        tags: ["Schools"],
        summary: "Ambil statistik sekolah mitra",
        description: "Mengembalikan jumlah sekolah total, unpaid, paid, dan cancelled.",
        security: [{ bearerAuth: [] }],
        responses: {
          "200": {
            description: "Statistik sekolah berhasil diambil",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: {
                      type: "object",
                      properties: {
                        total: { type: "integer", example: 142 },
                        unpaid: { type: "integer", example: 19 },
                        paid: { type: "integer", example: 114 },
                        cancelled: { type: "integer", example: 9 },
                      },
                    },
                  },
                },
              },
            },
          },
          "401": {
            description: "Token tidak ditemukan atau tidak valid",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/UnauthorizedResponse" },
              },
            },
          },
          "500": {
            description: "Terjadi kesalahan server (`INTERNAL_ERROR`)",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/CodeErrorResponse" },
              },
            },
          },
        },
      },
    },
    "/api/schools": {
      get: {
        tags: ["Schools"],
        summary: "Ambil daftar sekolah mitra",
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: "status",
            in: "query",
            schema: { type: "string", enum: ["unpaid", "paid", "cancelled"] },
          },
          {
            name: "search",
            in: "query",
            description: "Cari berdasarkan nama sekolah atau NPSN",
            schema: { type: "string" },
          },
          {
            name: "page",
            in: "query",
            schema: { type: "integer", default: 1 },
          },
          {
            name: "limit",
            in: "query",
            schema: { type: "integer", default: 20, maximum: 100 },
          },
        ],
        responses: {
          "200": {
            description: "Daftar sekolah mitra berhasil diambil",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: {
                      type: "array",
                      items: { $ref: "#/components/schemas/SchoolListItem" },
                    },
                    meta: { $ref: "#/components/schemas/PaginationMeta" },
                  },
                },
              },
            },
          },
          "401": {
            description: "Token tidak ditemukan atau tidak valid",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/UnauthorizedResponse" },
              },
            },
          },
          "500": {
            description: "Terjadi kesalahan server (`INTERNAL_ERROR`)",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/CodeErrorResponse" },
              },
            },
          },
        },
      },
      post: {
        tags: ["Schools"],
        summary: "Tambah mitra sekolah baru dan terbitkan invois pertama",
        description:
          "Menyimpan data sekolah mitra dengan status awal `unpaid` dan langsung menerbitkan invois pertama dengan perhitungan harga dari `calculateInvoicePricing`. " +
          "Jika pembuatan invois gagal, dokumen sekolah yang baru dibuat akan di-rollback.",
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/CreateSchoolRequest" },
            },
          },
        },
        responses: {
          "201": {
            description: "Mitra sekolah dan invois berhasil dibuat",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/CreateSchoolResponse" },
              },
            },
          },
          "400": {
            description: "Validasi gagal",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ValidationErrorResponse" },
              },
            },
          },
          "401": {
            description: "Token tidak ditemukan atau tidak valid",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/UnauthorizedResponse" },
              },
            },
          },
          "409": {
            description: "NPSN sudah terdaftar (`NPSN_EXISTS`)",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/CodeErrorResponse" },
              },
            },
          },
          "500": {
            description: "Terjadi kesalahan server (`INTERNAL_ERROR`)",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/CodeErrorResponse" },
              },
            },
          },
        },
      },
    },
    "/api/schools/{id}": {
      get: {
        tags: ["Schools"],
        summary: "Ambil detail sekolah mitra",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/ResourceObjectId" }],
        responses: {
          "200": {
            description: "Detail sekolah berhasil diambil",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: { $ref: "#/components/schemas/SchoolDetail" },
                  },
                },
              },
            },
          },
          "400": {
            description: "ID tidak valid",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/CodeErrorResponse" },
              },
            },
          },
          "401": {
            description: "Token tidak ditemukan atau tidak valid",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/UnauthorizedResponse" },
              },
            },
          },
          "404": {
            description: "Sekolah tidak ditemukan",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/CodeErrorResponse" },
              },
            },
          },
          "500": {
            description: "Terjadi kesalahan server (`INTERNAL_ERROR`)",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/CodeErrorResponse" },
              },
            },
          },
        },
      },
    },
    "/api/schools/{id}/modules": {
      put: {
        tags: ["Schools"],
        summary: "Perbarui daftar modul aktif sekolah",
        description:
          "Mengganti seluruh daftar modul aktif sekolah. Wajib menyertakan modul `core`, tanpa ID duplikat.",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/ResourceObjectId" }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["moduleIds"],
                properties: {
                  moduleIds: {
                    type: "array",
                    items: { type: "string" },
                    example: ["core", "attendance", "schedule"],
                  },
                },
              },
            },
          },
        },
        responses: {
          "200": {
            description: "Modul sekolah berhasil diperbarui",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: {
                      type: "object",
                      properties: {
                        schoolId: { type: "string" },
                        modules: {
                          type: "array",
                          items: { type: "string" },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
          "400": {
            description: "Validasi modul atau ID sekolah tidak valid",
            content: {
              "application/json": {
                schema: {
                  oneOf: [
                    { $ref: "#/components/schemas/ValidationErrorResponse" },
                    { $ref: "#/components/schemas/CodeErrorResponse" },
                  ],
                },
              },
            },
          },
          "401": {
            description: "Token tidak ditemukan atau tidak valid",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/UnauthorizedResponse" },
              },
            },
          },
          "404": {
            description: "Sekolah tidak ditemukan",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/CodeErrorResponse" },
              },
            },
          },
          "500": {
            description: "Terjadi kesalahan server (`INTERNAL_ERROR`)",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/CodeErrorResponse" },
              },
            },
          },
        },
      },
    },
    "/api/invoices/preview": {
      post: {
        tags: ["Invoices"],
        summary: "Pratinjau rincian harga & PPN invois",
        description:
          "Menghitung rincian item, subtotal, diskon siklus tahunan (15%), PPN (11%), total tagihan, dan perkiraan tanggal jatuh tempo tanpa menyimpan ke database.",
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/PreviewInvoiceRequest" },
            },
          },
        },
        responses: {
          "200": {
            description: "Hasil pratinjau invois",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/PreviewInvoiceResponse" },
              },
            },
          },
          "400": {
            description: "Validasi gagal",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ValidationErrorResponse" },
              },
            },
          },
          "401": {
            description: "Token tidak ditemukan atau tidak valid",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/UnauthorizedResponse" },
              },
            },
          },
          "500": {
            description: "Terjadi kesalahan server (`INTERNAL_ERROR`)",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/CodeErrorResponse" },
              },
            },
          },
        },
      },
    },
    "/api/invoices/stats": {
      get: {
        tags: ["Invoices"],
        summary: "Ambil statistik invois & tagihan",
        security: [{ bearerAuth: [] }],
        responses: {
          "200": {
            description: "Statistik invois berhasil diambil",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: {
                      type: "object",
                      properties: {
                        billedThisMonth: { type: "integer", example: 148500000 },
                        paidThisMonth: { type: "integer", example: 126200000 },
                        pendingCount: { type: "integer", example: 3 },
                        overdueCount: { type: "integer", example: 0 },
                      },
                    },
                  },
                },
              },
            },
          },
          "401": {
            description: "Token tidak ditemukan atau tidak valid",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/UnauthorizedResponse" },
              },
            },
          },
          "500": {
            description: "Terjadi kesalahan server (`INTERNAL_ERROR`)",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/CodeErrorResponse" },
              },
            },
          },
        },
      },
    },
    "/api/invoices": {
      get: {
        tags: ["Invoices"],
        summary: "Ambil daftar invois",
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: "status",
            in: "query",
            schema: { type: "string", enum: ["unpaid", "paid", "cancelled"] },
          },
          {
            name: "search",
            in: "query",
            description: "Cari berdasarkan nomor invois atau nama sekolah",
            schema: { type: "string" },
          },
          {
            name: "page",
            in: "query",
            schema: { type: "integer", default: 1 },
          },
          {
            name: "limit",
            in: "query",
            schema: { type: "integer", default: 20, maximum: 100 },
          },
        ],
        responses: {
          "200": {
            description: "Daftar invois berhasil diambil",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: {
                      type: "array",
                      items: { $ref: "#/components/schemas/InvoiceListItem" },
                    },
                    meta: { $ref: "#/components/schemas/PaginationMeta" },
                  },
                },
              },
            },
          },
          "401": {
            description: "Token tidak ditemukan atau tidak valid",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/UnauthorizedResponse" },
              },
            },
          },
          "500": {
            description: "Terjadi kesalahan server (`INTERNAL_ERROR`)",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/CodeErrorResponse" },
              },
            },
          },
        },
      },
      post: {
        tags: ["Invoices"],
        summary: "Terbitkan invois baru untuk sekolah terdaftar",
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/CreateInvoiceRequest" },
            },
          },
        },
        responses: {
          "201": {
            description: "Invois berhasil diterbitkan",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: {
                      type: "object",
                      properties: {
                        id: { type: "string" },
                        number: { type: "string", example: "INV/SIMS/2026/12/0144" },
                        total: { type: "integer", example: 5661000 },
                        status: { type: "string", example: "unpaid" },
                        dueDate: { type: "string", example: "2027-01-07" },
                      },
                    },
                  },
                },
              },
            },
          },
          "400": {
            description: "Validasi gagal atau `schoolId` tidak valid",
            content: {
              "application/json": {
                schema: {
                  oneOf: [
                    { $ref: "#/components/schemas/ValidationErrorResponse" },
                    { $ref: "#/components/schemas/CodeErrorResponse" },
                  ],
                },
              },
            },
          },
          "401": {
            description: "Token tidak ditemukan atau tidak valid",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/UnauthorizedResponse" },
              },
            },
          },
          "404": {
            description: "Sekolah tidak ditemukan",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/CodeErrorResponse" },
              },
            },
          },
          "409": {
            description:
              "Masih ada invois `unpaid` untuk siklus yang sama (`UNPAID_INVOICE_EXISTS`) atau modul `one_time` sudah pernah ditagih (`ONE_TIME_MODULE_ALREADY_BILLED`)",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/CodeErrorResponse" },
              },
            },
          },
          "500": {
            description: "Terjadi kesalahan server (`INTERNAL_ERROR`)",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/CodeErrorResponse" },
              },
            },
          },
        },
      },
    },
    "/api/invoices/{id}/pdf": {
      get: {
        tags: ["Invoices"],
        summary: "Unduh PDF invois",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/ResourceObjectId" }],
        responses: {
          "200": {
            description: "File PDF invois",
            content: {
              "application/pdf": {
                schema: { type: "string", format: "binary" },
              },
            },
          },
          "400": {
            description: "ID invois tidak valid",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/CodeErrorResponse" },
              },
            },
          },
          "401": {
            description: "Token tidak ditemukan atau tidak valid",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/UnauthorizedResponse" },
              },
            },
          },
          "404": {
            description: "Invois tidak ditemukan",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/CodeErrorResponse" },
              },
            },
          },
          "500": {
            description: "Terjadi kesalahan server (`INTERNAL_ERROR`)",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/CodeErrorResponse" },
              },
            },
          },
        },
      },
    },
    "/api/invoices/{id}/payments": {
      post: {
        tags: ["Invoices"],
        summary: "Konfirmasi pembayaran manual (tandai invois lunas & auto-create DB sekolah)",
        description:
          "Mengonfirmasi pembayaran manual secara atomik (`unpaid` -> `paid`), mencatat transaksi ke koleksi `payments`, " +
          "mengubah status sekolah menjadi `paid`, memperpanjang `subscriptionEndsAt` sesuai `billingCycle` (+12 bulan untuk `yearly`, +1 bulan untuk `monthly`), " +
          "serta **otomatis membuat database MongoDB** sesuai nama sekolah secara idempoten (format `snake_case` huruf kecil, maks. 63 karakter, contoh: `\"SMA Bina Bangsa\"` -> `\"sma_bina_bangsa\"`). " +
          "Database diinisialisasi dengan dokumen awal pada koleksi `school_profile` (`_id: \"profile\"`) dan nama database disimpan ke field `dbName` pada koleksi `schools`.",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/ResourceObjectId" }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/PayInvoiceRequest" },
            },
          },
        },
        responses: {
          "200": {
            description:
              "Invois ditandai lunas, status sekolah menjadi `paid`, langganan diperpanjang, dan database sekolah dibuat/dipastikan tersedia",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: {
                      type: "object",
                      properties: {
                        invoiceId: { type: "string", example: "67f1a2b3c4d5e6f7a8b9c0d2" },
                        status: { type: "string", example: "paid" },
                        dbName: {
                          type: "string",
                          description: "Nama database MongoDB sekolah yang dibuat atau digunakan kembali",
                          example: "sma_bina_bangsa",
                        },
                      },
                    },
                  },
                },
              },
            },
          },
          "400": {
            description: "ID invois atau body pembayaran tidak valid",
            content: {
              "application/json": {
                schema: {
                  oneOf: [
                    { $ref: "#/components/schemas/ValidationErrorResponse" },
                    { $ref: "#/components/schemas/CodeErrorResponse" },
                  ],
                },
              },
            },
          },
          "401": {
            description: "Token tidak ditemukan atau tidak valid",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/UnauthorizedResponse" },
              },
            },
          },
          "404": {
            description: "Invois tidak ditemukan",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/CodeErrorResponse" },
              },
            },
          },
          "409": {
            description: "Invois sudah lunas (`INVOICE_ALREADY_PAID`) atau dibatalkan (`INVOICE_CANCELLED`)",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/CodeErrorResponse" },
              },
            },
          },
          "422": {
            description: "Nominal pembayaran tidak sesuai total tagihan (`AMOUNT_MISMATCH`)",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/CodeErrorResponse" },
              },
            },
          },
          "500": {
            description: "Terjadi kesalahan server (`INTERNAL_ERROR`)",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/CodeErrorResponse" },
              },
            },
          },
        },
      },
    },
    "/api/invoices/{id}/reminders": {
      post: {
        tags: ["Invoices"],
        summary: "Kirim pengingat tagihan invois",
        description:
          "Mengirim pengingat tagihan ke PIC sekolah dan mencatat riwayatnya pada koleksi `invoice_reminders`. " +
          "Untuk channel `email`, jika `RESEND_API_KEY` dikonfigurasi, email dikirim melalui Resend menggunakan template HTML profesional (`buildInvoiceReminderEmail`) beserta fallback plain text. " +
          "Diberlakukan jeda cooldown 24 jam per invois dan channel.",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/ResourceObjectId" }],
        requestBody: {
          required: false,
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  channels: {
                    type: "array",
                    items: { type: "string", enum: ["email", "whatsapp"] },
                    example: ["email"],
                  },
                },
              },
            },
          },
        },
        responses: {
          "200": {
            description: "Pengingat berhasil diproses",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: {
                      type: "object",
                      properties: {
                        sentAt: { type: "string", format: "date-time" },
                        channels: {
                          type: "array",
                          items: { type: "string" },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
          "400": {
            description: "ID invois atau payload tidak valid",
            content: {
              "application/json": {
                schema: {
                  oneOf: [
                    { $ref: "#/components/schemas/ValidationErrorResponse" },
                    { $ref: "#/components/schemas/CodeErrorResponse" },
                  ],
                },
              },
            },
          },
          "401": {
            description: "Token tidak ditemukan atau tidak valid",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/UnauthorizedResponse" },
              },
            },
          },
          "404": {
            description: "Invois tidak ditemukan",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/CodeErrorResponse" },
              },
            },
          },
          "409": {
            description: "Invois sudah lunas (`INVOICE_ALREADY_PAID`) atau dibatalkan (`INVOICE_CANCELLED`)",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/CodeErrorResponse" },
              },
            },
          },
          "429": {
            description: "Jeda pengiriman pengingat 24 jam belum terpenuhi (`REMINDER_COOLDOWN`)",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/CodeErrorResponse" },
              },
            },
          },
          "500": {
            description: "Terjadi kesalahan server (`INTERNAL_ERROR`)",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/CodeErrorResponse" },
              },
            },
          },
          "502": {
            description: "Pengiriman pengingat ke provider eksternal gagal (`REMINDER_DELIVERY_FAILED`)",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/CodeErrorResponse" },
              },
            },
          },
        },
      },
    },
    "/api/sidebar/counts": {
      get: {
        tags: ["Sidebar"],
        summary: "Ambil jumlah badge navigasi sidebar",
        security: [{ bearerAuth: [] }],
        responses: {
          "200": {
            description: "Jumlah badge sidebar berhasil diambil",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: {
                      type: "object",
                      properties: {
                        consultations: { type: "integer", example: 5 },
                        schools: { type: "integer", example: 142 },
                        unpaidInvoices: { type: "integer", example: 3 },
                        faqs: { nullable: true, type: "integer", example: null },
                      },
                    },
                  },
                },
              },
            },
          },
          "401": {
            description: "Token tidak ditemukan atau tidak valid",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/UnauthorizedResponse" },
              },
            },
          },
          "500": {
            description: "Terjadi kesalahan server (`INTERNAL_ERROR`)",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/CodeErrorResponse" },
              },
            },
          },
        },
      },
    },
  },
  components: {
    securitySchemes: {
      bearerAuth: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT",
        description:
          "Token JWT dari `/api/vendor_auth/login`. Format header: `Authorization: Bearer <token>`. " +
          "Token diverifikasi oleh `authMiddleware` menggunakan `JWT_SECRET`; payload yang valid harus berisi `_id` dan `username`.",
      },
    },
    parameters: {
      AdminObjectId: {
        name: "_id",
        in: "path",
        required: true,
        description: "MongoDB ObjectId user vendor admin (24 karakter hex)",
        schema: {
          type: "string",
          pattern: "^[a-fA-F0-9]{24}$",
          example: "67f1a2b3c4d5e6f7a8b9c0d1",
        },
      },
      ResourceObjectId: {
        name: "id",
        in: "path",
        required: true,
        description: "MongoDB ObjectId (24 karakter hex)",
        schema: {
          type: "string",
          pattern: "^[a-fA-F0-9]{24}$",
          example: "67f1a2b3c4d5e6f7a8b9c0d1",
        },
      },
    },
    schemas: {
      JwtPayload: {
        type: "object",
        required: ["_id", "username"],
        description:
          "Payload JWT yang diterima `verifyToken` dan tersedia pada `req.user` setelah `authMiddleware` berhasil.",
        properties: {
          _id: {
            type: "string",
            description: "ObjectId admin dalam bentuk string",
            example: "67f1a2b3c4d5e6f7a8b9c0d1",
          },
          username: {
            type: "string",
            example: "admin_sims",
          },
          role: {
            type: "string",
            enum: ["super_admin", "staff", "admin", "super_service"],
            example: "admin",
          },
          fullName: {
            type: "string",
            example: "Budi Santoso",
          },
          iat: {
            type: "integer",
            description: "Waktu token diterbitkan (Unix timestamp)",
          },
          exp: {
            type: "integer",
            description: "Waktu token kedaluwarsa (Unix timestamp)",
          },
        },
      },
      UnauthorizedResponse: {
        type: "object",
        properties: {
          message: {
            type: "string",
            enum: [
              "Token tidak ditemukan. Gunakan header: Authorization: Bearer <token>",
              "Token tidak valid atau kadaluarsa",
            ],
          },
        },
      },
      LoginRequest: {
        type: "object",
        required: ["password"],
        description:
          "Kirim salah satu dari `username` atau `email` bersama `password`.",
        properties: {
          username: {
            type: "string",
            example: "admin_sims",
          },
          email: {
            type: "string",
            format: "email",
            example: "admin@example.com",
          },
          password: {
            type: "string",
            format: "password",
            example: "Password123",
          },
        },
      },
      LoginResponse: {
        type: "object",
        properties: {
          success: { type: "boolean", example: true },
          message: { type: "string", example: "Login berhasil" },
          user: {
            type: "object",
            properties: {
              _id: { type: "string", example: "67f1a2b3c4d5e6f7a8b9c0d1" },
              username: { type: "string", example: "admin_sims" },
              fullName: { type: "string", example: "Budi Santoso" },
              role: {
                type: "string",
                enum: ["super_admin", "staff", "admin", "super_service"],
                example: "admin",
              },
            },
          },
          token: {
            type: "string",
            example: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
          },
        },
      },
      MeResponse: {
        type: "object",
        properties: {
          success: { type: "boolean", example: true },
          user: {
            type: "object",
            properties: {
              _id: { type: "string", example: "67f1a2b3c4d5e6f7a8b9c0d1" },
              username: { type: "string", example: "admin_sims" },
              fullName: { type: "string", example: "Budi Santoso" },
              role: {
                type: "string",
                enum: ["super_admin", "staff", "admin", "super_service"],
                example: "admin",
              },
            },
          },
        },
      },
      ChangePasswordRequest: {
        type: "object",
        required: ["oldPassword", "newPassword"],
        properties: {
          oldPassword: {
            type: "string",
            format: "password",
            minLength: 1,
            example: "Password123",
          },
          newPassword: {
            type: "string",
            format: "password",
            minLength: 8,
            maxLength: 72,
            description:
              "Minimal 8 karakter, maksimal 72 karakter, harus mengandung huruf kecil, huruf besar, angka, dan tidak boleh sama dengan `oldPassword`.",
            example: "NewPassword123",
          },
        },
      },
      ChangePasswordValidationErrorResponse: {
        type: "object",
        properties: {
          success: { type: "boolean", example: false },
          message: { type: "string", example: "Validasi gagal" },
          errors: {
            type: "array",
            items: {
              type: "object",
              properties: {
                field: { type: "string", example: "newPassword" },
                message: {
                  type: "string",
                  example: "Password baru minimal 8 karakter.",
                },
              },
            },
          },
        },
      },
      CreateMessageRequest: {
        type: "object",
        required: ["fullName", "contact", "schoolName", "educationLevel", "notes"],
        properties: {
          fullName: {
            type: "string",
            minLength: 3,
            maxLength: 100,
            example: "Siti Aminah",
          },
          contact: {
            type: "string",
            minLength: 1,
            description: "Email atau nomor WhatsApp",
            example: "081234567890",
          },
          schoolName: {
            type: "string",
            minLength: 3,
            maxLength: 150,
            example: "SMA Negeri 1 Jakarta",
          },
          educationLevel: {
            type: "string",
            enum: ["SD", "SMP", "SMA", "YAYASAN"],
            example: "SMA",
          },
          notes: {
            type: "string",
            minLength: 10,
            example: "Kami tertarik berkonsultasi mengenai implementasi SIMS di sekolah kami.",
          },
        },
      },
      MessageItem: {
        type: "object",
        properties: {
          _id: { type: "string", example: "67f1a2b3c4d5e6f7a8b9c0d2" },
          fullName: { type: "string", example: "Siti Aminah" },
          notes: {
            type: "string",
            example: "Kami tertarik berkonsultasi mengenai implementasi SIMS di sekolah kami.",
          },
          schoolName: { type: "string", example: "SMA Negeri 1 Jakarta" },
          contact: { type: "string", example: "081234567890" },
          educationLevel: {
            type: "string",
            enum: ["SD", "SMP", "SMA", "YAYASAN"],
            example: "SMA",
          },
          date: {
            type: "string",
            format: "date-time",
            example: "2026-12-22T13:19:11.000Z",
          },
        },
      },
      CreateMessageResponse: {
        type: "object",
        properties: {
          success: { type: "boolean", example: true },
          message_tittle: {
            type: "string",
            example: "Permintaan berhasil dikirim!",
          },
          message: {
            type: "string",
            example: "Terima kasih. Tim kami akan segera menghubungi Anda.",
          },
          data: {
            $ref: "#/components/schemas/MessageItem",
          },
        },
      },
      VendorAdminInput: {
        type: "object",
        required: [
          "username",
          "fullName",
          "email",
          "phoneNumber",
          "role",
          "password",
        ],
        properties: {
          username: {
            type: "string",
            minLength: 3,
            maxLength: 50,
            pattern: "^[a-zA-Z0-9._-]+$",
            example: "admin.sims01",
          },
          fullName: {
            type: "string",
            minLength: 3,
            maxLength: 100,
            example: "Budi Santoso",
          },
          email: {
            type: "string",
            format: "email",
            maxLength: 100,
            example: "budi@example.com",
          },
          phoneNumber: {
            type: "string",
            minLength: 8,
            maxLength: 20,
            pattern: "^[0-9+\\s()-]+$",
            example: "+6281234567890",
          },
          role: {
            type: "string",
            enum: ["super_admin", "staff", "admin", "super_service"],
            example: "admin",
          },
          password: {
            type: "string",
            format: "password",
            minLength: 8,
            maxLength: 72,
            description:
              "Minimal 8 karakter, harus mengandung huruf kecil, huruf besar, dan angka.",
            example: "Password123",
          },
        },
      },
      VendorAdminPublicItem: {
        type: "object",
        properties: {
          _id: { type: "string", example: "67f1a2b3c4d5e6f7a8b9c0d1" },
          fullName: { type: "string", example: "Budi Santoso" },
          username: { type: "string", example: "admin.sims01" },
          email: { type: "string", format: "email", example: "budi@example.com" },
          phoneNumber: { type: "string", example: "+6281234567890" },
          role: {
            type: "string",
            enum: ["super_admin", "staff", "admin", "super_service"],
            example: "admin",
          },
          status: { type: "string", example: "active" },
          time: {
            type: "object",
            properties: {
              createdAt: {
                type: "string",
                format: "date-time",
                example: "2026-12-22T13:19:11.000Z",
              },
              updatedAt: {
                type: "string",
                format: "date-time",
                example: "2026-12-22T13:19:11.000Z",
              },
            },
          },
        },
      },
      VendorAdminItem: {
        allOf: [
          { $ref: "#/components/schemas/VendorAdminPublicItem" },
          {
            type: "object",
            properties: {
              passwordHash: {
                type: "string",
                example: "$2b$10$...",
              },
            },
          },
        ],
      },
      CreateVendorAdminResponse: {
        type: "object",
        properties: {
          success: { type: "boolean", example: true },
          success_tittle: {
            type: "string",
            example: "Tambah admin succes",
          },
          message: {
            type: "string",
            example: "Terima kasih. Tim kami akan segera menghubungi Anda.",
          },
          data: {
            $ref: "#/components/schemas/VendorAdminItem",
          },
        },
      },
      MongoUpdateResult: {
        type: "object",
        properties: {
          acknowledged: { type: "boolean", example: true },
          modifiedCount: { type: "integer", example: 1 },
          upsertedId: { nullable: true, type: "string", example: null },
          upsertedCount: { type: "integer", example: 0 },
          matchedCount: { type: "integer", example: 1 },
        },
      },
      MongoDeleteResult: {
        type: "object",
        properties: {
          acknowledged: { type: "boolean", example: true },
          deletedCount: { type: "integer", example: 1 },
        },
      },
      ValidationErrorResponse: {
        type: "object",
        description:
          "Format error dari middleware `validate` (`src/lib/middleware/validate.ts`).",
        properties: {
          success: { type: "boolean", example: false },
          message_tittle: { type: "string", example: "Validasi Gagal" },
          errors: {
            type: "array",
            items: {
              type: "object",
              properties: {
                field: { type: "string", example: "username" },
                message: {
                  type: "string",
                  example: "Username wajib diisi.",
                },
              },
            },
          },
        },
      },
      ErrorMessageResponse: {
        type: "object",
        properties: {
          success: { type: "boolean", example: false },
          message: { type: "string", example: "Terjadi kesalahan" },
        },
      },
      ErrorMessageWithTitleResponse: {
        type: "object",
        properties: {
          success: { type: "boolean", example: false },
          message_tittle: {
            type: "string",
            example: "Gagal Mengirim Permintaan",
          },
          message: {
            type: "string",
            example:
              "Nama Lengkap, Jenjang Pendidikan, Nama Institusi, Contact, dan Catatan wajib di isi.",
          },
        },
      },
      ServerErrorDetailResponse: {
        type: "object",
        properties: {
          success: { type: "boolean", example: false },
          message: { type: "string", example: "Terjadi kesalahan server" },
          error: {
            type: "object",
            properties: {
              name: { type: "string", example: "Error" },
              message: { type: "string", example: "Database error" },
            },
          },
        },
      },
      SimpleServerErrorResponse: {
        type: "object",
        properties: {
          message: { type: "string", example: "Terjadi kesalahan server" },
          error: { type: "object" },
        },
      },
      ModuleItem: {
        type: "object",
        required: ["id", "name", "description", "price", "type", "required"],
        properties: {
          id: {
            type: "string",
            example: "core",
          },
          name: {
            type: "string",
            example: "Data Induk & Dasbor Inti",
          },
          description: {
            type: "string",
            example: "Siswa, guru, kelas & tahun ajaran.",
          },
          price: {
            type: "integer",
            description: "Harga modul dalam rupiah",
            example: 350000,
          },
          type: {
            type: "string",
            enum: ["monthly", "one_time"],
            example: "monthly",
          },
          required: {
            type: "boolean",
            example: true,
          },
        },
      },
      PaginationMeta: {
        type: "object",
        properties: {
          page: { type: "integer", example: 1 },
          limit: { type: "integer", example: 20 },
          total: { type: "integer", example: 142 },
        },
      },
      CodeErrorResponse: {
        type: "object",
        properties: {
          success: { type: "boolean", example: false },
          message: { type: "string", example: "NPSN sudah terdaftar" },
          error: {
            type: "object",
            properties: {
              code: { type: "string", example: "NPSN_EXISTS" },
              message: { type: "string", example: "NPSN sudah terdaftar" },
              field: { type: "string", example: "npsn" },
            },
          },
        },
      },
      CreateSchoolRequest: {
        type: "object",
        required: ["name", "npsn", "level", "billingCycle", "pic", "moduleIds"],
        description:
          "Mendukung alias `schoolName` untuk `name`, `educationLevel` untuk `level`, serta `modules` untuk `moduleIds`. " +
          "Field `pic` wajib berupa object nested `{ name, email, whatsapp }`.",
        properties: {
          name: {
            type: "string",
            minLength: 3,
            maxLength: 150,
            example: "SMA Bina Bangsa",
          },
          npsn: {
            type: "string",
            pattern: "^\\d{8}$",
            description: "Wajib tepat 8 digit angka dan unik",
            example: "20108876",
          },
          level: {
            type: "string",
            enum: ["SD", "SMP", "SMA", "SMK", "MA", "YAYASAN"],
            example: "SMA",
          },
          address: {
            type: "string",
            nullable: true,
            maxLength: 100,
            example: "Jl. Merdeka No. 1, Jakarta",
          },
          studentCount: {
            type: "integer",
            nullable: true,
            minimum: 0,
            description: "Menerima angka bulat non-negatif, string numerik, atau kosong/`null`",
            example: 640,
          },
          billingCycle: {
            type: "string",
            enum: ["yearly", "monthly"],
            example: "yearly",
          },
          pic: {
            type: "object",
            required: ["name", "email", "whatsapp"],
            properties: {
              name: {
                type: "string",
                minLength: 1,
                maxLength: 100,
                example: "Dra. Ratna Sari",
              },
              email: {
                type: "string",
                format: "email",
                maxLength: 100,
                example: "tu@smabinabangsa.sch.id",
              },
              whatsapp: {
                type: "string",
                minLength: 8,
                maxLength: 20,
                pattern: "^[0-9+\\s()-]+$",
                example: "081200000000",
              },
            },
          },
          moduleIds: {
            type: "array",
            minItems: 1,
            description: "Minimal berisi `core`, ID modul valid & aktif, tanpa duplikat",
            items: { type: "string" },
            example: ["core", "schedule", "attendance", "grading", "dapodik"],
          },
        },
      },
      CreateSchoolResponse: {
        type: "object",
        properties: {
          success: { type: "boolean", example: true },
          message: {
            type: "string",
            example: "Mitra sekolah berhasil ditambahkan dan invois diterbitkan.",
          },
          data: {
            type: "object",
            properties: {
              schoolId: { type: "string", example: "67f1a2b3c4d5e6f7a8b9c0d1" },
              invoiceId: { type: "string", example: "67f1a2b3c4d5e6f7a8b9c0d2" },
              invoiceNumber: { type: "string", example: "INV/SIMS/2026/12/0143" },
              total: { type: "integer", example: 10178700 },
            },
          },
        },
      },
      SchoolListItem: {
        type: "object",
        properties: {
          id: { type: "string", example: "67f1a2b3c4d5e6f7a8b9c0d1" },
          name: { type: "string", example: "SMA Kartika Wijaya" },
          npsn: { type: "string", example: "20531120" },
          level: { type: "string", example: "SMA" },
          address: { type: "string", nullable: true, example: "Jl. Merdeka No. 1, Surabaya" },
          studentCount: { type: "integer", nullable: true, example: 640 },
          modules: {
            type: "array",
            items: { type: "string" },
            example: ["core", "attendance", "dapodik"],
          },
          status: { type: "string", enum: ["unpaid", "paid", "cancelled"], example: "unpaid" },
          billingCycle: { type: "string", enum: ["yearly", "monthly"], example: "yearly" },
        },
      },
      SchoolDetail: {
        allOf: [
          { $ref: "#/components/schemas/SchoolListItem" },
          {
            type: "object",
            properties: {
              pic: {
                type: "object",
                properties: {
                  name: { type: "string", example: "Dra. Ratna Sari" },
                  email: { type: "string", example: "tu@smabinabangsa.sch.id" },
                  whatsapp: { type: "string", example: "081200000000" },
                },
              },
            },
          },
        ],
      },
      PreviewInvoiceRequest: {
        type: "object",
        required: ["billingCycle", "moduleIds"],
        properties: {
          billingCycle: {
            type: "string",
            enum: ["yearly", "monthly"],
            example: "yearly",
          },
          moduleIds: {
            type: "array",
            items: { type: "string" },
            example: ["core", "schedule", "attendance", "grading", "dapodik"],
          },
        },
      },
      PreviewInvoiceResponse: {
        type: "object",
        properties: {
          success: { type: "boolean", example: true },
          data: {
            type: "object",
            properties: {
              items: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    moduleId: { type: "string", example: "core" },
                    name: { type: "string", example: "Data Induk Siswa & Guru (Inti)" },
                    amount: { type: "integer", example: 3570000 },
                  },
                },
              },
              discountPercent: { type: "integer", example: 15 },
              subtotal: { type: "integer", example: 9170000 },
              taxPercent: { type: "integer", example: 11 },
              tax: { type: "integer", example: 1008700 },
              total: { type: "integer", example: 10178700 },
              dueDate: { type: "string", example: "2027-01-07" },
            },
          },
        },
      },
      InvoiceListItem: {
        type: "object",
        properties: {
          id: { type: "string", example: "67f1a2b3c4d5e6f7a8b9c0d2" },
          number: { type: "string", example: "INV/SIMS/2026/12/0143" },
          school: {
            type: "object",
            properties: {
              id: { type: "string", example: "67f1a2b3c4d5e6f7a8b9c0d1" },
              name: { type: "string", example: "SMA Bina Bangsa" },
            },
          },
          moduleCount: { type: "integer", example: 5 },
          billingCycle: { type: "string", enum: ["yearly", "monthly"], example: "yearly" },
          total: { type: "integer", example: 10178700 },
          dueDate: { type: "string", example: "2027-01-07" },
          status: { type: "string", enum: ["unpaid", "paid", "cancelled"], example: "unpaid" },
          isOverdue: { type: "boolean", example: false },
        },
      },
      CreateInvoiceRequest: {
        type: "object",
        required: ["schoolId", "billingCycle", "moduleIds"],
        properties: {
          schoolId: { type: "string", example: "67f1a2b3c4d5e6f7a8b9c0d1" },
          billingCycle: {
            type: "string",
            enum: ["yearly", "monthly"],
            example: "yearly",
          },
          moduleIds: {
            type: "array",
            items: { type: "string" },
            example: ["core", "attendance"],
          },
        },
      },
      PayInvoiceRequest: {
        type: "object",
        required: ["amount", "paidAt", "method"],
        properties: {
          amount: { type: "integer", example: 10178700 },
          paidAt: { type: "string", example: "2026-12-24" },
          method: { type: "string", example: "bank_transfer" },
          note: { type: "string", example: "Transfer sudah dicek" },
        },
      },
    },
  },
} as const;
