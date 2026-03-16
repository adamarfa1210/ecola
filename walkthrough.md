# Ecola MVP - Walkthrough

## Ringkasan
MVP platform distribusi minyak bekas UMKM telah selesai dibangun dengan fitur **Register**, **Login**, dan **Dashboard kosong**. Arsitektur menggunakan monorepo dengan `server/` (Node.js + Express) dan `client/` (React + Vite).

## Struktur Proyek

```
ecola/
├── docker-compose.yml          # Orchestrator: server, client, MySQL, phpMyAdmin
├── server/                     # Backend API
│   ├── Dockerfile
│   ├── .env
│   ├── package.json
│   └── src/
│       ├── index.js            # Express entry point
│       ├── config/
│       │   ├── db.js           # MySQL connection pool
│       │   └── init-db.js      # Verifikasi koneksi ke tabel User
│       ├── controllers/
│       │   └── authController.js  # Register, Login, GetMe handlers
│       ├── middleware/
│       │   └── auth.js         # JWT verification middleware
│       └── routes/
│           └── api.js          # Route definitions
└── client/                     # Frontend React
    ├── Dockerfile
    ├── .env                    # VITE_GOOGLE_MAPS_API_KEY
    ├── index.html
    ├── vite.config.js          # Proxy /api → localhost:3000
    ├── package.json
    └── src/
        ├── main.jsx            # React entry
        ├── App.jsx             # Router (login, register, dashboard)
        ├── index.css           # Dark theme design system
        ├── context/
        │   └── AuthContext.jsx # Token + user state management
        ├── components/
        │   ├── MapPicker.jsx   # Google Maps draggable marker
        │   └── ProtectedRoute.jsx
        └── pages/
            ├── RegisterPage.jsx
            ├── LoginPage.jsx
            └── DashboardPage.jsx
```

## API Endpoints

| Method | Endpoint | Auth | Deskripsi |
|--------|----------|------|-----------|
| POST | `/api/auth/register` | ❌ | Registrasi user baru (role otomatis `USER`) |
| POST | `/api/auth/login` | ❌ | Login, wajib menyertakan `email`, `password`, dan `role`. Return JWT token jika role sesuai. |
| GET | `/api/user/me` | ✅ Bearer | Ambil data user yang sedang login |
| DELETE | `/api/user/:userId` | ✅ Bearer | Menghapus user dan secara otomatis menggeser `id` dari user-user di bawahnya agar tidak ada *gap*. |

## Fitur Register
- Validasi: Nama, KTP (numeric only), Telepon, Email (format), Alamat
- **Password**: Input 2x (konfirmasi), minimum 8 karakter, disimpan sebagai **bcrypt hash**
- **Google Maps**: Picker interaktif dengan draggable marker → menyimpan `koordinat` sebagai `"lat,lng"` di database
- Fallback jika API Key belum di-set (menampilkan placeholder)

## Database Schema (Tabel `User` yang sudah ada)

```sql
CREATE TABLE `User` (
    id          INT NOT NULL PRIMARY KEY,
    nama        VARCHAR(100) NOT NULL,
    no_ktp      VARCHAR(20) UNIQUE NOT NULL,
    alamat      TEXT,
    no_telepon  VARCHAR(15),
    koordinat   VARCHAR(100),              -- format: "lat,lng"
    user_id     VARCHAR(50) UNIQUE NOT NULL, -- ID berbasis role (lihat tabel di bawah)
    username    VARCHAR(50) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    email       VARCHAR(100) UNIQUE NOT NULL,
    no_rekening VARCHAR(30),
    peran       ENUM('USER','PENGUMPUL','ADMIN','SUPER_ADMIN','OWNER') DEFAULT 'USER'
);
```

### Format `user_id` per Role

| Role | Prefix | Contoh |
|------|--------|--------|
| `USER` | `UMKM` | `UMKM0001` |
| `PENGUMPUL` | `PGPL` | `PGPL0001` |
| `ADMIN` | `ADMIN` | `ADMIN001` |
| `SUPER_ADMIN` | `SADMIN` | `SADMIN001` |
| `OWNER` | `OWNER` | `OWNER001` |

> **Strategi Gapless ID:** Kolom `id` pada tabel `User` **tidak lagi** menggunakan `AUTO_INCREMENT`. Sebagai gantinya:
> 1. Saat **Insert** (`BEFORE INSERT` trigger): `id` dihitung manual dari `MAX(id) + 1` agar selalu berurutan.
> 2. Saat **Delete** (melalui Stored Procedure `delete_user_and_resequence` di `/api/user/:userId`): Semua user dengan `id` lebih besar dari yang dihapus akan tergeser mundur 1 langkah (`id = id - 1`), sehingga tidak akan pernah ada celah angka atau ID yang bolong. `user_id` di-generate dari `id` tersebut.

## Cara Menjalankan

### Dengan Docker (Rekomendasi)
```bash
docker compose up --build
```
- Frontend: http://localhost:5173
- Admin Client: http://localhost:5174
- Backend API: http://localhost:3000
- phpMyAdmin: http://localhost:8081

### Tanpa Docker (Local Development)
```bash
# Terminal 1 - Backend
cd server && npm run dev

# Terminal 2 - Frontend
cd client && npm run dev
```

> [!IMPORTANT]
> Google Maps API Key harus di-set di [client/.env](file:///home/adam/Documents/ecola/client/.env) (`VITE_GOOGLE_MAPS_API_KEY=xxx`) agar peta berfungsi. Tanpa key, komponen MapPicker menampilkan fallback placeholder.

## Future Roadmap
- **KYC**: OCR/API Dukcapil untuk verifikasi KTP
- ~~**Google OAuth**: SSO login/register via Google Identity~~ (Completed)
- ~~**Role management**: Registrasi khusus Pengumpul/Admin/Super Admin~~ (Completed for Pengumpul)
- **Dashboard content**: Chart, transaksi, statistik minyak

---

## Update: Integrasi Google OAuth 2.0

Integrasi Google OAuth 2.0 telah selesai diimplementasikan pada backend dan frontend. Fitur ini memungkinkan user untuk login menggunakan akun Google, dengan alur pendaftaran otomatis (profile completion) bagi user baru.

### Perubahan yang Dilakukan
- **Backend (Express)**: Menambahkan `google-auth-library` dan `POST /api/auth/google`.
- **Frontend (React)**: Menambahkan `@react-oauth/google` dan tombol login di `LoginPage.jsx`.
- **Profile Completion**: Update `RegisterPage.jsx` untuk mendeteksi data dari Google (Nama & Email) dan melakukan pre-fill form otomatis.

---

## Update: Pendaftaran Internal (Admin Panel)

Fitur pendaftaran khusus untuk entitas internal (`PENGUMPUL`, `ADMIN`, `SUPER_ADMIN`) telah diimplementasikan dalam bentuk aplikasi mandiri (Admin Panel) agar aman dan terisolasi dari aplikasi utama user.

### Struktur dan Arsitektur
- **Service `admin-client`**: Aplikasi React Vite baru yang dirancang khusus untuk pendaftaran internal oleh administrator, berjalan di port **5174**. Telah dilengkapi dengan dropdown pilihan *Role (Peran)*.
- **Backend Endpoint `POST /api/auth/register-pengumpul`**: Menerima data pendaftaran untuk peran pengumpul, admin, dan super admin tanpa membutuhkan peta `koordinat` (diset `NULL`). Mengizinkan parameter `role` untuk menentukan peran default. Masing-masing pengguna akan mendapatkan `user_id` yang sesuai dari database trigger (misal: `PGPL0XXX`, `ADMINXXX`, `SADMINXXX`).

### Verifikasi UI
Pengujian End-to-End telah dilakukan untuk memastikan fungsionalitas antarmuka aplikasi. Melalui form pendaftaran baru di Admin Panel, akun "Admin" dapat didaftarkan dengan sempurna. Akun tersebut kemudian berhasil digunakan untuk masuk (Login) di halaman utama, mengakses halaman Dashboard khusus Admin, serta melakukan keluar (Logout).

![Admin Auth UI Flow](/home/adam/.gemini/antigravity/brain/fbc5ceb1-44cf-45a9-8522-9a6436505e33/admin_auth_flow_test_1773024525887.webp)

---

## Update: Fitur Screening Pengguna (Super Admin)

Super Admin kini memiliki kemampuan untuk melakukan *screening* terhadap akun internal aplikasi (Pengumpul dan Admin).

### Fungsionalitas
- **Akses Eksklusif**: Terdapat dua tombol baru di halaman `DashboardPage` khusus bagi user dengan *role* `SUPER_ADMIN`:
    - "🔍 Screening Pengumpul & Admin": Mengarahkan ke halaman screening.
    - "➕ Registrasi Internal (Tab Baru)": Membuka tab baru yang mengarah ke Admin Panel (`http://localhost:5174`) untuk mendaftarkan akun internal.
- **Halaman Screening (`/screening`)**: Menampilkan daftar tabel berisi entitas internal (User ID, Nama, Email, Peran). Terdapat indikator warna untuk membedakan antara Admin dan Pengumpul.
- **Pencarian Reaktif**: Terdapat form pencarian (*Search*) yang berfungsi melakukan query ke *database* berdasarkan `nama` atau `user_id`.
- **Penghapusan Akun**: Terdapat tombol "Hapus Akun" di masing-masing baris. Aksi ini diamankan ganda; disisi *frontend* akan memunculkan konfirmasi pencegahan hapus tidak terduga, dan dari sisi *backend* *endpoint* `DELETE /api/user/:userId` diubah untuk menolak *request* dari siapapun selain Super Admin.

![Super Admin Screening Test](/home/adam/.gemini/antigravity/brain/fbc5ceb1-44cf-45a9-8522-9a6436505e33/superadmin_screening_test_1773052609226.webp)

---

## Update: Perbaikan Auto Increment ID Berdasarkan Role

Sistem `user_id` sebelumnya mencampuradukkan urutan ID semua tipe akun (semua bergantung pada satu kolom `id` global). Kini mekanisme *Auto Increment* telah disempurnakan agar setiap entitas/role memiliki hitungannya masing-masing yang dimulai dari 1.

### Perubahan yang Dilakukan
- **Mengganti Trigger MySQL (`before_insert_user`)**: Trigger lama telah dihapus dan diganti dengan trigger baru yang menghitung jumlah urutan tertinggi khusus pada kelompok role yang sedang mendaftar.
- **Migrasi Data (Penyelarasan ID Lama)**: Sebuah script SQL dijalankan pada tabel `User` untuk mereset dan mengurutkan kembali `user_id` dari mereka yang sebelumnya terdaftar dengan urutan yang acak.

---

## Update: Manajemen Harga Minyak

Fitur untuk memantau nilai fluktuasi dan memperbarui Harga Minyak telah selesai diimplementasikan ke dalam Dashboard. 

### Fitur yang Ditambahkan
1. **Frontend Widget**: Panel visual interaktif pada halaman User Dashboard (`/dashboard`) yang menampilkan Harga Saat Ini dan visualisasi *line chart* (menggunakan library `recharts`) untuk tren historis "Riwayat Fluktuasi Harga".
2. **Role-Based Access Control**:
   - **Tampilan Harga & Grafik**: Tersedia dan secara otomatis merender data untuk *semua* kalangan pengguna (User UMKM, Pengumpul, Admin, dll).
   - **Formulir Update Harga Baru**: Tersembunyi dari pandangan publik dan dibatasi hak aksesnya *hanya* untuk akun berstatus `ADMIN`.
3. **Backend API**:
   - `GET /api/harga/latest`: Mengambil harga teratas.
   - `GET /api/harga/history`: Melampirkan daftar kronologis data harga.
   - `POST /api/harga`: Mengamankan akses pasokan harga baru supaya tidak terjadi *abuse* dari client.
4. **Modifikasi Database**: Skema tabel `Harga Terbaru` telah direvisi dengan menghapus konstrain `UNIQUE` agar harga bisa berulang dalam riwayat yang mencatat tanggal berbeda.

### Tantangan & Solusi
Dalam tahap implementasi ini, ditemukan beberapa masalah infrastruktur:
1. **Error Vite Resolving Recharts**: Kode React gagal di-*compile* oleh Vite yang menyebabkan layar *blank error* merah berbunyi "*Failed to resolve entry for package 'recharts'*". Hal ini terjadi karena container Docker utama tidak tersinkronisasi sempurna dengan modul yang di-install via terminal lokal akibat isu *permission root* pada koneksi sinkronisasi volume *cache*.
   - **Solusi Langsung**: Terminal interaktif (`docker exec`) digunakan untuk masuk ke masing-masing *container* `ecola_client` dan `ecola_admin_client`, mengeksekusi instalasi NPM langsung di dalam OS *container* tersebut, lalu mereset folder cache `.vite` secara mekanis sebelum me-*restart container*.
2. **Kegagalan Testing Login / Hash Mismatch**: *Browser Subagent* berulang kali gagal masuk (login) saat mencoba menguji validasi UI pada tahap akhir; aplikasi melaporkan "Email atau password salah" secara misterius ke server OAuth meskipun akun yang dipakai dikonfirmasi ada. 
   - **Solusi Investigasi**: Ditemukan adanya ketidakcocokan hasil *hashing* algoritmik `bcrypt` antara password input terminal dengan hash *dummy* lama. Sebuah *script* backend intervensi khusus diciptakan secara *on-the-fly* untuk mereset paksa ulang *password hash* admin menggunakan `bcrypt.hash()` terbaru agar kembali linear dan bersih.
3. **Internal Server Error (500) saat Login via Vite**: Login kembali gagal karena klien Node.js (Vite frontend) tidak bisa menemukan server backend. Hal ini menyebabkan error 500 ketika proxy Vite mencoba meneruskan *request* dari `/api/auth/login`.
   - **Solusi Investigasi**: Konfigurasi `proxy` di `vite.config.js` masih mengarah statis ke `http://localhost:5000`, padahal container server backend di *Docker Compose* beroperasi di port `3000`. Konfigurasi Vite kini diperbaiki agar secara dinamis mengambil varibel env `API_URL` (atau fallback ke `localhost:3000`), dan disuntikkan `API_URL=http://server:3000` via konfigurasi `docker-compose.yml`.

### Informasi Akses Akun Testing
Untuk memverifikasi fungsionalitas Manajemen Harga Minyak (serta sistem pemisahan antara form update dan grafiknya), Anda bisa langsung menggunakan daftar akun *testing* berikut.

> **Portal Login**: Pastikan Anda membuka form masuk aplikasi utama pengguna di tautan **http://localhost:5173/login**.

*(Password untuk seluruh akun di bawah ini adalah secara akurat disetel ke: `TestPassword123!`)*

- **Role ADMIN** (Dapat melihat grafik DAN Form Update):
  - Email: `admin@test.com`
  - Password: `TestPassword123!`
  - Peran Pilihan: `ADMIN`
- **Role SUPER ADMIN** (Dapat melihat grafik saja, form tersembunyi):
  - Email: `admin_b@test.com`
  - Password: `TestPassword123!`
  - Peran Pilihan: `SUPER ADMIN`
- **Role PENGUMPUL** (Akses khusus pengepul):
  - Email: `pengumpul@test.com`
  - Password: `TestPassword123!`
  - Peran Pilihan: `PENGUMPUL`
- **Role USER** (Akses UMKM biasa):
  - Email: `user@test.com`
  - Password: `TestPassword123!`
  - Peran Pilihan: `USER`

### Bukti Pengujian Visual Terakhir
*(Bila gambar tidak termuat, file terletak di folder cache asisten kecerdasan buatan)*
![Role-Based Visibility Recording](/home/adam/.gemini/antigravity/brain/b09735dd-2317-4cf5-a7cf-0f1eeb03ff9f/role_based_price_visibility_test_1773075304741.webp)

![Super Admin View](/home/adam/.gemini/antigravity/brain/b09735dd-2317-4cf5-a7cf-0f1eeb03ff9f/super_admin_dashboard_1773075821347.png)

![Admin View](/home/adam/.gemini/antigravity/brain/b09735dd-2317-4cf5-a7cf-0f1eeb03ff9f/admin_dashboard_with_form_1773075884932.png)

---

## Update: Troubleshooting Port 5173 & Error Login (Proxy)

Telah dilakukan *troubleshooting* pada dua kendala utama yang menghalangi pengguna untuk masuk ke dalam aplikasi:

### Masalah dan Solusi
1. **Frontend Vite Blank / Halaman Tidak Bisa Diakses (Port 5173)**:
   - **Masalah**: Layar merah menampilkan error `Failed to resolve import "recharts"`. Hal ini terjadi karena library `recharts` (grafik) yang baru ditambahkan belum ter-install secara penuh di dalam *container* Docker.
   - **Solusi**: Melakukan *rebuild* container menggunakan perintah `docker compose up --build -d` agar *dependencies* di `package.json` tersinkronisasi dan di-install ulang ke dalam volume Node.js yang terdapat di dalam container.
2. **Internal Server Error (500) saat Login via Vite**:
   - **Masalah**: Setelah web dapat diakses, proses login gagal dengan error 500. Log di *server/network* menunjukkan indikasi bahwa proxy server Vite mencoba meneruskan *request* `v1/api/auth/login` ke alamat `http://localhost:5000`, padahal backend server aplikasi berjalan di port `3000`.
   - **Solusi**: Konfigurasi `vite.config.js` di folder `client` dan `admin-client` dirombak agar *target proxy* secara dinamis mengambil *env variable* `API_URL` (atau menggunakan fallback ke `localhost:3000`). Selanjutnya, parameter *environment* `API_URL=http://server:3000` disuntikkan secara eksplisit via `docker-compose.yml` untuk mengatasi resolusi DNS localhost antar ruang lingkup container Docker.

### Verifikasi Dashboard
Pengujian berhasil dilakukan menggunakan otomasi *Browser Subagent*, yang membuktikan bahwa akun `admin@test.com` dengan *role* ADMIN sekarang dapat melakukan *login* dengan lancar dan langsung mengakses tampilan Dashboard yang menunjukkan grafik Harga Minyak.

![Verifikasi Login Sukses](/home/adam/.gemini/antigravity/brain/a66bf018-d0f6-4521-8e9b-5dd060353427/verify_login_after_proxy_fix_1773103476121.webp)

---

## Update: Fix "Gagal memuat data" pada Admin Panel & Dashboard

Telah dilakukan perbaikan (bug fix) pada masalah kegagalan memuat data (muncul *banner* error merah) di halaman Manajemen Lokasi, Penugasan Pengumpul, dan Dashboard Pengguna.

### Penyebab & Solusi
1. **Penyebab (Error 401 Unauthorized)**: Kueri ke API backend dari *frontend* secara konsisten ditolak. Hal ini terjadi karena komponen mencoba memuat *JWT Token* dari `localStorage` menggunakan kunci bawaan `token` (yakni `localStorage.getItem('token')`). Kenyataannya, integrasi modul `AuthContext.jsx` menyimpan token tersebut di bawah kunci spesifik `ecola_token`. Perbedaan ini mengakibatkan header transmisi otorisasi kosong, sehingga ditolak server.
2. **Solusi (Sinkronisasi Internal Storage)**: Sinkronisasi dan standarisasi telah dilakukan dengan mengubah *hardcoded key* pemanggilan token menjadi `ecola_token` di dalam berbagai rutin Axios request (khususnya *Interceptor* dan *Dashboard* API fetchers) pada semua layer antarmuka (baik sub-app `client/` maupun `admin-client/`).

**Dampak Perbaikan:**

---

## Fitur On Going: Pencarian Pengumpul Terdekat (Planning)

**Target Eksekusi**: 21 Maret (Setelah billing token reset)

### Deskripsi Fitur
Menyediakan antarmuka peta interaktif bagi user UMKM untuk menemukan pengumpul minyak yang sedang aktif bertugas di sekitar lokasi mereka. Fitur ini mencakup visualisasi rute dan informasi shift secara real-time.

### Alur Teknis & Arsitektur

#### 1. Backend: API Penyedia Data
*   **Endpoint Baru**: `GET /api/user/active-collectors`
*   **Logika Query**:
    *   Memeriksa tabel `Absensi_Pengumpul` untuk tanggal hari ini (`CURDATE()`).
    *   Filter hanya yang berstatus `Hadir` atau `Telat` (Indikator pengumpul sudah di lokasi).
    *   *Join* dengan tabel `Jadwal_Shift` untuk mengambil `id_lokasi`.
    *   *Join* dengan tabel `Lokasi_Pengumpul` untuk mendapatkan koordinat (`lat,lng`) dan nama lokasi.
*   **Output JSON**: Daftar objek berisi `nama_pengumpul`, `koordinat_lokasi`, `shift_number`, dan `status_absen`.

#### 2. Frontend: Peta Interaktif (Google Maps API)
*   **Komponen `CollectorMap.jsx`**:
    *   **User Marker**: Menampilkan posisi UMKM (diambil dari data koordinat profil saat login).
    *   **Collector Markers**: Menampilkan posisi pengumpul aktif yang didapat dari API backend.
    *   **Directions Service**: Saat marker ditekan, sistem otomatis membuat jalur garis (*polyline*) dari posisi User ke posisi Pengumpul terpilih.
    *   **Info Window**: *Tooltip* di atas marker yang menunjukkan Detail Shift (Contoh: "Shift 1: 08:00 - 13:00").
*   **Komponen `CollectorList.jsx` (Minimize Version)**:
    *   Diletakkan di bagian bawah peta.
    *   Daftar horizontal/vertical kartu kecil berisi informasi ringkas pengumpul aktif lainnya.
    *   Interaksi: Klik pada kartu akan menggeser fokus peta (*panTo*) ke lokasi tersebut dan memperbarui rute.

### Kebutuhan API Google Maps
*   **Maps JavaScript API**: Untuk *rendering* peta dan marker.
*   **Directions API**: Untuk menghitung dan menggambar rute jalan (bukan sekadar garis lurus).
*   **API Key**: Harus sudah dipasang di `client/.env` dengan kuota token yang tersedia.

### Strategi "Active Status"
Pengumpul hanya akan muncul di peta jika:
1.  Sudah melakukan penugasan (*Assigned*).
2.  **Sudah menekan tombol Absen** di aplikasi mereka (status kehadiran masuk ke sistem). Hal ini menjamin bahwa pengumpul benar-benar sudah siap di lokasi jemputan.
