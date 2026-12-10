<div align="center">

<img src="docs/screenshots/01-beranda.webp" alt="Beranda UNPERBA Event" width="100%" />

# UNPERBA Event

**Portal kegiatan kampus: pendaftaran, presensi, dan e-sertifikat dalam satu sistem.**

[![Next.js](https://img.shields.io/badge/Next.js-15.1-000000?logo=nextdotjs&logoColor=white)](https://nextjs.org)
[![React](https://img.shields.io/badge/React-19-087ea4?logo=react&logoColor=white)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![MariaDB](https://img.shields.io/badge/MariaDB-10.11-003545?logo=mariadb&logoColor=white)](https://mariadb.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-06b6d4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com)

</div>

---

Pendaftaran seminar dan workshop kampus biasanya tersebar di spreadsheet, grup
chat, dan pesan pribadi. Kuota tiket tidak real-time, bukti transfer diverifikasi
manual satu per satu, kehadiran dicatat di kertas, dan sertifikat dikirim tanpa
arsip yang jelas.

**UNPERBA Event** menyatukan seluruh alur itu: peserta mendaftar dan memilih
tiket, panitia memverifikasi pembayaran dan presensi, admin pusat mengawasi
seluruh event, dan sertifikat dibagikan lewat tautan Google Drive yang tercatat
per tiket.

> Proyek ini berjalan **lokal** dengan MariaDB (XAMPP) dan menggunakan **data
> demo**. Seluruh screenshot di bawah diambil dari aplikasi yang benar-benar
> berjalan, bukan mockup.

## Daftar isi

- [Fitur](#fitur)
- [Tangkapan layar](#tangkapan-layar)
- [Arsitektur](#arsitektur)
- [Desain basis data](#desain-basis-data)
- [Menjalankan proyek](#menjalankan-proyek)
- [Akun demo](#akun-demo)
- [Skenario pengujian](#skenario-pengujian)
- [Struktur proyek](#struktur-proyek)
- [Batasan](#batasan)

## Fitur

**Peserta**

- Eksplorasi event dengan filter kategori, harga, dan mode luring/daring
- Detail event: kuota tiket real-time, benefit, dan metode pembayaran
- Pendaftaran dengan validasi khusus mahasiswa UNPERBA
- Pembayaran manual (transfer bank / QRIS) lalu unggah bukti
- Tiket dengan kode unik dan status yang bisa dilacak
- Presensi daring, pengajuan sanggahan kehadiran, dan klaim e-sertifikat
- Evaluasi event setelah sertifikat terbit

**Panitia (organizer)**

- Dashboard event yang dikelola beserta ringkasan pendapatan
- Verifikasi pembayaran dan penolakan bukti yang tidak valid
- Presensi & daftar hadir peserta
- Persetujuan sanggahan kehadiran
- Distribusi tautan sertifikat (satu folder atau per kode tiket)
- Kelola event, kategori tiket, dan laporan

**Admin pusat**

- Pengawasan seluruh event dan akun UKM
- Antrean sanggahan lintas event
- Verifikasi pembayaran dan presensi
- Pembersihan tiket kedaluwarsa (>24 jam)
- Laporan pendapatan serta ekspor CSV peserta yang memenuhi syarat sertifikat

## Tangkapan layar

| Beranda | Detail event |
| :---: | :---: |
| ![Beranda](docs/screenshots/01-beranda.webp) | ![Detail event](docs/screenshots/03-detail-event.webp) |

| Dashboard peserta | Tiket & presensi |
| :---: | :---: |
| ![Dashboard peserta](docs/screenshots/04-dashboard-peserta.webp) | ![Tiket](docs/screenshots/05-tiket.webp) |

| Panel admin pusat | Mode gelap |
| :---: | :---: |
| ![Admin](docs/screenshots/06-admin.webp) | ![Mode gelap](docs/screenshots/02-beranda-gelap.webp) |

## Arsitektur

![Arsitektur](docs/arsitektur.svg)

- **Antarmuka** — Next.js App Router dengan React 19 dan Tailwind CSS. Satu
  halaman utama yang menyesuaikan tampilan berdasarkan peran pengguna.
- **API** — Route Handlers di `src/app/api/*` menangani autentikasi, event,
  registrasi, pembayaran, presensi, sertifikat, dan admin.
- **Autentikasi** — sesi disimpan pada cookie `httpOnly` berisi JWT (HS256,
  berlaku 7 hari). Kata sandi di-hash dengan bcrypt.
- **Basis data** — MariaDB 10.11. Aturan bisnis penting tidak hanya dijaga di
  aplikasi, tetapi juga di database lewat trigger dan stored procedure.

## Desain basis data

Skema dinormalisasi sampai **3NF** dan terdiri dari 11 tabel:

| Tabel | Isi |
| --- | --- |
| `study_programs` | 8 program studi resmi UNPERBA |
| `users` | Akun peserta, panitia, dan admin (peran + tipe peserta) |
| `events` | Event kampus, jadwal, lokasi, status publikasi |
| `ticket_categories` | Kategori tiket, harga, dan kuota |
| `payment_methods` | Rekening transfer dan QRIS per event |
| `registrations` | Pendaftaran, kode tiket, status kehadiran, nama sertifikat |
| `payments` | Bukti pembayaran dan status verifikasi |
| `attendances` | Catatan presensi peserta |
| `disputes` | Sanggahan kehadiran beserta keputusan panitia |
| `certificates` | Tautan e-sertifikat per tiket |
| `feedbacks` | Evaluasi peserta setelah event |

**Trigger (3)**

| Nama | Fungsi |
| --- | --- |
| `trg_sync_attendance_insert` | Menyinkronkan presensi baru ke status registrasi |
| `trg_sync_attendance_update` | Menjaga status registrasi tetap konsisten saat presensi berubah |
| `trg_dispute_approved` | Sanggahan yang disetujui otomatis mencatat kehadiran dan membuka akses sertifikat |

**Stored procedure (5, ber-transaction)**

| Nama | Fungsi |
| --- | --- |
| `SP_DaftarEvent` | Validasi kuota dan tipe peserta, lalu membuat registrasi + kode tiket |
| `SP_VerifikasiPembayaran` | Verifikasi pembayaran dan memperbarui status registrasi |
| `SP_ExpireUnpaidRegistrations` | Menandai tiket yang melewati batas pembayaran 24 jam |
| `SP_InputSertifikatIndividu` | Mencatat tautan sertifikat untuk satu tiket |
| `SP_KlaimSertifikat` | Validasi syarat lalu membuka akses klaim sertifikat |

**View (4)**

`v_laporan_pendapatan`, `v_peserta_belum_bayar`,
`v_peserta_eligible_sertifikat`, `v_feedback_sertifikat`.

Contoh aturan yang ditegakkan di database: peserta umum yang mencoba membeli
tiket khusus mahasiswa UNPERBA akan ditolak oleh `SP_DaftarEvent` dan seluruh
transaksi di-rollback.

## Menjalankan proyek

**Prasyarat:** Node.js 20+, MariaDB/MySQL (di sini memakai XAMPP), dan npm.

1. **Clone repositori**

   ```bash
   git clone https://github.com/putraledger/UNPERBA-EVENT.git
   cd UNPERBA-EVENT
   ```

2. **Jalankan MariaDB**

   Buka XAMPP Control Panel lalu klik **Start** pada MySQL, atau jalankan
   `C:\xampp\mysql\mysql_start.bat`.

3. **Impor skema dan data demo** (dari folder proyek)

   ```powershell
   & "C:\xampp\mysql\bin\mysql.exe" -u root --default-character-set=utf8mb4 -e "SOURCE database/01_schema_and_objects.sql; SOURCE database/02_seed_data.sql;"
   ```

4. **Buat `.env.local`**

   ```env
   DB_HOST=127.0.0.1
   DB_PORT=3306
   DB_USER=root
   DB_PASSWORD=
   DB_NAME=unperba_event
   JWT_SECRET=ganti-dengan-string-acak-yang-panjang
   ```

5. **Pasang dependensi dan jalankan**

   ```bash
   npm install
   npm run dev
   ```

   Buka <http://localhost:3000>.

Kalau data demo ingin direset, jalankan ulang langkah 3.

## Akun demo

Semua akun memakai kata sandi **`password123`**.

| Peran | Nama | Email |
| --- | --- | --- |
| `super_admin` | Admin Pusat Kemahasiswaan | `admin@unperba.ac.id` |
| `organizer` | Panitia HMIF UNPERBA | `hmif@unperba.ac.id` |
| `organizer` | Panitia BEM UNPERBA | `bem@unperba.ac.id` |
| `participant` | Putra Ari Satria (Informatika) | `putra.ari@student.unperba.ac.id` |
| `participant` | Nadia Putri Lestari (Akuntansi) | `nadia.putri@gmail.com` |
| `participant` | Rizky Pratama Wijaya (Manajemen) | `rizky.wijaya@gmail.com` |
| `participant` | Dimas Arya Saputra (Teknik Komputer) | `dimas.arya@gmail.com` |
| `participant` | Budi Santoso (umum) | `budi.santoso@gmail.com` |
| `participant` | Siti Rahmawati (umum) | `siti.rahma@gmail.com` |

## Skenario pengujian

`database/03_test_scenarios.sql` berisi enam skenario pengujian database
(TC-DBMS-01 sampai TC-DBMS-06), mencakup validasi kuota, penolakan peserta umum
pada tiket khusus, verifikasi pembayaran, sinkronisasi presensi, sanggahan
kehadiran, dan klaim sertifikat.

## Struktur proyek

```
src/
  app/
    api/            Route Handlers (auth, events, registrations, payments, ...)
    page.tsx        Antarmuka utama (berbasis peran)
    globals.css
  components/       AuthStudio, BoardingPassStudio, AdminInspectorStudio, dll.
  lib/              Koneksi database, autentikasi JWT, penyimpanan berkas
database/
  01_schema_and_objects.sql   Tabel, trigger, stored procedure, view
  02_seed_data.sql            Data demo (9 akun, 4 event, tiket, pembayaran)
  03_test_scenarios.sql       Skenario pengujian
  README_DATABASE.md          Catatan teknis database
docs/
  arsitektur.svg
  screenshots/
```

## Batasan

- Pembayaran bersifat manual (transfer/QRIS) dan diverifikasi panitia; belum
  terhubung payment gateway.
- Sertifikat dibagikan sebagai tautan Google Drive, belum dibuat otomatis
  sebagai PDF.
- Belum ada deployment publik. Proyek dijalankan lokal dengan MariaDB.
- Seluruh data pada repositori ini adalah data demo.

---

Dibuat oleh **Putra Ari Satria** — [Portofolio](https://portofolio-two-beige-77.vercel.app)
· [GitHub](https://github.com/putraledger)
