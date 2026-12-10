# 📄 RENCANA PROYEK TUGAS AKHIR DBMS: UNPERBA EVENT (v2.2 — Final Pra-PRD)

> **Status Dokumen:** Final Pra-PRD (Seluruh Checklist Terisi & Identitas Visual UNPERBA Terverifikasi)  
> **Fokus Penilaian:** Project / Aplikasi Web (40%) + Database / DBMS (60%: Normalisasi, Relasi, View, Trigger, Transaction, Stored Procedure)

---

## 1. Identitas Proyek

* **Nama WebApp:** **UNPERBA Event**
* **Platform:** Web Application (Responsif untuk Desktop & browser Mobile, bukan aplikasi mobile native)
* **Institusi Target:** Universitas Perwira Purbalingga (UNPERBA) & Masyarakat Umum
* **Pilihan Judul Laporan / Tugas Akhir:**
  1. *Perancangan dan Implementasi Basis Data Relasional pada Sistem Manajemen Event dan Distribusi Sertifikat Kampus Berbasis Web (Studi Kasus: Universitas Perwira Purbalingga)* *(Rekomendasi utama — kuat di aspek DBMS)*
  2. *Rancang Bangun WebApp "UNPERBA Event" untuk Manajemen Pendaftaran, Kehadiran, dan Sertifikat Kegiatan Kampus Menggunakan Fitur Lanjutan DBMS*
  3. *Sistem Informasi Manajemen Event dan Ticketing Terintegrasi Berbasis Web di Universitas Perwira Purbalingga*

---

## 2. Keputusan Desain Utama (Final)

1. **Peran Pengguna (3-Level RBAC):**
   * **Admin Pusat (`super_admin`):** Mengelola seluruh event lintas kampus, melihat seluruh laporan pendapatan & feedback, serta **membuat/mengelola akun Penyelenggara (UKM / HIMA / BEM / Fakultas)**.
   * **Penyelenggara / Panitia (`organizer`):** Akun khusus untuk UKM/HIMA/Panitia yang dibuatkan oleh Admin Pusat. Dapat membuat & mengelola event miliknya sendiri, memverifikasi pembayaran/kehadiran/sanggahan, serta mempublikasikan sertifikat untuk event-nya sendiri.
   * **Peserta (`participant`):** Mahasiswa UNPERBA atau masyarakat umum yang mencari event, mendaftar, membayar, absen, mengajukan sanggahan, memberi feedback, dan mengklaim sertifikat.
2. **Validasi Mahasiswa UNPERBA, Prodi, & Format NIM:**
   * Menggunakan pilihan status akun saat registrasi: **`Mahasiswa UNPERBA`** atau **`Umum`** (email bebas karena tidak semua mahasiswa aktif menggunakan email kampus).
   * Akun `Mahasiswa UNPERBA` wajib memilih **Program Studi** (dari tabel master 8 Prodi resmi UNPERBA) dan mengisi **NIM 8 digit angka** (contoh: `02405024`).
   * **Catatan Teknis DBMS:** `nim` wajib disimpan sebagai **`VARCHAR(8)` / `CHAR(8)` (bukan `INT`)** agar angka `0` di depan (*leading zero*) tidak hilang, dengan validasi pola 8 digit angka (`^[0-9]{8}$`).
   * Daftar 8 Program Studi UNPERBA (tabel master `study_programs`):
     1. Akuntansi
     2. Manajemen
     3. Hukum Bisnis
     4. Agribisnis
     5. Informatika
     6. Teknik Mesin
     7. Teknik Komputer
     8. Teknik Industri
   * Event bertarget **Khusus UNPERBA** hanya dapat didaftari akun berstatus `Mahasiswa UNPERBA` (dicek di UI & divalidasi ulang di Stored Procedure).
3. **Pembayaran Manual & Batas Waktu 24 Jam:**
   * Admin/Penyelenggara menambahkan metode pembayaran manual per event:
     * **Transfer (`transfer`):** Nama bank/e-wallet, nomor rekening/HP, nama pemilik rekening.
     * **QR / QRIS (`qris`):** Nama penyedia & upload gambar QRIS.
   * Peserta diberi batas waktu **24 jam** sejak mendaftar event berbayar (`payment_deadline = registered_at + 24 jam`) untuk mengunggah bukti pembayaran.
   * Jika melewati 24 jam dan masih `unpaid`, sistem otomatis membatalkan pendaftaran (`expired`) dan **mengembalikan kuota tiket (+1)** secara atomik via Transaction (`SP_ExpireUnpaidRegistrations`).
4. **Kehadiran Offline & Online:**
   * **Event Offline:** Penyelenggara menginput kehadiran dari daftar hadir fisik (centang manual / import CSV). Peserta yang merasa hadir namun belum tercatat dapat mengajukan **Sanggahan (Dispute)** dengan alasan & foto bukti.
   * **Event Online:** Peserta mengunggah foto bukti mengikuti acara (misal screenshot Zoom/Meet) di halaman tiket → Penyelenggara memverifikasi (`Verified` / `Rejected`).
5. **Pengganti Google Form & Klaim Sertifikat:**
   * Tidak memakai GForm terpisah. View **`v_peserta_eligible_sertifikat`** otomatis menyaring peserta berstatus `Paid` & `Hadir` lengkap dengan **`certificate_name`, `nim`, dan `prodi`** (karena sertifikat mahasiswa UNPERBA sering mencantumkan NIM) agar panitia tinggal **Export CSV** untuk cetak sertifikat.
   * Tombol **Klaim Sertifikat** tampil di **Event Saya** (utama, dengan *progress tracker*) dan **Sertifikat Saya** di Dashboard. Hanya aktif jika: `Event Completed` + `Cert Published` + `Payment Paid` + `Attendance Verified`.
   * Mendukung mode distribusi **Gabungan** (1 link folder G-Drive) dan **Individu** (link unik per peserta via input manual / import CSV `ticket_code, drive_link`).

---

## 3. Alur Bisnis End-to-End

```mermaid
flowchart LR
    A0["Admin Pusat Kelola Akun UKM/Panitia"] --> A["1. Admin/Panitia Buat & Publish Event"]
    A --> B["2. Peserta Login & Cari Event"]
    B --> C["3. Detail Event & Cek Target UNPERBA"]
    C --> D{"Gratis / Berbayar?"}
    D -- "Gratis" --> F["Tiket Aktif -> Link Grup WA Muncul"]
    D -- "Berbayar (Batas 24 Jam)" --> E["Pilih Transfer/QRIS -> Upload Bukti"]
    E -- "Lewat 24 Jam (Unpaid)" --> E0["Expired -> Kuota Kembali +1"]
    E --> E1{"Admin/Panitia Verifikasi"}
    E1 -- "Verified" --> F
    E1 -- "Rejected" --> E2["Alasan Ditolak -> Upload Ulang"]
    F --> G{"Tipe Event"}
    G -- "Offline" --> H1["Input/CSV Absen Fisik + Sanggahan"]
    G -- "Online" --> H2["Peserta Upload Foto Bukti -> Verifikasi"]
    H1 --> I["Event Completed -> Export CSV Eligible (Nama + NIM + Prodi)"]
    H2 --> I
    I --> J["Input Link G-Drive (Individu/Gabungan) & Publish"]
    J --> K["Peserta Klaim Sertifikat di Event Saya / Sertifikat Saya"]
```

---

## 4. Arsitektur Database (11 Tabel — Normalisasi 3NF)

Penambahan tabel master `study_programs` memperkuat pembuktian normalisasi **3NF** (menghilangkan ketergantungan berulang nama prodi di tabel `users`).

### Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    study_programs ||--o{ users : "enrolls"
    users ||--o{ events : "creates"
    users ||--o{ registrations : "registers"
    users ||--o{ feedbacks : "submits"
    events ||--o{ ticket_categories : "has"
    events ||--o{ payment_methods : "accepts"
    events ||--o{ feedbacks : "receives"
    ticket_categories ||--o{ registrations : "booked_in"
    registrations ||--o{ payments : "has_attempts"
    payment_methods ||--o{ payments : "used_in"
    registrations ||--o| attendances : "has_record"
    registrations ||--o{ disputes : "raises"
    registrations ||--o| certificates : "receives_individual"

    study_programs {
        int id PK
        varchar name UK
        varchar faculty
    }

    users {
        int id PK
        varchar name
        varchar email UK
        varchar password_hash
        enum role "super_admin, organizer, participant"
        enum user_type "mahasiswa_unperba, umum"
        varchar nim UK
        int study_program_id FK
        varchar organization_name
        varchar institution
        varchar phone_wa
        boolean is_active
        datetime created_at
    }

    events {
        int id PK
        int created_by FK
        varchar title
        text description
        text benefits
        varchar banner_image
        enum type "online, offline"
        enum target "umum, khusus_unperba"
        datetime start_date
        datetime end_date
        datetime registration_deadline
        varchar location
        varchar wa_link
        enum status "draft, published, ongoing, completed, cancelled"
        enum cert_type "individual, batch"
        varchar cert_batch_link
        enum cert_publish_status "hidden, published"
        datetime created_at
    }

    ticket_categories {
        int id PK
        int event_id FK
        varchar name
        decimal price
        int quota
        int remaining_quota
    }

    payment_methods {
        int id PK
        int event_id FK
        enum method_type "transfer, qris"
        varchar provider_name
        varchar account_number
        varchar account_name
        varchar qris_image
        boolean is_active
    }

    registrations {
        int id PK
        int user_id FK
        int ticket_category_id FK
        varchar ticket_code UK
        varchar certificate_name
        enum payment_status "unpaid, pending, paid, rejected, expired"
        datetime payment_deadline
        enum attendance_status "absent, pending, present"
        datetime registered_at
    }

    payments {
        int id PK
        int registration_id FK
        int payment_method_id FK
        decimal amount
        varchar proof_image
        enum status "pending, verified, rejected"
        text rejection_reason
        int verified_by FK
        datetime verified_at
        datetime created_at
    }

    attendances {
        int id PK
        int registration_id FK_UK
        enum method "offline_admin, online_upload, dispute_approved"
        varchar proof_image
        enum status "pending, verified, rejected"
        text notes
        int verified_by FK
        datetime check_in_time
    }

    disputes {
        int id PK
        int registration_id FK
        text reason
        varchar proof_image
        enum status "pending, approved, rejected"
        text admin_note
        int reviewed_by FK
        datetime created_at
        datetime reviewed_at
    }

    certificates {
        int id PK
        int registration_id FK_UK
        varchar drive_link
        datetime claimed_at
    }

    feedbacks {
        int id PK
        int user_id FK
        int event_id FK
        enum category "sertifikat, acara, pembayaran, lainnya"
        int rating
        text message
        datetime created_at
    }
```

### Fitur Lanjutan DBMS (Nilai Tambah — Bersih & Tanpa Konflik)

| Fitur DBMS | Objek | Fungsi & Logika |
| :--- | :--- | :--- |
| **Transaction** | `SP_DaftarEvent` | Kunci baris kuota (`FOR UPDATE`), cek status `published`, `registration_deadline`, target `khusus_unperba`, cegah daftar ganda, kurangi `remaining_quota`, insert `registrations` (`paid` jika gratis; `unpaid` + `payment_deadline = NOW() + 24 jam` jika berbayar). Gagal → `ROLLBACK`. |
| **Transaction** | `SP_VerifikasiPembayaran` | Update `payments.status` (`verified`/`rejected`) + `verified_by` + `verified_at` dan sinkronkan `registrations.payment_status` secara atomik. |
| **Transaction** | `SP_ExpireUnpaidRegistrations` | Mencari registrasi `unpaid` yang melewati `payment_deadline` (24 jam) → ubah menjadi `expired` dan kembalikan `remaining_quota + 1` secara atomik (dapat dijadwalkan via MySQL Event Scheduler / dipicu otomatis). |
| **Transaction** | Import CSV Sertifikat Individu | Memproses batch `(ticket_code, drive_link)` dalam 1 transaksi; jika ada 1 `ticket_code` tidak valid atau bukan milik event terkait → `ROLLBACK` seluruh batch. |
| **Stored Procedure** | `SP_KlaimSertifikat(p_registration_id)` | Validasi `events.status = 'completed'`, `cert_publish_status = 'published'`, `payment_status = 'paid'`, dan `attendance_status = 'present'`. Catat `claimed_at` dan kembalikan link G-Drive (`batch` / `individual`). |
| **Trigger** | `trg_sync_attendance_insert` & `trg_sync_attendance_update` | Otomatis menyinkronkan `registrations.attendance_status` (`pending` / `present` / `absent`) saat tabel `attendances` di-insert atau di-update. |
| **Trigger** | `trg_dispute_approved` | Saat `disputes.status` diubah menjadi `'approved'`, otomatis `INSERT ... ON DUPLICATE KEY UPDATE` ke tabel `attendances` (`method = 'dispute_approved'`, `status = 'verified'`, `verified_by = NEW.reviewed_by`). |
| **View** | `v_laporan_pendapatan` | Total pendaftar `verified` dan total pemasukan per event (mendukung filter per penyelenggara/UKM). |
| **View** | `v_peserta_belum_bayar` | Daftar peserta `unpaid` / `pending` beserta kontak WA dan sisa waktu sebelum `payment_deadline`. |
| **View** | `v_peserta_eligible_sertifikat` | Daftar peserta `paid` + `present` lengkap dengan **`certificate_name`, `nim`, dan `prodi`** untuk Export CSV cetak sertifikat. |
| **View** | `v_feedback_sertifikat` | Join `feedbacks`, `users`, dan `events` khusus kategori `'sertifikat'`. |

---

## 5. Rekomendasi Final: Local vs Deploy, DBMS, & Storage

### A. Keputusan Strategi: **Local-First, Deploy-Ready (Hybrid)**
Untuk Tugas Akhir DBMS, rekomendasi paling aman dan cerdas adalah **bangun dan demokan di Local terlebih dahulu**, namun **struktur kodenya disiapkan agar sewaktu-waktu bisa langsung di-deploy**:

* **Kenapa Local-First terbaik untuk sidang/presentasi TA?**
  1. **Nol risiko jaringan kampus:** Tidak bergantung pada Wi-Fi kampus saat presentasi di depan dosen.
  2. **Dosen bisa langsung inspeksi DBMS:** Menggunakan **MySQL / MariaDB lokal** (via Laragon/XAMPP + phpMyAdmin/DBeaver) yang persis sesuai materi kuliah, sehingga dosen bisa langsung melihat tabel, relasi, View, Trigger, Stored Procedure, dan simulasi `ROLLBACK`.
  3. **Storage file lokal (`public/uploads/`):** Upload Banner, QRIS, Bukti Transfer, Bukti Hadir Online, dan Bukti Sanggahan berjalan instan, gratis, tanpa batas kuota dan tanpa konfigurasi API key pihak ketiga.
* **Kenapa tetap dibuat Deploy-Ready?**
  * Seluruh proses upload file dibungkus dalam 1 modul helper (`lib/storage.ts`). Jika nanti kamu memutuskan ingin deploy online (untuk nilai tambah atau portofolio di CV), cukup ganti `.env` database ke **Aiven Free MySQL / TiDB Cloud** dan ganti implementasi `lib/storage.ts` ke **Cloudinary / Supabase Storage** — seluruh kode halaman dan SQL tidak perlu diubah!

### B. Tech Stack Final yang Direkomendasikan
* **Framework Fullstack:** Next.js (App Router) + TypeScript
* **Styling & Animasi:** Tailwind CSS + Framer Motion + Lucide React *(100% selaras dengan hasil desain Google Stitch)*
* **DBMS:** **MySQL 8 / MariaDB** *(100% sesuai materi kelas dosen)* diakses langsung via driver **`mysql2/promise`** (raw SQL, tanpa ORM penuh) agar pemanggilan `CALL SP_...`, `SELECT * FROM v_...`, dan `TRANSACTION` benar-benar eksplisit.

---

## 6. Panduan Identitas Visual UNPERBA untuk Google Stitch

> **Tema Visual Dipatenkan:** **UNPERBA Emerald Liquid Glass** *(Identitas Emerald Green SIAKAD UNPERBA + Estetika Liquid Glass ala iOS terbaru + iOS Spring Motion 60 FPS)*.  
> Spesifikasi lengkap resep CSS Liquid Glass 3-Tier (anti-lemot), aturan animasi Framer Motion, serta **4 prompt detail siap copy-paste ke Google Stitch** tersedia di dokumen terpisah: **[DESIGN_SYSTEM_UNPERBA_EVENT.md](./DESIGN_SYSTEM_UNPERBA_EVENT.md)**.

Berdasarkan inspeksi langsung terhadap 3 portal resmi UNPERBA (`unperba.ac.id`, `sia.unperba.ac.id/mahasiswa-login`, dan `sinerba.unperba.ac.id`), acuan desain paling modern dan konsisten adalah **SIAKAD UNPERBA (`sia.unperba.ac.id`)** yang dipadukan dengan efek **Selective Liquid Glass** (floating glass navbar, specular white highlight border, morphing segmented pill, dan soft frosted cards di atas emerald ambient mesh).

### A. Design Tokens Resmi UNPERBA

| Elemen | Kode Warna (HEX) | Penggunaan di UNPERBA Event |
| :--- | :--- | :--- |
| **Primary Brand Green** | `#15803D` | Tombol utama, active tab, link aktif, ikon utama |
| **Primary Dark / Hover** | `#0F5132` / `#166534` | Hover tombol, panel hero gelap, teks di atas badge mint |
| **Deep Hero Gradient** | `linear-gradient(155deg, #093821 0%, #0F5132 45%, #15803D 100%)` | Panel kiri halaman Login/Register & banner hero utama |
| **Button Gradient** | `linear-gradient(135deg, #15803D 0%, #16A34A 100%)` | Tombol CTA utama (*Daftar Event*, *Klaim Sertifikat*, *Masuk*) |
| **Accent Bright Green** | `#22C55E` / `#4ADE80` / `#86EFAC` | Eyebrow text di atas hero gelap, indikator status aktif/hadir |
| **Soft Mint Surface** | `#DCFCE7` / `#F3FCF8` | Background pill badge (*Khusus UNPERBA*, *Terverifikasi*, *Hadir*) |
| **Gold / Amber Accent** | `#F5A623` / `#D97706` (BG `#FEF3C7`) | Aksen emblem UNPERBA, badge *Menunggu Verifikasi / Pending*, *Countdown 24 Jam* |
| **Page Background** | `#F8FAFC` | Background utama halaman (light mode bersih) |
| **Card Surface** | `#FFFFFF` | Kartu event, tabel, modal, form panel |
| **Secondary Track / Input** | `#F1F5F9` | Track segmented switcher, background input subtle |
| **Border** | `#E2E8F0` | Garis tepi halus kartu & input |
| **Text Heading** | `#0F172A` / `#1E293B` | Judul halaman, nama event, label form |
| **Text Muted / Body** | `#64748B` / `#475569` | Deskripsi, metadata tanggal/lokasi, placeholder |

* **Tipografi:** **`Plus Jakarta Sans`** (weights `400, 500, 600, 700, 800`) — sama persis dengan SIAKAD UNPERBA.
* **Radius & Elevation:** Kartu utama `16px–24px`, tombol & input `12px`, pill badge `9999px`, shadow lembut bernuansa hijau gelap (`0 20px 40px -15px rgba(15, 81, 50, 0.14)`).
* **Logo:** Menggunakan logo resmi UNPERBA (akan dilampirkan user) dalam white rounded badge (`border-radius: 14px`) saat berada di atas panel hijau gelap, atau horizontal lockup di navbar putih.

### B. Prompt Siap Pakai untuk Google Stitch (Design System Brief)

Kamu bisa menyalin panduan singkat ini ke **Google Stitch** agar semua layar yang kamu buat konsisten dengan identitas UNPERBA:

> *"Design a modern, clean academic SaaS web application called **UNPERBA Event** for Universitas Perwira Purbalingga (Indonesia). Use a light-mode canvas (`#F8FAFC`) with pure white elevated cards (`#FFFFFF`, `1px solid #E2E8F0`, `16px–24px` border radius, soft green-tinted shadow). Primary brand color is Forest/Emerald Green (`#15803D`, dark `#0F5132`, deep gradient `#093821 → #0F5132 → #15803D`), paired with mint-green soft badges (`#DCFCE7` bg / `#0F5132` text), subtle gold/amber accents (`#F5A623` / `#FEF3C7`) for pending/highlight tags, and dark slate typography (`#0F172A` headings, `#64748B` body) using **Plus Jakarta Sans** font. Inspired by modern university portals like SIAKAD UNPERBA: split-screen auth with dark emerald glassmorphic feature cards on the left and clean white form with segmented switcher (`Mahasiswa UNPERBA` / `Umum`) on the right. Crisp spacing, smooth micro-interactions, desktop-first responsive web layout."*

### C. Daftar Layar Utama untuk Didesain di Google Stitch (16 Layar)
1. **Landing / Beranda Publik** (Hero emerald UNPERBA Event, highlight event terbaru, CTA Masuk/Daftar)
2. **Login & Register** (Split-screen ala SIAKAD UNPERBA; Register dengan segmented toggle `Mahasiswa UNPERBA` [NIM 8 digit + dropdown 8 Prodi] vs `Umum` [Institusi])
3. **Dashboard Peserta** (Statistik ringkas, countdown event terdekat, notifikasi status, pintasan sertifikat siap klaim)
4. **Jelajah / Cari Event** (Search, filter Online/Offline, Gratis/Berbayar, Umum/Khusus UNPERBA, sort, grid kartu event)
5. **Detail Event** (Banner, deskripsi, benefit, jadwal, lokasi, kategori tiket & sisa kuota, tombol Daftar / terkunci untuk Non-UNPERBA)
6. **Checkout & Pembayaran Manual** (Konfirmasi nama sertifikat, timer batas bayar 24 jam, tampilan Transfer [No. Rek + tombol salin] atau gambar QRIS, upload bukti bayar)
7. **Event Saya & Detail Tiket** (Progress tracker `Terdaftar → Bayar → Hadir → Sertifikat`, Link Grup WA, upload bukti hadir Online, form Sanggahan Offline, form Feedback, tombol Klaim Sertifikat)
8. **Sertifikat Saya & Halaman Klaim** (Daftar sertifikat eligible + detail klaim & tombol buka link Google Drive)
9. **Edit Profil Peserta** (Nama, NIM/Prodi/Institusi, No. WA, ubah password)
10. **Dashboard Admin / Penyelenggara** (KPI card, antrean verifikasi bayar/hadir/sanggahan, ringkasan pendapatan)
11. **Manajemen Akun Panitia / UKM (Khusus Admin Pusat)** (Daftar akun `organizer`, tombol buat akun UKM/HIMA baru, toggle aktif/nonaktif)
12. **Kelola Event (Daftar & Form Buat/Edit)** (Info event, benefit, target UNPERBA/Umum, Link WA, kategori tiket, metode bayar manual Transfer/QRIS, kontrol status event)
13. **Verifikasi Pembayaran** (Tabel antrean bukti transfer + countdown 24 jam, modal preview gambar, Approve / Reject + alasan)
14. **Kelola Kehadiran & Sanggahan** (3 Tab: *Offline [Checklist + Import CSV]*, *Online [Preview Bukti Foto + Approve/Reject]*, *Sanggahan [Review Foto + Approve/Reject]*)
15. **Kelola & Publish Sertifikat** (Tombol Export CSV Eligible [Nama + NIM + Prodi], pilih mode *Gabungan [1 Link]* vs *Individu [Input/Import CSV]*, tombol Publish)
16. **Laporan Pendapatan & Kotak Masuk Feedback** (Rekap pendapatan per event + kotak masuk feedback berfilter kategori)
