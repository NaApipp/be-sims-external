export const openApiSpec = {
  openapi: "3.0.3",
  info: {
    title: "API SIMS Documentation",
    version: "1.0.0",
    description:
      "Dokumentasi API untuk layanan SIMS (Vendor Auth, Konsultasi/Pesan, dan Manajemen Vendor Admin).\n\n" +
      "**Autentikasi:** Kirim token dari `/api/vendor_auth/login` pada header `Authorization: Bearer <token>`. " +
      "Middleware autentikasi memverifikasi token dengan `JWT_SECRET` dan menetapkan payload JWT ke `req.user`. " +
      "Saat ini `authMiddleware` belum dipasang pada route project, sehingga endpoint yang belum dilindungi tetap dapat diakses tanpa token.",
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
      description: "Autentikasi admin vendor (`/api/vendor_auth`)",
    },
    {
      name: "Message",
      description: "Form konsultasi dan daftar pesan (`/api/message`)",
    },
    {
      name: "Vendor Admin",
      description: "Manajemen data user vendor admin (`/api/vendor_admin`)",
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
          "Melakukan autentikasi berdasarkan `username` dan `password` pada koleksi `vendor_admin`, lalu mengembalikan JWT token (`expiresIn: 1d`). " +
          "Payload token berisi `_id`, `username`, serta `role` dan `fullName` bila tersedia. " +
          "Middleware `authMiddleware` memvalidasi payload tersebut sebagai `UserPayload`.",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/LoginRequest",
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
            description: "Username atau password tidak diisi",
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/ErrorMessageResponse",
                },
                example: {
                  success: false,
                  message: "Username dan password wajib diisi.",
                },
              },
            },
          },
          "401": {
            description: "Username atau password salah",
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
          "Menghapus cookie `token` (jika ada) dan mengatur header `Cache-Control: no-store`. Karena JWT bersifat stateless, client tetap perlu menghapus token dari penyimpanan lokal.",
        security: [{}, { bearerAuth: [] }],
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
                      example:
                        "Logout berhasil. Hapus token dari penyimpanan client; JWT stateless tidak dapat dicabut oleh server.",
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
        summary: "Ambil profil user aktif (Belum diimplementasikan)",
        description:
          "**Catatan:** Handler `me` pada `src/controllers/authController.ts` saat ini masih kosong (belum diimplementasikan). " +
          "`authMiddleware` sudah disesuaikan, tetapi belum dipasang pada `src/routes/authRoutes.ts`. " +
          "Ketika dipasang, payload terverifikasi tersedia di `req.user`.",
        security: [{}, { bearerAuth: [] }],
        responses: {
          "200": {
            description:
              "Rencana response profil user ketika handler sudah diimplementasikan (saat ini belum aktif).",
          },
          "401": {
            description:
              "Rencana response ketika header Bearer tidak ada atau token tidak valid/kedaluwarsa.",
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/UnauthorizedResponse",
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
          "Endpoint publik untuk mengirim formulir konsultasi ke koleksi `lp_message`.\n\n" +
          "**Catatan Teknis:** Route ini menggunakan middleware `validate(consultationSchema)` yang mem-parse `{ body, query, params }`, sedangkan `consultationSchema` didefinisikan tanpa wrapper `body`.",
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
                    { $ref: "#/components/schemas/ErrorMessageResponse" },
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
          "Mengambil seluruh dokumen pesan dari koleksi `lp_message`. Saat ini endpoint bersifat publik karena `authMiddleware` masih di-comment.",
        security: [{}, { bearerAuth: [] }],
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
          "Membuat user admin baru pada koleksi `vendor_admin` dengan validasi `addUserAdminSchema` dan hashing password menggunakan bcrypt.",
        security: [{}, { bearerAuth: [] }],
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
        description: "Mengambil seluruh data dari koleksi `vendor_admin`.",
        security: [{}, { bearerAuth: [] }],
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
          "Mengambil satu dokumen user vendor admin berdasarkan MongoDB ObjectId (`_id`). Field `passwordHash` dikecualikan dari hasil response.",
        security: [{}, { bearerAuth: [] }],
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
          "Memperbarui data user vendor admin berdasarkan MongoDB ObjectId (`_id`) dengan validasi `updateUserAdminSchema`. " +
          "Sesuai schema saat ini, seluruh field pada body wajib dikirim.",
        security: [{}, { bearerAuth: [] }],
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
          "Menghapus satu user vendor admin dari koleksi `vendor_admin` berdasarkan MongoDB ObjectId (`_id`).",
        security: [{}, { bearerAuth: [] }],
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
        required: ["username", "password"],
        properties: {
          username: {
            type: "string",
            example: "admin_sims",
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
            enum: ["SD", "SMP", "SMA"],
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
            enum: ["SD", "SMP", "SMA"],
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
          success_tittle: {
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
          "Format error dari middleware `validate` (field `massage` dan `fiels` sesuai implementasi di `src/lib/middleware/validate.ts`).",
        properties: {
          success: { type: "boolean", example: false },
          massage: { type: "string", example: "Validasi Gagal" },
          errors: {
            type: "array",
            items: {
              type: "object",
              properties: {
                fiels: { type: "string", example: "username" },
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
    },
  },
} as const;
