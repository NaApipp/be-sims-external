# API SIMS

Backend REST API untuk layanan **SIMS** berbasis **Express**, **TypeScript**, dan **MongoDB**, dengan validasi input menggunakan **Zod** serta dokumentasi interaktif menggunakan **Swagger / OpenAPI 3.0.3**. Project ini siap dijalankan secara lokal maupun dideploy sebagai serverless function di **Vercel**.

---

## Tech Stack

- **Runtime & Framework:** Node.js, Express (`^5.3.0`), TypeScript
- **Database:** MongoDB (`mongodb ^7.10.1`)
- **Validasi Schema:** Zod (`^4.6.7`)
- **Autentikasi & Keamanan:** `jsonwebtoken`, `bcryptjs`, `jose`, `cors`
- **Dokumentasi API:** `swagger-ui-express` (OpenAPI 3.0.3)
- **Deployment:** Vercel (`@vercel/node`)

---

## Struktur Direktori

```text
api-sims/
├── api/
│   └── index.ts                    # Entry point serverless untuk Vercel
├── src/
│   ├── app.ts                      # Konfigurasi aplikasi Express & routing utama
│   ├── server.ts                   # Entry point server pengembangan lokal
│   ├── controllers/
│   │   ├── adminController.ts      # Handler CRUD vendor_admin
│   │   ├── authController.ts       # Handler login, logout, me
│   │   └── messageControllers.ts   # Handler pesan konsultasi (lp_message)
│   ├── docs/
│   │   ├── openapi.ts              # Definisi spesifikasi OpenAPI 3.0.3
│   │   └── swagger.ts              # Router Swagger UI (/api-docs & /api-docs.json)
│   ├── lib/
│   │   ├── mongodb.ts              # Koneksi singleton MongoClient
│   │   └── middleware/
│   │       └── validate.ts         # Middleware validasi request berbasis Zod
│   ├── routes/
│   │   ├── adminRoutes.ts          # Route /api/vendor_admin
│   │   ├── authRoutes.ts           # Route /api/vendor_auth
│   │   └── messageRoutes.ts        # Route /api/message
│   └── schema/
│       ├── admin.schema.ts         # Schema validasi tambah & update admin
│       └── message.schema.ts       # Schema validasi form konsultasi
├── openapi.json                    # File statis OpenAPI 3.0.3
├── package.json
├── tsconfig.json
└── vercel.json                     # Konfigurasi build & rewrite Vercel
```

---

## Prasyarat & Instalasi

1. Pastikan **Node.js** dan **npm** sudah terpasang.
2. Install dependencies:

```bash
npm install
```

3. Buat file `.env` di root project dan isi variabel environment berikut:

```env
PORT=3000
NODE_ENV=development
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>/<db>?retryWrites=true&w=majority
DB_DASHBOARD_ADMIN=<nama_database_mongodb>
JWT_SECRET=<secret_key_jwt>
```

### Daftar Environment Variable

| Variabel | Wajib | Keterangan |
| --- | --- | --- |
| `MONGODB_URI` | Ya | Connection string MongoDB (`src/lib/mongodb.ts`) |
| `DB_DASHBOARD_ADMIN` | Ya | Nama database MongoDB untuk koleksi `vendor_admin` dan `lp_message` |
| `JWT_SECRET` | Ya (untuk login) | Secret key penandatanganan token JWT (`expiresIn: 1d`) |
| `PORT` | Tidak | Port server lokal (default: `3000`) |
| `NODE_ENV` | Tidak | Mode runtime (`development` mengaktifkan caching `MongoClient` di global) |
| `RESEND_API_KEY` | Tidak | API key Resend (saat ini integrasi email di-comment pada `messageControllers.ts`) |

---

## Menjalankan Project

| Perintah | Deskripsi |
| --- | --- |
| `npm run dev` | Menjalankan server lokal dengan hot-reload (`tsx watch src/server.ts`) |
| `npm run build` | Mengompilasi TypeScript ke folder `dist/` (`tsc`) |
| `npm start` | Menjalankan hasil build produksi (`node dist/server.js`) |

Setelah berjalan secara lokal, server aktif di `http://localhost:3000` (atau sesuai `PORT` pada `.env`).

---

## Dokumentasi API (Swagger / OpenAPI)

Dokumentasi API interaktif tersedia melalui endpoint berikut:

- **Swagger UI:** `/api-docs` (contoh lokal: `http://localhost:3000/api-docs`)
- **OpenAPI JSON (endpoint):** `/api-docs.json`
- **OpenAPI JSON (file statis):** `openapi.json`

Pada environment Vercel (`process.env.VERCEL`), Swagger UI otomatis memuat aset CSS/JS dari CDN agar kompatibel dengan runtime serverless.

---

## Ringkasan Endpoint

### Health Check
| Method | Endpoint | Deskripsi |
| --- | --- | --- |
| `GET` | `/` | Mengecek status API (`{ "message": "API SIMS Active" }`) |

### Vendor Auth (`/api/vendor_auth`)
| Method | Endpoint | Deskripsi |
| --- | --- | --- |
| `POST` | `/api/vendor_auth/login` | Login menggunakan `username` & `password`, mengembalikan data user dan JWT `token` |
| `POST` | `/api/vendor_auth/logout` | Menghapus cookie `token` dan mengatur `Cache-Control: no-store` |
| `GET` | `/api/vendor_auth/me` | Mengambil profil user aktif *(handler saat ini masih kosong / belum diimplementasikan)* |

### Message / Konsultasi (`/api/message`)
| Method | Endpoint | Deskripsi |
| --- | --- | --- |
| `POST` | `/api/message` | Menyimpan pesan konsultasi baru ke koleksi `lp_message` |
| `GET` | `/api/message` | Mengambil seluruh pesan konsultasi dari koleksi `lp_message` |

### Vendor Admin (`/api/vendor_admin`)
| Method | Endpoint | Deskripsi |
| --- | --- | --- |
| `POST` | `/api/vendor_admin` | Menambahkan user vendor admin baru ke koleksi `vendor_admin` (password di-hash dengan `bcrypt`) |
| `GET` | `/api/vendor_admin` | Mengambil seluruh data user vendor admin |
| `GET` | `/api/vendor_admin/:_id` | Mengambil detail user vendor admin berdasarkan MongoDB ObjectId (tanpa `passwordHash`) |
| `PATCH` | `/api/vendor_admin/:_id` | Memperbarui data user vendor admin berdasarkan MongoDB ObjectId |
| `DELETE` | `/api/vendor_admin/:_id` | Menghapus user vendor admin berdasarkan MongoDB ObjectId |

---

## Koleksi MongoDB

- **`vendor_admin`** — Menyimpan data akun admin (`fullName`, `username`, `email`, `phoneNumber`, `role`, `passwordHash`, `status`, `time.createdAt`, `time.updatedAt`). Nilai `role` yang valid: `super_admin`, `staff`, `admin`, `super_service`.
- **`lp_message`** — Menyimpan data pesan konsultasi (`fullName`, `contact`, `schoolName`, `educationLevel`, `notes`, `date`). Nilai `educationLevel` yang valid: `SD`, `SMP`, `SMA`.

---

## Deployment (Vercel)

Project ini dikonfigurasi untuk Vercel melalui `vercel.json`:

- Seluruh request (`/(.*)`) diarahkan ke `/api` (`api/index.ts`).
- `api/index.ts` mengimpor instance Express `app` dari `src/app.ts` tanpa memanggil `app.listen()`.

---

## Catatan Kondisi Kode Saat Ini

- **Autentikasi Route:** `authMiddleware` pada `src/routes/authRoutes.ts`, `src/routes/messageRoutes.ts`, dan `src/routes/adminRoutes.ts` masih dalam kondisi di-comment, sehingga seluruh endpoint saat ini dapat diakses tanpa Bearer token.
- **Endpoint `/api/vendor_auth/me`:** Fungsi `me` pada `src/controllers/authController.ts` belum memiliki implementasi.
- **CORS & Origin Check:** Konfigurasi `cors` dan `originCheck` di `src/app.ts` saat ini masih di-comment.
- **Validasi `POST /api/message`:** Route ini memanggil `validate(consultationSchema)`, di mana `validate.ts` melakukan parsing `{ body, query, params }`, sedangkan `consultationSchema` didefinisikan tanpa wrapper `body`.
