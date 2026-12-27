# SIMS Admin: Spesifikasi API

Status: **draf untuk diskusi**. Bagian bertanda **(asumsi)** belum dikonfirmasi.

## 1. Ruang lingkup

| Halaman | Fungsi |
|---|---|
| Mitra Sekolah | Melihat mitra, statistik, dan mengatur modul |
| Tambah Mitra & Fitur | Mendaftarkan mitra, memilih modul, menerbitkan invois |
| Invois & Tagihan | Memantau tagihan, PDF, pengingat, konfirmasi pembayaran |

Di luar lingkup: Ringkasan, Konsultasi Masuk, Kelola FAQ, Konten & Mitra, Kesehatan Server.

Pembayaran saat ini **dikonfirmasi manual oleh admin**. Payment gateway menyusul (lihat bagian 9).

## 2. Arsitektur

Satu service (Express + TypeScript) dan satu database, dipisah per modul. Alasannya: menyimpan sekolah, langganan, dan invois harus berhasil atau gagal bersamaan. Database yang disarankan PostgreSQL **(asumsi)**.

```
src/
  modules/
    auth/
    schools/        # routes, controller, service, repository, schema
    catalog/
    invoices/
    payments/
    navigation/
  shared/
    pricing.ts      # satu-satunya tempat hitung harga
    invoice-number.ts
    pdf.ts
    notification.ts
    errors.ts
  app.ts
```

Alur lapisan: `route → validasi → controller → service → repository`. Aturan bisnis hanya ada di service.

## 3. Konvensi

- Base URL: `/api`
- Format: JSON dengan field `camelCase`, kolom database `snake_case`
- Uang: **integer rupiah** (`350000`), tanpa desimal
- Waktu: ISO 8601. Tanggal bisnis memakai zona `Asia/Jakarta`
- ID di contoh (`sch_143`) hanya ilustrasi
- Auth: semua endpoint butuh sesi admin lewat cookie `httpOnly`, `Secure`, `SameSite`, kecuali login
- Endpoint yang mengubah data harus dilindungi dari CSRF

### Bentuk response

```json
{ "data": {}, "meta": { "page": 1, "limit": 20, "total": 142 } }
```

`meta` hanya ada di endpoint daftar. `limit` default 20, maksimal 100.

### Bentuk error

```json
{ "error": { "code": "NPSN_EXISTS", "message": "NPSN sudah terdaftar", "field": "npsn" } }
```

| HTTP | Code | Arti |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Input tidak valid |
| 401 | `UNAUTHENTICATED` | Belum login atau sesi habis |
| 403 | `FORBIDDEN` | Tidak punya akses |
| 404 | `NOT_FOUND` | Data tidak ditemukan |
| 409 | `NPSN_EXISTS` | NPSN sudah dipakai |
| 409 | `INVOICE_ALREADY_PAID` | Invois sudah lunas |
| 422 | `AMOUNT_MISMATCH` | Nominal bayar tidak sama dengan tagihan |
| 429 | `REMINDER_COOLDOWN` | Pengingat baru saja dikirim |
| 500 | `INTERNAL_ERROR` | Kesalahan server, jangan bocorkan detail |

## 4. Aturan bisnis

### 4.1 Katalog modul

| ID | Nama | Harga | Tipe | Wajib |
|---|---|---|---|---|
| `core` | Data Induk & Dasbor Inti | 350000 | monthly | ya |
| `schedule` | Jadwal Pelajaran | 150000 | monthly | tidak |
| `attendance` | Absensi Digital | 150000 | monthly | tidak |
| `grading` | Penilaian & Rapor | 200000 | monthly | tidak |
| `mobile` | Portal Siswa Mobile | 200000 | monthly | tidak |
| `dapodik` | Migrasi Dapodik | 500000 | one_time | tidak |
| `homeroom_account` | Kelola Wali Kelas & Akun | 150000 | monthly | tidak |

Status wajib untuk `core` adalah **(asumsi)**.

### 4.2 Perhitungan harga

Untuk siklus tahunan (`yearly`):

```
item bulanan  = harga × 12 × 85%
item one_time = harga (tanpa diskon)
subtotal      = jumlah semua item
pajak         = round(subtotal × 11%)
total         = subtotal + pajak
```

Contoh (core, schedule, attendance, grading, dapodik):

| Komponen | Nominal |
|---|---|
| core | 3570000 |
| schedule | 1530000 |
| attendance | 1530000 |
| grading | 2040000 |
| dapodik | 500000 |
| **subtotal** | **9170000** |
| PPN 11% | 1008700 |
| **total** | **10178700** |

- Simpan persentase pajak dan diskon sebagai konfigurasi, lalu salin nilainya ke invois.
- FE **tidak pernah** mengirim harga. Backend selalu menghitung ulang.
- Siklus selain tahunan belum terlihat di UI. `monthly` tanpa diskon adalah **(asumsi)**.
- Modul `one_time` hanya ditagih sekali per sekolah.

### 4.3 Status

**Sekolah**

| Status | Arti |
|---|---|
| `unpaid` | Baru didaftarkan, tagihan belum dibayar |
| `paid` | Tagihan sudah lunas |
| `cancelled` | Dibatalkan |

**Invois** yang disimpan: `unpaid`, `paid`, `cancelled`.

`overdue` tidak disimpan, tetapi dihitung: `status = 'unpaid' AND due_date < hari ini`.

### 4.4 Nomor dan jatuh tempo

- Format: `INV/SIMS/{YYYY}/{MM}/{urut 4 digit}`
- Nomor dibuat saat invois disimpan, di dalam transaksi, dengan penguncian baris pada `invoice_sequences`
- Urutan berlanjut selama satu tahun **(asumsi)**
- Jatuh tempo = tanggal terbit + 14 hari **(asumsi)**

## 5. Database

```mermaid
erDiagram
    schools ||--|{ school_contacts : has
    schools ||--|| subscriptions : has
    subscriptions ||--|{ subscription_modules : contains
    modules ||--o{ subscription_modules : used_in
    schools ||--o{ invoices : billed
    invoices ||--|{ invoice_items : contains
    modules ||--o{ invoice_items : referenced
    invoices ||--o{ payments : paid_by
    invoices ||--o{ invoice_reminders : reminded
```

| Tabel | Kolom utama |
|---|---|
| `users` | id, name, email (unik), password_hash, role |
| `schools` | id, name, npsn (unik), level, address, status, db_name (nullable), student_count (nullable), subscription_ends_at (nullable), created_at |
| `school_contacts` | id, school_id, name, email, whatsapp |
| `modules` | id, name, description, price, type, is_required, is_active |
| `subscriptions` | id, school_id (unik), billing_cycle, started_at, ends_at |
| `subscription_modules` | subscription_id, module_id (unik berpasangan) |
| `invoices` | id, number (unik), school_id, billing_cycle, discount_percent, tax_percent, subtotal, tax, total, status, issued_at, due_date, paid_at |
| `invoice_items` | id, invoice_id, module_id, name, unit_price, amount |
| `invoice_sequences` | year (unik), last_number |
| `payments` | id, invoice_id, amount, method, note, paid_at, confirmed_by, gateway_ref (unik, nullable) |
| `invoice_reminders` | id, invoice_id, channel, status, sent_by, sent_at |

`invoice_items` menyimpan **salinan** nama dan harga, supaya invois lama tidak berubah saat katalog berubah.

Index: `schools(status)`, `invoices(status, due_date)`, `invoices(school_id)`.

## 6. Alur per tombol

### 6.1 Semua halaman

| Aksi | Endpoint |
|---|---|
| Halaman dibuka | `GET /auth/me`, `GET /sidebar/counts` |
| Keluar Sesi | `POST /auth/logout` |

### 6.2 Mitra Sekolah

| Aksi | Endpoint | Setelah sukses |
|---|---|---|
| Halaman dibuka | `GET /schools/stats`, `GET /schools` | Isi kartu dan tabel |
| Klik tab / cari / pindah halaman | `GET /schools?...` | Perbarui tabel |
| Atur Fitur | `GET /schools/:id`, `GET /module` | Buka form modul |
| Simpan fitur | `PUT /schools/:id/modules` | Muat ulang tabel |
| Terbitkan Invois | `POST /invoices` | Muat ulang tabel dan sidebar |
| Tambah Mitra & Custom Fitur | tidak ada | Pindah halaman |

### 6.3 Tambah Mitra

| Aksi | Endpoint | Setelah sukses |
|---|---|---|
| Halaman dibuka | `GET /module` | Tampilkan modul |
| Centang modul / ganti siklus | `POST /invoices/preview` | Perbarui panel kanan |
| Simpan Mitra & Terbitkan Invois | `POST /schools` | Tampilkan nomor invois |
| Cetak / Unduh Invois | `GET /invoices/:id/pdf` | Aktif setelah disimpan |
| Kembali ke Ringkasan | tidak ada | Pindah halaman |

Saran FE: beri debounce pada preview, dan nonaktifkan tombol simpan selama request berjalan. Nomor invois di panel preview ditampilkan sebagai "dibuat saat disimpan".

### 6.4 Invois & Tagihan

| Aksi | Endpoint | Setelah sukses |
|---|---|---|
| Halaman dibuka | `GET /invoices/stats`, `GET /invoices` | Isi kartu dan tabel |
| Klik tab / cari | `GET /invoices?...` | Perbarui tabel |
| Buat Invois Baru | `GET /schools`, `GET /module`, `POST /invoices/preview`, `POST /invoices` | Muat ulang |
| Kirim Pengingat | `POST /invoices/:id/reminders` | Tampilkan notifikasi |
| Unduh PDF | `GET /invoices/:id/pdf` | Unduh file |
| Tandai Lunas (**belum ada di UI**) | `POST /invoices/:id/payments` | Muat ulang kartu, tabel, sidebar |

## 7. Referensi endpoint

### 7.1 Auth (jika belum tersedia)

#### `POST /auth/login`
```json
{ "email": "arif@example.com", "password": "********" }
```
Response `200` dan set cookie sesi:
```json
{ "data": { "id": "usr_01", "name": "Arif Rahman", "role": "system_admin" } }
```
Error: `401`. Batasi percobaan login.

#### `GET /auth/me`
Response sama dengan login.

#### `POST /auth/logout`
Response `204`, hapus cookie dan sesi.

### 7.2 Sidebar

#### `GET /sidebar/counts`
```json
{ "data": { "consultations": 5, "schools": 142, "unpaidInvoices": 3, "faqs": 5 } }
```
`consultations` dan `faqs` berasal dari modul di luar lingkup. Kirim `null` sampai modulnya ada.

### 7.3 Katalog

#### `GET /module`
Hanya modul aktif.
```json
{ "data": [
  { "id": "core", "name": "Data Induk & Dasbor Inti", "description": "Siswa, guru, kelas & tahun ajaran.", "price": 350000, "type": "monthly", "required": true },
  { "id": "dapodik", "name": "Migrasi Dapodik", "description": "Impor awal data siswa & guru.", "price": 500000, "type": "one_time", "required": false },
  { "id": "homeroom_account", "name": "Kelola Wali Kelas & Akun", "description": "Penugasan wali kelas serta pengelolaan akun guru, siswa & staf.", "price": 150000, "type": "monthly", "required": false }
] }
```

### 7.4 Sekolah

#### `GET /schools/stats`
```json
{ "data": { "total": 142, "unpaid": 19, "paid": 114, "cancelled": 9 } }
```

#### `GET /schools`

| Query | Keterangan |
|---|---|
| `status` | `unpaid`, `paid`, `cancelled`. Kosong berarti semua |
| `search` | Nama atau NPSN |
| `page`, `limit` | Pagination |

```json
{
  "data": [{
    "id": "sch_01", "name": "SMA Kartika Wijaya", "npsn": "20531120",
    "address": "Jl. Merdeka No. 1, Surabaya",
    "pic": { "name": "Budi", "email": "tu@kartika.sch.id", "whatsapp": "081200000000" },
    "studentCount": 640,
    "modules": ["core", "attendance", "dapodik"],
    "status": "unpaid"
  }],
  "meta": { "page": 1, "limit": 20, "total": 1 }
}
```

#### `GET /schools/:id`
```json
{ "data": {
  "id": "sch_01", "name": "SMA Kartika Wijaya", "npsn": "20531120",
  "level": "SMA", "address": "Jl. Merdeka No. 1, Surabaya", "status": "unpaid", "billingCycle": "yearly",
  "pic": { "name": "Budi", "email": "tu@kartika.sch.id", "whatsapp": "081200000000" },
  "modules": ["core", "attendance", "dapodik"]
} }
```
Error: `404`.

#### `POST /schools`

| Field | Aturan |
|---|---|
| `name` | Wajib, 3–150 karakter |
| `npsn` | Wajib, 8 digit, unik, dikirim sebagai string |
| `level` | `SD`, `SMP`, `SMA` (SMA mencakup SMK/MA) **(asumsi)** |
| `address` | Opsional. Alamat sekolah |
| `billingCycle` | `yearly` atau `monthly` |
| `pic.name` | Wajib |
| `pic.email` | Wajib, format email |
| `pic.whatsapp` | Wajib, angka |
| `moduleIds` | Minimal berisi `core`, ID valid, tanpa duplikat |

```json
{
  "name": "SMA Bina Bangsa", "npsn": "20108876", "level": "SMA",
  "billingCycle": "yearly",
  "pic": { "name": "Dra. Ratna Sari", "email": "tu@smabinabangsa.sch.id", "whatsapp": "081200000000" },
  "moduleIds": ["core", "schedule", "attendance", "grading", "dapodik"]
}
```
Response `201`:
```json
{ "data": { "schoolId": "sch_143", "invoiceId": "inv_143", "invoiceNumber": "INV/SIMS/2026/12/0143", "total": 10178700 } }
```
Langkah di server, semuanya **satu transaksi**:
1. Validasi input dan cek NPSN.
2. Hitung harga lewat `pricing.ts`.
3. Simpan `schools` dan `school_contacts`.
4. Simpan `subscriptions` dan `subscription_modules`.
5. Ambil nomor, simpan `invoices` dan `invoice_items`.

Error: `400`, `409 NPSN_EXISTS`. Unique constraint di database tetap wajib untuk mencegah simpan ganda.

#### `PUT /schools/:id/modules`
Mengganti seluruh daftar modul.
```json
{ "moduleIds": ["core", "attendance", "schedule"] }
```
```json
{ "data": { "schoolId": "sch_01", "modules": ["core", "attendance", "schedule"] } }
```
Modul aktif langsung, ditagih mulai periode berikutnya tanpa prorata **(asumsi)**.

### 7.5 Invois

#### `POST /invoices/preview`
Tidak menyimpan apa pun.
```json
{ "billingCycle": "yearly", "moduleIds": ["core", "schedule", "attendance", "grading", "dapodik"] }
```
```json
{ "data": {
  "items": [
    { "moduleId": "core", "name": "Data Induk Siswa & Guru (Inti)", "amount": 3570000 },
    { "moduleId": "schedule", "name": "Jadwal Pelajaran Terpusat", "amount": 1530000 },
    { "moduleId": "attendance", "name": "Absensi Digital & Rekap", "amount": 1530000 },
    { "moduleId": "grading", "name": "Penilaian, Leger & Rapor", "amount": 2040000 },
    { "moduleId": "dapodik", "name": "Pendampingan Migrasi Dapodik", "amount": 500000 }
  ],
  "subtotal": 9170000, "taxPercent": 11, "tax": 1008700, "total": 10178700,
  "dueDate": "2027-01-06"
} }
```

#### `GET /invoices/stats`
```json
{ "data": { "billedThisMonth": 148500000, "paidThisMonth": 126200000, "pendingCount": 3, "overdueCount": 0 } }
```
"Bulan ini" berdasarkan tanggal terbit, dan "lunas" dihitung dari invois terbitan bulan itu **(asumsi)**. Invois `cancelled` tidak dihitung.

#### `GET /invoices`

| Query | Keterangan |
|---|---|
| `status` | `unpaid`, `paid`, `cancelled`. Kosong berarti semua |
| `search` | Nomor invois atau nama sekolah |
| `page`, `limit` | Pagination |

```json
{
  "data": [{
    "id": "inv_143", "number": "INV/SIMS/2026/12/0143",
    "school": { "id": "sch_143", "name": "SMA Bina Bangsa" },
    "moduleCount": 5, "billingCycle": "yearly",
    "total": 10178700, "dueDate": "2027-01-06",
    "status": "unpaid", "isOverdue": false
  }],
  "meta": { "page": 1, "limit": 20, "total": 1 }
}
```

#### `POST /invoices`
Untuk sekolah yang sudah terdaftar.
```json
{ "schoolId": "sch_01", "billingCycle": "yearly", "moduleIds": ["core", "attendance"] }
```
Response `201`:
```json
{ "data": { "id": "inv_144", "number": "INV/SIMS/2026/12/0144", "total": 5661000, "status": "unpaid" } }
```
Tolak jika sekolah masih punya invois `unpaid` untuk periode yang sama, dengan `409` **(asumsi)**.

#### `GET /invoices/:id/pdf`
Response `200`, `Content-Type: application/pdf`, `Content-Disposition: attachment`. Error: `404`.

#### `POST /invoices/:id/reminders`
```json
{ "channels": ["email"] }
```
```json
{ "data": { "sentAt": "2026-12-24T10:00:00+07:00", "channels": ["email"] } }
```
- Untuk channel `email`, jika `RESEND_API_KEY` dikonfigurasi, email dikirim melalui Resend menggunakan template HTML profesional (`buildInvoiceReminderEmail`) beserta fallback plain text.
- Jeda 24 jam per invois dan channel. Error: `409 INVOICE_ALREADY_PAID`, `409 INVOICE_CANCELLED`, `429 REMINDER_COOLDOWN`, `502 REMINDER_DELIVERY_FAILED`. Catat juga pengiriman yang gagal di `invoice_reminders`.

#### `POST /invoices/:id/payments`
```json
{ "amount": 10178700, "paidAt": "2026-12-24", "method": "bank_transfer", "note": "Transfer sudah dicek" }
```
```json
{ "data": { "invoiceId": "inv_143", "status": "paid", "dbName": "sma_bina_bangsa" } }
```
Error: `400 VALIDATION_ERROR`, `404 NOT_FOUND`, `409 INVOICE_ALREADY_PAID`, `409 INVOICE_CANCELLED`, `422 AMOUNT_MISMATCH`. Pembayaran sebagian belum didukung **(asumsi)**.

## 8. Fungsi inti pembayaran & auto-provisioning database

Saat `POST /invoices/:id/payments` dijalankan:

1. Validasi status invois (`unpaid`) dan pastikan nominal sama dengan `total`.
2. Ubah status invois menjadi `paid` secara atomik (`findOneAndUpdate` dengan syarat `status: "unpaid"`) dan isi `paidAt` / `paidDate`.
3. Simpan catatan transaksi pada koleksi `payments`, termasuk `confirmedBy`.
4. Hitung perpanjangan `subscriptionEndsAt` (+12 bulan untuk `yearly`, +1 bulan untuk `monthly`).
5. **Auto-create database MongoDB sekolah** melalui `ensureSchoolDatabase`:
   - Nama database dinormalisasi dengan `formatSchoolDbName` (huruf kecil, `snake_case`, maks. 63 karakter, contoh: `"SMA Bina Bangsa"` → `"sma_bina_bangsa"`).
   - Bersifat idempoten: jika `dbName` sudah ada di dokumen sekolah, database tersebut digunakan kembali.
   - Melakukan upsert dokumen awal di koleksi `school_profile` (`_id: "profile"`) berisi `schoolId`, `name`, `npsn`, `level`, `billingCycle`, `modules`, `subscriptionEndsAt`, dan `pic`.
6. Perbarui dokumen sekolah pada koleksi `schools` (`status: "paid"`, `dbName`, `subscriptionEndsAt`, `updatedAt`).

## 9. Rencana payment gateway

- Tambah `POST /webhooks/payments` tanpa cookie sesi.
- Verifikasi signature dari penyedia gateway.
- Cegah proses ganda lewat `gateway_ref` yang unik.
- Panggil `markInvoicePaid()` yang sama.
- Konfirmasi manual tetap ada sebagai cadangan.

## 10. Urutan pengerjaan

1. Struktur project, database, auth.
2. Katalog, `pricing.ts` beserta unit test, preview.
3. `POST /schools`.
4. Daftar, statistik, detail, dan atur modul sekolah.
5. Daftar invois, buat invois, PDF, pembayaran.
6. Pengingat dan sidebar.

## 11. Pertanyaan terbuka

- [ ] Berapa lama masa uji coba, dan apakah invois memang terbit saat mitra didaftarkan?
- [ ] Dari mana `studentCount` berasal?
- [ ] Apakah field kota ditambahkan ke form?
- [ ] Pengingat lewat email, WhatsApp, atau keduanya?
- [ ] Apakah ada siklus selain tahunan?
- [ ] Perubahan modul di tengah periode perlu prorata?
- [ ] Siapa yang menambahkan tombol "Tandai Lunas" di UI?