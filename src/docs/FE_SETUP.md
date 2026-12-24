# Setup Frontend - API SIMS

Dokumentasi ini untuk integrasi frontend dengan API SIMS.

## 1. Base URL

Lokal:

```text
http://localhost:3000
```

Production: gunakan URL deployment backend yang aktif.

Contoh environment frontend:

```env
VITE_API_URL=http://localhost:3000
```

Untuk Next.js dapat menggunakan `NEXT_PUBLIC_API_URL`.

## 2. Autentikasi

API menggunakan JWT Bearer Token yang disimpan pada `sessionStorage` di sisi frontend.

Setelah login, backend mengembalikan token:

```json
{
  "success": true,
  "message": "Login berhasil",
  "user": {
    "_id": "...",
    "username": "...",
    "fullName": "...",
    "role": "..."
  },
  "token": "jwt-token"
}
```

Token harus dikirim pada endpoint yang protected:

```http
Authorization: Bearer <token>
```

Contoh header pada JavaScript:

```js
headers: {
  "Content-Type": "application/json",
  Authorization: `Bearer ${token}`,
}
```

## 3. Endpoint

| Method | Endpoint | Autentikasi |
| --- | --- | --- |
| POST | `/api/vendor_auth/login` | Tidak |
| POST | `/api/vendor_auth/logout` | Tidak |
| GET | `/api/vendor_auth/me` | Bearer token |
| POST | `/api/vendor_auth/change_password` | Bearer token |
| POST | `/api/message` | Tidak |
| GET | `/api/message` | Bearer token |
| POST | `/api/vendor_admin` | Bearer token |
| GET | `/api/vendor_admin` | Bearer token |
| GET | `/api/vendor_admin/:_id` | Bearer token |
| PATCH | `/api/vendor_admin/:_id` | Bearer token |
| DELETE | `/api/vendor_admin/:_id` | Bearer token |

## 4. Login

Login mendukung `username` **atau** `email` beserta `password`.

Request:

```js
const response = await fetch(`${import.meta.env.VITE_API_URL}/api/vendor_auth/login`, {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    username: "username", // atau kirim email: "admin@example.com"
    password: "password",
  }),
});

const data = await response.json();
```

Jika berhasil, simpan token di `sessionStorage`:

```js
if (response.ok && data.success) {
  sessionStorage.setItem("token", data.token);
}
```

Catatan: `sessionStorage` terisolasi per tab dan otomatis terhapus saat tab/browser ditutup. Tetap perhatikan proteksi XSS di frontend.

## 5. Helper Request

Gunakan helper agar header Bearer tidak perlu ditulis berulang:

```js
const API_URL = import.meta.env.VITE_API_URL;

async function apiRequest(path, options = {}) {
  const token = sessionStorage.getItem("token");

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });

  const data = await response.json();

  if (response.status === 401) {
    sessionStorage.removeItem("token");
  }

  if (!response.ok) {
    const error = new Error(data.message || data.message_tittle || "Request gagal");
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}
```

Contoh penggunaan:

```js
// Cek profil user
const profile = await apiRequest("/api/vendor_auth/me");

// Ambil pesan
const messages = await apiRequest("/api/message");

// Ambil semua vendor admin
const admins = await apiRequest("/api/vendor_admin");
```

## 6. Cek Session Saat Aplikasi Dibuka

Setelah FE reload pada tab yang sama, panggil `/me` untuk memvalidasi token:

```js
async function loadCurrentUser() {
  const token = sessionStorage.getItem("token");
  if (!token) return null;

  try {
    const data = await apiRequest("/api/vendor_auth/me");
    return data.user;
  } catch {
    sessionStorage.removeItem("token");
    return null;
  }
}
```

Saat ini endpoint `/me` mengembalikan:

```json
{
  "success": true,
  "user": {
    "_id": "...",
    "username": "...",
    "fullName": "...",
    "role": "..."
  }
}
```

## 7. Ganti Password (`/api/vendor_auth/change_password`)

Endpoint ini protected (`Authorization: Bearer <token>`).

Ketentuan `newPassword`:
- Minimal 8 karakter, maksimal 72 karakter.
- Wajib mengandung huruf kecil, huruf besar, dan angka.
- Tidak boleh sama dengan `oldPassword`.

Request:

```js
const data = await apiRequest("/api/vendor_auth/change_password", {
  method: "POST",
  body: JSON.stringify({
    oldPassword: "Password123",
    newPassword: "NewPassword123",
  }),
});

if (data.success) {
  sessionStorage.removeItem("token");
  // arahkan user ke halaman login
}
```

Response sukses (`200`):

```json
{
  "success": true,
  "message": "Password berhasil diubah, silakan login ulang."
}
```

Penanganan error pada frontend:
- `400` (`"Password lama salah."` atau `"Validasi gagal"` dengan `errors: [{ field, message }]`): tampilkan pesan di form, **jangan** logout user.
- `401`: token tidak ditemukan/tidak valid, `apiRequest` otomatis menghapus token dari `sessionStorage`.

## 8. Manajemen Vendor Admin (`/api/vendor_admin`)

Seluruh endpoint `/api/vendor_admin` sekarang dilindungi `authMiddleware` (`Authorization: Bearer <token>`).

- `POST /api/vendor_admin`: tambah admin (`username`, `fullName`, `email`, `phoneNumber`, `role`, `password`).
- `GET /api/vendor_admin`: ambil daftar seluruh admin.
- `GET /api/vendor_admin/:_id`: ambil detail admin (tanpa `passwordHash`).
- `PATCH /api/vendor_admin/:_id`: update data admin (seluruh field body wajib dikirim sesuai schema).
- `DELETE /api/vendor_admin/:_id`: hapus admin.

Nilai `role` yang didukung: `super_admin`, `staff`, `admin`, `super_service`.

Format error validasi (`400`) dari middleware `validate`:

```json
{
  "success": false,
  "message_tittle": "Validasi Gagal",
  "errors": [
    {
      "field": "username",
      "message": "Username wajib diisi."
    }
  ]
}
```

## 9. Kirim & Ambil Pesan Konsultasi (`/api/message`)

`POST /api/message` bersifat public:

```js
const res = await fetch(`${API_URL}/api/message`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    fullName: "Nama Lengkap",
    contact: "email@example.com",
    schoolName: "Nama Sekolah",
    educationLevel: "SMA",
    notes: "Pesan konsultasi minimal 10 karakter.",
  }),
});

const result = await res.json();
```

Nilai `educationLevel` yang didukung: `SD`, `SMP`, `SMA`.

Response sukses (`201`):

```json
{
  "success": true,
  "message_tittle": "Permintaan berhasil dikirim!",
  "message": "Terima kasih. Tim kami akan segera menghubungi Anda.",
  "data": { ... }
}
```

`GET /api/message` bersifat protected dan membutuhkan header `Authorization: Bearer <token>`.

## 10. Logout

JWT pada backend bersifat stateless. Backend tidak mencabut JWT lama; FE harus menghapus token dari `sessionStorage`:

```js
try {
  await apiRequest("/api/vendor_auth/logout", { method: "POST" });
} finally {
  sessionStorage.removeItem("token");
}
```

Kemudian arahkan user ke halaman login.

## 11. Axios (Opsional)

Jika FE menggunakan Axios:

```js
import axios from "axios";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
});

api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      sessionStorage.removeItem("token");
    }
    return Promise.reject(error);
  },
);
```

Contoh:

```js
const { data } = await api.post("/api/vendor_auth/login", {
  username,
  password,
});

sessionStorage.setItem("token", data.token);

const profile = await api.get("/api/vendor_auth/me");
```

## 12. Masalah Umum

### `401 Token tidak ditemukan`

- Pastikan header `Authorization` dikirim.
- Format harus tepat: `Bearer <token>`.
- Pastikan token tidak memiliki spasi atau prefix yang salah.

### `401 Token tidak valid atau kadaluarsa`

- Login ulang dan simpan token baru ke `sessionStorage`.
- Token JWT memiliki masa berlaku.

### CORS error

- Pastikan origin FE diizinkan backend.
- Untuk development, localhost umumnya diizinkan.
- Jika domain FE baru, tambahkan domain FE ke konfigurasi `allowedOrigins` backend.

### `404` atau endpoint tidak ditemukan

- Pastikan base URL backend benar.
- Jangan menambahkan `/api` dua kali.
- Swagger tersedia di `/api-docs`.
