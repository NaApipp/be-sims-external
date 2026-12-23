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

API menggunakan JWT Bearer Token.

Setelah login, backend mengembalikan token:

```json
{
  "success": true,
  "token": "jwt-token",
  "user": {}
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
| POST | `/api/message` | Tidak |
| GET | `/api/message` | Bearer token |
| POST | `/api/vendor_admin` | Bearer token |
| GET | `/api/vendor_admin` | Bearer token |
| GET | `/api/vendor_admin/:_id` | Bearer token |
| PATCH | `/api/vendor_admin/:_id` | Bearer token |
| DELETE | `/api/vendor_admin/:_id` | Bearer token |

## 4. Login

Request:

```js
const response = await fetch(`${import.meta.env.VITE_API_URL}/api/vendor_auth/login`, {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    username: "username",
    password: "password",
  }),
});

const data = await response.json();
```

Jika berhasil, simpan token:

```js
if (response.ok && data.success) {
  localStorage.setItem("token", data.token);
}
```

Untuk session yang lebih aman terhadap reload, FE dapat menyimpan token di `localStorage`, `sessionStorage`, atau state management. Perhatikan risiko XSS jika menggunakan storage browser.

## 5. Helper Request

Gunakan helper agar header Bearer tidak perlu ditulis berulang:

```js
const API_URL = import.meta.env.VITE_API_URL;

async function apiRequest(path, options = {}) {
  const token = localStorage.getItem("token");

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
    localStorage.removeItem("token");
  }

  if (!response.ok) {
    throw new Error(data.message || "Request gagal");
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

Setelah FE reload, panggil `/me` untuk memvalidasi token:

```js
async function loadCurrentUser() {
  const token = localStorage.getItem("token");
  if (!token) return null;

  try {
    const data = await apiRequest("/api/vendor_auth/me");
    return data.user;
  } catch {
    localStorage.removeItem("token");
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

## 7. Kirim Pesan Konsultasi

Endpoint ini public:

```js
await fetch(`${API_URL}/api/message`, {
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
```

Nilai `educationLevel` yang didukung: `SD`, `SMP`, `SMA`.

## 8. Logout

JWT pada backend bersifat stateless. Backend tidak mencabut JWT lama; FE harus menghapus token:

```js
try {
  await apiRequest("/api/vendor_auth/logout", { method: "POST" });
} finally {
  localStorage.removeItem("token");
}
```

Kemudian arahkan user ke halaman login.

## 9. Axios (Opsional)

Jika FE menggunakan Axios:

```js
import axios from "axios";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("token");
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

localStorage.setItem("token", data.token);

const profile = await api.get("/api/vendor_auth/me");
```

## 10. Masalah Umum

### `401 Token tidak ditemukan`

- Pastikan header `Authorization` dikirim.
- Format harus tepat: `Bearer <token>`.
- Pastikan token tidak memiliki spasi atau prefix yang salah.

### `401 Token tidak valid atau kadaluarsa`

- Login ulang dan simpan token baru.
- Token JWT memiliki masa berlaku.

### CORS error

- Pastikan origin FE diizinkan backend.
- Untuk development, localhost umumnya diizinkan.
- Jika domain FE baru, tambahkan domain FE ke konfigurasi `allowedOrigins` backend.

### `404` atau endpoint tidak ditemukan

- Pastikan base URL backend benar.
- Jangan menambahkan `/api` dua kali.
- Swagger tersedia di `/api-docs`.