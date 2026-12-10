# 📘 PRODUCT REQUIREMENTS DOCUMENT (PRD): UNPERBA EVENT

> **Nama Produk:** UNPERBA Event — Sistem Manajemen Event, Ticketing, Kehadiran, & Distribusi Sertifikat Kampus  
> **Institusi:** Universitas Perwira Purbalingga (UNPERBA)  
> **Versi PRD:** 1.0 (Baseline Development & DBMS Blueprint)  
> **Bobot Penilaian Target:** Aplikasi Web (40%) + Database / DBMS (60%: Normalisasi 3NF, Relasi, View, Trigger, Transaction, Stored Procedure)  
> **Dokumen Terkait:** [RENCANA_PROYEK_UNPERBA_EVENT.md](./RENCANA_PROYEK_UNPERBA_EVENT.md) | [DESIGN_SYSTEM_UNPERBA_EVENT.md](./DESIGN_SYSTEM_UNPERBA_EVENT.md)

---

## 1. Ringkasan Produk & Ruang Lingkup (Scope)

### 1.1 Tujuan Produk
Menyediakan platform web terintegrasi bagi civitas akademika **Universitas Perwira Purbalingga (UNPERBA)** (Admin Pusat, UKM/HIMA/BEM/Fakultas, Mahasiswa) dan masyarakat umum untuk mengelola siklus kegiatan kampus dari publikasi acara, pendaftaran, pembayaran manual (Transfer & QRIS), verifikasi kehadiran (Offline & Online), penanganan sanggahan kehadiran (*dispute*), hingga klaim sertifikat berbasis tautan Google Drive tanpa ketergantungan pada Google Form terpisah.

### 1.2 In-Scope (Fitur yang Dibangun)
1. **Autentikasi & RBAC 3-Level:** Admin Pusat (`super_admin`), Penyelenggara/UKM (`organizer`), dan Peserta (`participant`: Mahasiswa UNPERBA dengan NIM 8 digit & 8 Prodi resmi, atau Umum).
2. **Manajemen Akun Penyelenggara/UKM:** Admin Pusat dapat membuat, mengedit, dan mengaktifkan/menonaktifkan akun khusus untuk UKM/HIMA/Panitia.
3. **Manajemen Event, Kategori Tiket, & Metode Pembayaran Manual:** Mendukung event Online/Offline, Gratis/Berbayar, Umum/Khusus UNPERBA, multi-kategori tiket, serta pembayaran manual tipe **Transfer Rekening/E-Wallet** dan **QRIS (Upload Gambar QR)**.
4. **Pendaftaran Berbasis Transaction & Batas Bayar 24 Jam:** Pemotongan kuota atomik dengan *row-level lock*, aktivasi instan untuk tiket gratis, batas waktu unggah bukti bayar **24 jam** untuk tiket berbayar, serta *auto-release* kuota jika kedaluwarsa (`expired`).
5. **Verifikasi Pembayaran Manual & Upload Ulang:** Admin dapat menyetujui (`verified`) atau menolak (`rejected` + alasan); peserta yang ditolak selama masa aktif masih dapat mengunggah ulang bukti transfer.
6. **Manajemen Kehadiran Hibrida & Sanggahan (Dispute):**
   * *Offline:* Checklist manual oleh panitia, Import CSV daftar hadir fisik, serta fitur **Ajukan Sanggahan** (alasan + foto bukti) bagi peserta yang terlewat.
   * *Online:* Peserta mengunggah foto bukti kehadiran (screenshot Zoom/Meet) → diverifikasi panitia.
7. **Distribusi Sertifikat Tanpa GForm & Kotak Masuk Feedback:**
   * Export CSV peserta berhak sertifikat (`Paid` + `Present`) lengkap dengan **Nama Sertifikat, NIM, dan Prodi** langsung dari View database.
   * Publikasi link Google Drive mode **Gabungan (Batch — 1 Link)** atau **Individu (Per Peserta via Input/CSV)**.
   * Pengisian evaluasi/feedback acara dan keluhan sertifikat oleh peserta.

### 1.3 Out-of-Scope (Tidak Dibangun agar Fokus & Tepat Waktu Sebelum UAS)
* Integrasi *Payment Gateway* otomatis (Midtrans/Xendit) — sengaja menggunakan verifikasi manual sesuai kebutuhan riil panitia kampus.
* *Auto-generate* / *rendering* file PDF sertifikat di dalam server — pembuatan desain sertifikat dilakukan panitia di luar sistem (misal Canva/Mail Merge menggunakan CSV dari sistem), lalu didistribusikan via link Google Drive.
* Aplikasi Mobile Native (Android/iOS APK) — dibangun sebagai **Responsive WebApp** yang nyaman diakses dari browser laptop maupun smartphone.

---

## 2. Matriks Peran & Hak Akses (RBAC Matrix)

| Modul / Aksi | Peserta Umum | Mahasiswa UNPERBA | Panitia / UKM (`organizer`) | Admin Pusat (`super_admin`) |
| :--- | :---: | :---: | :---: | :---: |
| Lihat & Cari Daftar Event (`Published` / `Ongoing` / `Completed`) | ✅ | ✅ | ✅ | ✅ |
| Daftar Event Bertarget **`umum`** | ✅ | ✅ | ❌ *(Khusus Role Peserta)* | ❌ |
| Daftar Event Bertarget **`khusus_unperba`** | ❌ *(Terkunci)* | ✅ *(Wajib NIM 8 digit & Prodi)* | ❌ | ❌ |
| Upload Bukti Bayar, Lihat Link Grup WA (setelah `Paid`) | ✅ | ✅ | ❌ | ❌ |
| Upload Bukti Hadir Online / Ajukan Sanggahan Offline | ✅ | ✅ | ❌ | ❌ |
| Klaim Sertifikat & Kirim Feedback / Evaluasi | ✅ | ✅ | ❌ | ❌ |
| Buat, Edit, & Ubah Status Event | ❌ | ❌ | ✅ *(Hanya Event Miliknya)* | ✅ *(Semua Event)* |
| Verifikasi Pembayaran, Kehadiran, & Sanggahan | ❌ | ❌ | ✅ *(Hanya Event Miliknya)* | ✅ *(Semua Event)* |
| Export CSV Eligible, Input Link G-Drive, & Publish Sertifikat | ❌ | ❌ | ✅ *(Hanya Event Miliknya)* | ✅ *(Semua Event)* |
| Lihat Laporan Pendapatan & Kotak Masuk Feedback | ❌ | ❌ | ✅ *(Hanya Event Miliknya)* | ✅ *(Semua Event)* |
| **Kelola Akun Panitia / UKM (`organizer`)** | ❌ | ❌ | ❌ | ✅ **(Eksklusif)** |

---

## 3. Spesifikasi Fungsional, Aturan Bisnis, & Acceptance Criteria

### 3.1 Modul Autentikasi, Profil, & Manajemen Akun UKM
* **FR-AUTH-01 (Registrasi Peserta):**
  * Form registrasi menyediakan *segmented toggle*: **`Mahasiswa UNPERBA`** dan **`Umum`**.
  * Jika `Mahasiswa UNPERBA`: wajib mengisi `nim`, memilih `study_program_id` (dari 8 Prodi resmi UNPERBA), `name`, `email`, `phone_wa`, dan `password`. Otomatis mengisi `institution = 'Universitas Perwira Purbalingga'`.
  * **Aturan Validasi NIM:** Wajib tepat **8 karakter numerik** (`^[0-9]{8}$`, contoh: `02405024`), unik di tabel `users`, dan disimpan sebagai `VARCHAR(8)` agar *leading zero* (`0`) terjaga.
  * Jika `Umum`: wajib mengisi `institution` (Asal Kampus/Sekolah/Instansi/Umum), `name`, `email`, `phone_wa`, dan `password`. Kolom `nim` dan `study_program_id` bernilai `NULL`.
* **FR-AUTH-02 (Login & Status Akun):**
  * Login menggunakan `email` dan `password`.
  * Jika `users.is_active = FALSE` (misal akun UKM yang dinonaktifkan Admin Pusat), login ditolak dengan pesan *"Akun penyelenggara sedang dinonaktifkan oleh Admin Pusat"*.
* **FR-AUTH-03 (Edit Profil Peserta):**
  * Peserta dapat memperbarui nama lengkap, nomor WA, password, serta institusi/prodi.
  * Perubahan nama profil **tidak** mengubah `certificate_name` pada event yang sudah berstatus `completed` (untuk menjaga konsistensi data cetak sertifikat yang sudah diekspor panitia), namun peserta masih dapat memperbarui `certificate_name` pada tiket event yang belum `completed`.
* **FR-AUTH-04 (Manajemen Akun Panitia/UKM oleh Admin Pusat):**
  * Admin Pusat dapat menambah akun baru dengan `role = 'organizer'`, mengisi `name` (penanggung jawab), `organization_name` (contoh: *HMIF UNPERBA*, *BEM UNPERBA*, *UKM Kewirausahaan*), `email`, `phone_wa`, dan password awal, serta mengubah status `is_active`.

### 3.2 Modul Manajemen Event, Tiket, & Metode Pembayaran (Admin/Panitia)
* **FR-EVT-01 (Buat & Edit Event):**
  * Field wajib: `title`, `description`, `benefits` (daftar manfaat/fasilitas acara), `type` (`online` | `offline`), `target` (`umum` | `khusus_unperba`), `start_date`, `end_date`, `registration_deadline`, `location` (nama gedung/ruangan atau platform Zoom/Meet), `wa_link` (link grup WhatsApp koordinasi peserta).
  * Validasi waktu: `registration_deadline <= end_date` dan `start_date <= end_date`.
* **FR-EVT-02 (Kategori Tiket):**
  * Setiap event wajib memiliki minimal 1 kategori tiket (`ticket_categories`).
  * Field: `name` (misal *Reguler*, *Early Bird*, *VIP*), `price` (`0` untuk gratis, `> 0` untuk berbayar), dan `quota` (`>= 1`).
  * Saat kategori baru dibuat, `remaining_quota = quota`. Jika admin mengedit `quota` setelah ada pendaftar, `quota` baru tidak boleh lebih kecil dari jumlah tiket yang sudah terpakai (`quota - remaining_quota`).
* **FR-EVT-03 (Metode Pembayaran Manual):**
  * Jika event memiliki kategori tiket dengan `price > 0`, penyelenggara wajib menambahkan minimal 1 metode pembayaran aktif (`payment_methods`):
    * Tipe **`transfer`**: wajib mengisi `provider_name` (misal *Bank BCA*, *BRI*, *DANA*), `account_number`, dan `account_name`.
    * Tipe **`qris`**: wajib mengisi `provider_name` (misal *QRIS Panitia HMIF*) dan mengunggah gambar `qris_image` (JPG/PNG/WEBP, maks 2 MB).
* **FR-EVT-04 (Siklus Status Event):**
  * `draft` (belum tampil di katalog peserta) → `published` (tampil & buka pendaftaran) → `ongoing` (acara sedang berlangsung, pendaftaran baru tertutup, fitur absensi aktif) → `completed` (acara selesai, fitur publikasi & klaim sertifikat aktif) / `cancelled`.

### 3.3 Modul Eksplorasi, Pendaftaran, & Pembayaran Manual (Peserta)
* **FR-REG-01 (Katalog, Filter, & Sort Event):**
  * Menampilkan event dengan status `published`, `ongoing`, dan `completed` (bukan `draft`).
  * Filter: Kata kunci judul, Tipe (`online`/`offline`), Biaya (`gratis`/`berbayar`), Target (`umum`/`khusus_unperba`), dan Status.
  * Sort: Terbaru (`created_at DESC`), Pelaksanaan Terdekat (`start_date ASC`), Harga Terendah, Sisa Kuota Terbanyak.
* **FR-REG-02 (Aturan Pendaftaran & Pemotongan Kuota via `SP_DaftarEvent`):**
  * Syarat mendaftar:
    1. User login dengan `role = 'participant'`.
    2. `events.status = 'published'` dan `NOW() <= events.registration_deadline`.
    3. Jika `events.target = 'khusus_unperba'`, maka `users.user_type` **wajib** `'mahasiswa_unperba'` (memiliki NIM).
    4. User belum memiliki pendaftaran aktif (`payment_status != 'expired'`) pada `event_id` yang sama (**1 Akun = 1 Tiket per Event**).
    5. `ticket_categories.remaining_quota > 0` (dikunci dengan `SELECT ... FOR UPDATE`).
  * Jika lolos:
    * `remaining_quota` dikurangi `1`.
    * Sistem membuat kode tiket unik `ticket_code` (format: `UNP-{EVENT_ID}-{RANDOM/SEQ}`, misal `UNP-04-8821`).
    * Jika `price = 0` (**Event Gratis**): `payment_status = 'paid'`, `payment_deadline = NULL`, dan **Link Grup WhatsApp (`wa_link`) langsung terbuka**.
    * Jika `price > 0` (**Event Berbayar**): `payment_status = 'unpaid'`, `payment_deadline = NOW() + INTERVAL 24 HOUR`.
* **FR-REG-03 (Unggah Bukti Pembayaran & Kedaluwarsa 24 Jam):**
  * Sebelum `payment_deadline` terlewati, peserta memilih metode pembayaran (`transfer` / `qris`) dan mengunggah foto bukti bayar (`proof_image`, JPG/PNG/WEBP, maks 2 MB).
  * Sistem menyimpan baris baru ke `payments` dengan `amount = ticket_categories.price` (diambil dari server, bukan input user) dan `status = 'pending'`, serta mengubah `registrations.payment_status = 'pending'`.
  * **Auto-Expire 24 Jam (`SP_ExpireUnpaidRegistrations`):** Jika `payment_status = 'unpaid'` dan `NOW() > payment_deadline`, status otomatis berubah menjadi `'expired'` dan `remaining_quota` dikembalikan `+1`. Peserta yang tiketnya sudah `expired` dapat mendaftar ulang selama kuota dan batas pendaftaran masih tersedia.
* **FR-REG-04 (Verifikasi Pembayaran oleh Admin via `SP_VerifikasiPembayaran`):**
  * Jika Admin memilih **Approve (`verified`)**: `payments.status = 'verified'`, `registrations.payment_status = 'paid'`, catat `verified_by` & `verified_at`. Link Grup WhatsApp otomatis terbuka di akun peserta.
  * Jika Admin memilih **Reject (`rejected`)**: Admin wajib mengisi `rejection_reason` (misal *"Foto bukti transfer buram / nominal kurang"*). `payments.status = 'rejected'`, `registrations.payment_status = 'rejected'`, dan `payment_deadline` diperpanjang `+12 jam` agar peserta dapat **mengunggah ulang bukti pembayaran yang benar** tanpa kehilangan kuota. (Jika Admin memilih *Batalkan & Lepas Kuota*, maka status menjadi `expired` dan kuota kembali `+1`).

### 3.4 Modul Kehadiran (Offline & Online) dan Sanggahan (Dispute)
* **FR-ATT-01 (Kehadiran Event Offline):**
  * Panitia dapat mencentang kehadiran peserta berstatus `payment_status = 'paid'` secara manual di dashboard, atau mengunggah **file CSV daftar hadir fisik** (kolom `ticket_code` atau `email` / `nim`).
  * Saat ditandai hadir, sistem melakukan `INSERT / UPDATE` ke tabel `attendances` dengan `method = 'offline_admin'`, `status = 'verified'`, `verified_by = admin_id`. Trigger otomatis mengubah `registrations.attendance_status = 'present'`.
* **FR-ATT-02 (Kehadiran Event Online):**
  * Saat event berstatus `ongoing` (atau `completed` sebelum sertifikat dipublish), peserta event `online` yang sudah `paid` dapat mengunggah foto bukti mengikuti acara (`proof_image`) di halaman tiketnya.
  * Sistem menyimpan ke `attendances` dengan `method = 'online_upload'`, `status = 'pending'` → Trigger mengubah `registrations.attendance_status = 'pending'`.
  * Panitia meninjau foto bukti di tab **Bukti Kehadiran Online**:
    * **Approve:** `attendances.status = 'verified'` → Trigger mengubah `registrations.attendance_status = 'present'`.
    * **Reject:** `attendances.status = 'rejected'` + catatan `notes` → Trigger mengubah `registrations.attendance_status = 'absent'` (peserta dapat mengunggah ulang bukti baru).
* **FR-ATT-03 (Sanggahan Kehadiran / Dispute — Khusus Peserta Tidak Hadir):**
  * Jika event sudah `ongoing` atau `completed` dan `registrations.attendance_status = 'absent'` (serta `payment_status = 'paid'`), peserta dapat menekan tombol **"Ajukan Sanggahan Kehadiran"**, mengisi alasan (`reason`) dan mengunggah foto bukti (`proof_image`).
  * Aturan Anti-Spam: Peserta tidak bisa mengirim sanggahan baru jika masih ada sanggahan berstatus `pending` pada `registration_id` tersebut.
  * Saat Panitia mengubah `disputes.status = 'approved'`, Trigger **`trg_dispute_approved`** otomatis menyisipkan/memperbarui baris di `attendances` (`method = 'dispute_approved'`, `status = 'verified'`, `verified_by = NEW.reviewed_by`), yang kemudian memicu sinkronisasi `registrations.attendance_status = 'present'`.

### 3.5 Modul Sertifikat & Feedback
* **FR-CERT-01 (Export Daftar Peserta Eligible — Pengganti GForm):**
  * Panitia dapat mengunduh file CSV langsung dari View **`v_peserta_eligible_sertifikat`** yang berisi: `ticket_code`, `certificate_name`, `nim` (kosong jika umum), `prodi`, `institution`, `email`, dan `phone_wa` khusus untuk peserta dengan `payment_status = 'paid'` dan `attendance_status = 'present'`.
* **FR-CERT-02 (Input Link G-Drive & Publikasi Sertifikat):**
  * Hanya dapat dilakukan jika `events.status = 'completed'`.
  * **Mode Gabungan (`batch`):** Panitia memilih `cert_type = 'batch'`, mengisi 1 URL Google Drive pada `events.cert_batch_link`, lalu menekan **Publish Sertifikat**.
  * **Mode Individu (`individual`):** Panitia memilih `cert_type = 'individual'`, lalu mengisi link G-Drive per peserta secara manual di tabel dashboard **atau** mengunggah file CSV berformat `ticket_code,drive_link` (diproses dalam **1 Database Transaction** — jika ada 1 `ticket_code` yang tidak ditemukan pada `event_id` tersebut, seluruh unggahan di-**ROLLBACK** disertai pesan baris yang error).
  * **Validasi Sebelum Publish:** Sistem menolak aksi *Publish* jika mode `batch` belum memiliki `cert_batch_link`, atau jika mode `individual` masih memiliki peserta `present` yang belum memiliki `drive_link` di tabel `certificates`.
* **FR-CERT-03 (Klaim Sertifikat oleh Peserta via `SP_KlaimSertifikat`):**
  * Tombol **"Klaim Sertifikat"** di halaman **Event Saya** dan **Sertifikat Saya** hanya aktif apabila ke-4 syarat terpenuhi:
    1. `events.status = 'completed'`
    2. `events.cert_publish_status = 'published'`
    3. `registrations.payment_status = 'paid'`
    4. `registrations.attendance_status = 'present'`
  * Saat diklik, sistem memanggil `CALL SP_KlaimSertifikat(registration_id)`, mencatat timestamp `claimed_at`, menampilkan kartu sertifikat digital berisi link Google Drive yang sesuai (`batch` atau `individual`), dan menyediakan tombol buka/unduh di tab baru.
* **FR-FB-01 (Kritik, Saran, & Pelaporan Kendala Sertifikat):**
  * Peserta dapat mengirim feedback pada event yang diikutinya dengan memilih `category` (`sertifikat`, `acara`, `pembayaran`, `lainnya`), `rating` (1–5 bintang), dan `message`.
  * Panitia/Admin memantau feedback melalui Kotak Masuk Dashboard (dengan tab khusus **Keluhan Sertifikat** yang ditenagai View `v_feedback_sertifikat`).

---

## 4. Spesifikasi Database & Pembuktian Normalisasi (Fokus Bobot 60%)

### 4.1 Pembuktian Normalisasi (Bahan Presentasi & Laporan TA DBMS)
1. **Bentuk Tidak Normal (UNF) → Bentuk Normal Pertama (1NF):**
   * *Masalah UNF:* Satu event memiliki banyak kategori tiket (VIP, Reguler) dan banyak metode pembayaran (BCA, DANA, QRIS) yang jika digabung dalam satu baris tabel `events` akan menghasilkan *repeating groups* / nilai multi-value.
   * *Solusi 1NF:* Memecah atribut bernilai banyak menjadi tabel terpisah dengan nilai atomik dan Primary Key unik: `ticket_categories` dan `payment_methods`.
2. **Bentuk Normal Pertama (1NF) → Bentuk Normal Kedua (2NF):**
   * *Syarat 2NF:* Memenuhi 1NF dan tidak ada *Partial Dependency* (ketergantungan sebagian pada Primary Key komposit).
   * *Solusi 2NF:* Seluruh 11 tabel menggunakan *Single-Column Surrogate Primary Key* (`id INT AUTO_INCREMENT PRIMARY KEY`), sementara atribut pendaftar (`name`, `nim`, `email`) dipisahkan di tabel `users` dan atribut acara dipisahkan di `events`, dihubungkan melalui tabel transaksi `registrations`.
3. **Bentuk Normal Kedua (2NF) → Bentuk Normal Ketiga (3NF):**
   * *Syarat 3NF:* Memenuhi 2NF dan tidak ada *Transitive Dependency* (atribut non-kunci bergantung pada atribut non-kunci lainnya).
   * *Bukti 3NF pada UNPERBA Event:*
     1. **Pemisahan Tabel Master `study_programs`:** Nama Program Studi dan Fakultas bergantung pada ID Prodi (`study_program_id -> name, faculty`), bukan langsung pada `users.id`. Dengan memisahkannya ke `study_programs`, tidak ada anomali ketik nama prodi.
     2. **Penghapusan `event_id` Redundan di `registrations`:** Karena `registrations` sudah memiliki `ticket_category_id`, dan `ticket_categories` memiliki `event_id` (`ticket_category_id -> event_id`), menyimpan `event_id` di `registrations` akan menimbulkan *transitive dependency*. Oleh karena itu, `event_id` dihapus dari `registrations`.
     3. **Pemisahan `certificates` Individu vs Konfigurasi Sertifikat Event:** Status publikasi sertifikat (`cert_publish_status`) dan tipe distribusi (`cert_type`) adalah atribut milik `event_id`, sehingga disimpan di `events`—bukan diulang-ulang di setiap baris tabel `certificates` peserta.

### 4.2 Kamus Data Lengkap (11 Tabel MySQL 8 / MariaDB)

#### 1. Tabel `study_programs` (Master 8 Prodi Resmi UNPERBA)
| Kolom | Tipe Data | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | `INT UNSIGNED` | `PK, AUTO_INCREMENT` | ID Program Studi |
| `code` | `VARCHAR(10)` | `NOT NULL, UNIQUE` | Kode singkat (misal `INF`, `AKT`, `MNJ`) |
| `name` | `VARCHAR(100)` | `NOT NULL, UNIQUE` | Nama resmi (Akuntansi, Manajemen, Hukum Bisnis, Agribisnis, Informatika, Teknik Mesin, Teknik Komputer, Teknik Industri) |
| `faculty` | `VARCHAR(100)` | `NOT NULL` | Fakultas (`Fakultas Ekonomi dan Bisnis` / `Fakultas Sains dan Teknik`) |

#### 2. Tabel `users`
| Kolom | Tipe Data | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | `INT UNSIGNED` | `PK, AUTO_INCREMENT` | ID Pengguna |
| `name` | `VARCHAR(120)` | `NOT NULL` | Nama lengkap pengguna |
| `email` | `VARCHAR(150)` | `NOT NULL, UNIQUE` | Email login |
| `password_hash` | `VARCHAR(255)` | `NOT NULL` | Hash password (`bcrypt`) |
| `role` | `ENUM('super_admin','organizer','participant')` | `NOT NULL, DEFAULT 'participant'` | Peran akses |
| `user_type` | `ENUM('mahasiswa_unperba','umum')` | `NOT NULL, DEFAULT 'umum'` | Tipe peserta |
| `nim` | `VARCHAR(8)` | `NULL, UNIQUE` | NIM 8 digit (contoh `02405024`), wajib jika `mahasiswa_unperba` |
| `study_program_id` | `INT UNSIGNED` | `NULL, FK -> study_programs(id) ON DELETE SET NULL` | Wajib jika `mahasiswa_unperba` |
| `organization_name` | `VARCHAR(120)` | `NULL` | Nama UKM/HIMA/Unit khusus akun `organizer` |
| `institution` | `VARCHAR(150)` | `NOT NULL` | `'Universitas Perwira Purbalingga'` atau instansi asal peserta umum |
| `phone_wa` | `VARCHAR(20)` | `NOT NULL` | Nomor WhatsApp aktif |
| `is_active` | `TINYINT(1)` | `NOT NULL, DEFAULT 1` | Status aktif akun |
| `created_at` | `DATETIME` | `NOT NULL, DEFAULT CURRENT_TIMESTAMP` | Waktu pembuatan akun |

#### 3. Tabel `events`
| Kolom | Tipe Data | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | `INT UNSIGNED` | `PK, AUTO_INCREMENT` | ID Event |
| `created_by` | `INT UNSIGNED` | `NOT NULL, FK -> users(id) ON DELETE RESTRICT` | Pembuat event (`super_admin` / `organizer`) |
| `title` | `VARCHAR(200)` | `NOT NULL` | Judul event |
| `description` | `TEXT` | `NOT NULL` | Deskripsi lengkap acara |
| `benefits` | `TEXT` | `NOT NULL` | Daftar benefit (E-Sertifikat, Ilmu, Relasi, Snack, dll.) |
| `banner_image` | `VARCHAR(255)` | `NULL` | Path gambar poster/banner |
| `type` | `ENUM('online','offline')` | `NOT NULL` | Mode pelaksanaan |
| `target` | `ENUM('umum','khusus_unperba')` | `NOT NULL, DEFAULT 'umum'` | Sasaran peserta |
| `start_date` | `DATETIME` | `NOT NULL` | Waktu mulai acara |
| `end_date` | `DATETIME` | `NOT NULL` | Waktu selesai acara |
| `registration_deadline` | `DATETIME` | `NOT NULL` | Batas akhir pendaftaran |
| `location` | `VARCHAR(255)` | `NOT NULL` | Lokasi gedung atau informasi ruang meeting |
| `wa_link` | `VARCHAR(255)` | `NOT NULL` | Link undangan Grup WhatsApp peserta |
| `status` | `ENUM('draft','published','ongoing','completed','cancelled')` | `NOT NULL, DEFAULT 'draft'` | Status siklus event |
| `cert_type` | `ENUM('individual','batch')` | `NOT NULL, DEFAULT 'batch'` | Mode pembagian sertifikat |
| `cert_batch_link` | `VARCHAR(500)` | `NULL` | Link folder G-Drive jika mode `batch` |
| `cert_publish_status` | `ENUM('hidden','published')` | `NOT NULL, DEFAULT 'hidden'` | Status publikasi klaim sertifikat |
| `created_at` | `DATETIME` | `NOT NULL, DEFAULT CURRENT_TIMESTAMP` | Waktu event dibuat |

#### 4. Tabel `ticket_categories`
| Kolom | Tipe Data | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | `INT UNSIGNED` | `PK, AUTO_INCREMENT` | ID Kategori Tiket |
| `event_id` | `INT UNSIGNED` | `NOT NULL, FK -> events(id) ON DELETE CASCADE` | Relasi ke event |
| `name` | `VARCHAR(100)` | `NOT NULL` | Nama tiket (Reguler / VIP / Mahasiswa) |
| `price` | `DECIMAL(12,2)` | `NOT NULL, DEFAULT 0.00, CHECK (price >= 0)` | Harga tiket (`0` = Gratis) |
| `quota` | `INT` | `NOT NULL, CHECK (quota > 0)` | Kuota awal |
| `remaining_quota` | `INT` | `NOT NULL, CHECK (remaining_quota >= 0 AND remaining_quota <= quota)` | Sisa kuota tersedia |

#### 5. Tabel `payment_methods`
| Kolom | Tipe Data | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | `INT UNSIGNED` | `PK, AUTO_INCREMENT` | ID Metode Pembayaran |
| `event_id` | `INT UNSIGNED` | `NOT NULL, FK -> events(id) ON DELETE CASCADE` | Relasi ke event |
| `method_type` | `ENUM('transfer','qris')` | `NOT NULL` | Jenis pembayaran manual |
| `provider_name` | `VARCHAR(80)` | `NOT NULL` | Nama Bank / E-Wallet / QRIS |
| `account_number` | `VARCHAR(50)` | `NULL` | Nomor rekening/HP (wajib jika `transfer`) |
| `account_name` | `VARCHAR(120)` | `NULL` | Atas nama rekening (wajib jika `transfer`) |
| `qris_image` | `VARCHAR(255)` | `NULL` | Path gambar QRIS (wajib jika `qris`) |
| `is_active` | `TINYINT(1)` | `NOT NULL, DEFAULT 1` | Status aktif metode bayar |

#### 6. Tabel `registrations`
| Kolom | Tipe Data | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | `INT UNSIGNED` | `PK, AUTO_INCREMENT` | ID Registrasi |
| `user_id` | `INT UNSIGNED` | `NOT NULL, FK -> users(id) ON DELETE RESTRICT` | Peserta yang mendaftar |
| `ticket_category_id` | `INT UNSIGNED` | `NOT NULL, FK -> ticket_categories(id) ON DELETE RESTRICT` | Kategori tiket yang dipilih |
| `ticket_code` | `VARCHAR(30)` | `NOT NULL, UNIQUE` | Kode unik tiket (`UNP-...`) |
| `certificate_name` | `VARCHAR(150)` | `NOT NULL` | Nama lengkap untuk dicetak di sertifikat |
| `payment_status` | `ENUM('unpaid','pending','paid','rejected','expired')` | `NOT NULL` | Status pembayaran tiket |
| `payment_deadline` | `DATETIME` | `NULL` | Batas bayar (`registered_at + 24 jam` untuk tiket berbayar) |
| `attendance_status` | `ENUM('absent','pending','present')` | `NOT NULL, DEFAULT 'absent'` | Status kehadiran (disinkronkan oleh Trigger) |
| `registered_at` | `DATETIME` | `NOT NULL, DEFAULT CURRENT_TIMESTAMP` | Waktu pendaftaran |

#### 7. Tabel `payments`
| Kolom | Tipe Data | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | `INT UNSIGNED` | `PK, AUTO_INCREMENT` | ID Bukti Pembayaran |
| `registration_id` | `INT UNSIGNED` | `NOT NULL, FK -> registrations(id) ON DELETE CASCADE` | Relasi ke registrasi (1-to-Many untuk riwayat upload ulang) |
| `payment_method_id` | `INT UNSIGNED` | `NOT NULL, FK -> payment_methods(id) ON DELETE RESTRICT` | Metode bayar yang dipilih |
| `amount` | `DECIMAL(12,2)` | `NOT NULL` | Nominal tagihan sesuai harga tiket |
| `proof_image` | `VARCHAR(255)` | `NOT NULL` | Path foto bukti transfer |
| `status` | `ENUM('pending','verified','rejected')` | `NOT NULL, DEFAULT 'pending'` | Status verifikasi bukti |
| `rejection_reason` | `TEXT` | `NULL` | Alasan penolakan (wajib jika `rejected`) |
| `verified_by` | `INT UNSIGNED` | `NULL, FK -> users(id) ON DELETE SET NULL` | Admin/Panitia yang memverifikasi |
| `verified_at` | `DATETIME` | `NULL` | Waktu diverifikasi |
| `created_at` | `DATETIME` | `NOT NULL, DEFAULT CURRENT_TIMESTAMP` | Waktu unggah bukti |

#### 8. Tabel `attendances`
| Kolom | Tipe Data | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | `INT UNSIGNED` | `PK, AUTO_INCREMENT` | ID Kehadiran |
| `registration_id` | `INT UNSIGNED` | `NOT NULL, UNIQUE, FK -> registrations(id) ON DELETE CASCADE` | 1-to-1 dengan `registrations` |
| `method` | `ENUM('offline_admin','online_upload','dispute_approved')` | `NOT NULL` | Sumber pencatatan kehadiran |
| `proof_image` | `VARCHAR(255)` | `NULL` | Path foto bukti hadir (wajib jika `online_upload`) |
| `status` | `ENUM('pending','verified','rejected')` | `NOT NULL` | Status verifikasi kehadiran |
| `notes` | `TEXT` | `NULL` | Catatan admin (misal alasan bukti online ditolak) |
| `verified_by` | `INT UNSIGNED` | `NULL, FK -> users(id) ON DELETE SET NULL` | Admin/Panitia yang memverifikasi |
| `check_in_time` | `DATETIME` | `NOT NULL, DEFAULT CURRENT_TIMESTAMP` | Waktu presensi dicatat/diverifikasi |

#### 9. Tabel `disputes`
| Kolom | Tipe Data | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | `INT UNSIGNED` | `PK, AUTO_INCREMENT` | ID Sanggahan |
| `registration_id` | `INT UNSIGNED` | `NOT NULL, FK -> registrations(id) ON DELETE CASCADE` | Registrasi yang menyanggah |
| `reason` | `TEXT` | `NOT NULL` | Kronologi/alasan sanggahan peserta |
| `proof_image` | `VARCHAR(255)` | `NOT NULL` | Foto bukti kehadiran fisik / dokumentasi |
| `status` | `ENUM('pending','approved','rejected')` | `NOT NULL, DEFAULT 'pending'` | Status keputusan sanggahan |
| `admin_note` | `TEXT` | `NULL` | Tanggapan admin atas sanggahan |
| `reviewed_by` | `INT UNSIGNED` | `NULL, FK -> users(id) ON DELETE SET NULL` | Admin yang memutuskan (dipakai oleh Trigger `trg_dispute_approved`) |
| `created_at` | `DATETIME` | `NOT NULL, DEFAULT CURRENT_TIMESTAMP` | Waktu sanggahan diajukan |
| `reviewed_at` | `DATETIME` | `NULL` | Waktu sanggahan diputuskan |

#### 10. Tabel `certificates`
| Kolom | Tipe Data | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | `INT UNSIGNED` | `PK, AUTO_INCREMENT` | ID Sertifikat Individu |
| `registration_id` | `INT UNSIGNED` | `NOT NULL, UNIQUE, FK -> registrations(id) ON DELETE CASCADE` | 1-to-1 dengan registrasi peserta |
| `drive_link` | `VARCHAR(500)` | `NULL` | Link Google Drive individu (diisi jika `cert_type = 'individual'`) |
| `claimed_at` | `DATETIME` | `NULL` | Waktu pertama kali peserta mengklaim sertifikat |

#### 11. Tabel `feedbacks`
| Kolom | Tipe Data | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | `INT UNSIGNED` | `PK, AUTO_INCREMENT` | ID Feedback |
| `user_id` | `INT UNSIGNED` | `NOT NULL, FK -> users(id) ON DELETE CASCADE` | Pengirim feedback |
| `event_id` | `INT UNSIGNED` | `NOT NULL, FK -> events(id) ON DELETE CASCADE` | Event yang dinilai |
| `category` | `ENUM('sertifikat','acara','pembayaran','lainnya')` | `NOT NULL` | Kategori pesan |
| `rating` | `TINYINT UNSIGNED` | `NOT NULL, DEFAULT 5, CHECK (rating BETWEEN 1 AND 5)` | Rating bintang 1–5 |
| `message` | `TEXT` | `NOT NULL` | Isi evaluasi atau laporan kendala |
| `created_at` | `DATETIME` | `NOT NULL, DEFAULT CURRENT_TIMESTAMP` | Waktu dikirim |

---

### 4.3 Kontrak Teknis Fitur Lanjutan DBMS (Stored Procedure, Transaction, Trigger, View)

#### A. Stored Procedures & Transactions
1. **`SP_DaftarEvent(IN p_user_id INT, IN p_ticket_category_id INT, IN p_certificate_name VARCHAR(150), OUT p_registration_id INT, OUT p_ticket_code VARCHAR(30))`**
   * Membuka `START TRANSACTION` dengan `DECLARE EXIT HANDLER FOR SQLEXCEPTION BEGIN ROLLBACK; RESIGNAL; END;`.
   * Mengambil & mengunci baris `ticket_categories` + `events` (`SELECT ... FOR UPDATE`).
   * Validasi:
     * Jika `events.status != 'published'` atau `NOW() > events.registration_deadline` → `SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Pendaftaran event sudah ditutup'`.
     * Jika `events.target = 'khusus_unperba'` dan `user_type != 'mahasiswa_unperba'` → `SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Event ini khusus untuk Mahasiswa Universitas Perwira Purbalingga'`.
     * Jika user sudah terdaftar aktif (`payment_status != 'expired'`) di `event_id` tersebut → `SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Anda sudah terdaftar pada event ini'`.
     * Jika `remaining_quota <= 0` → `SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Kuota kategori tiket ini sudah habis'`.
   * Update `ticket_categories SET remaining_quota = remaining_quota - 1`.
   * Insert ke `registrations` (`payment_status = IF(price = 0, 'paid', 'unpaid')`, `payment_deadline = IF(price = 0, NULL, DATE_ADD(NOW(), INTERVAL 24 HOUR))`).
   * `COMMIT`.
2. **`SP_VerifikasiPembayaran(IN p_payment_id INT, IN p_admin_id INT, IN p_decision ENUM('verified','rejected'), IN p_reason TEXT)`**
   * Membuka `START TRANSACTION`.
   * Mengunci baris `payments` dan `registrations` (`FOR UPDATE`).
   * Jika `p_decision = 'verified'`:
     * Update `payments SET status = 'verified', verified_by = p_admin_id, verified_at = NOW()`.
     * Update `registrations SET payment_status = 'paid', payment_deadline = NULL`.
   * Jika `p_decision = 'rejected'`:
     * Update `payments SET status = 'rejected', rejection_reason = p_reason, verified_by = p_admin_id, verified_at = NOW()`.
     * Update `registrations SET payment_status = 'rejected', payment_deadline = DATE_ADD(NOW(), INTERVAL 12 HOUR)`.
   * `COMMIT`.
3. **`SP_ExpireUnpaidRegistrations(OUT p_expired_count INT)`**
   * Membuka `START TRANSACTION`.
   * Mengembalikan `remaining_quota` pada `ticket_categories` sejumlah registrasi `unpaid` yang telah melewati `payment_deadline < NOW()`, lalu mengubah `registrations.payment_status = 'expired'`.
   * `COMMIT`.
4. **`SP_KlaimSertifikat(IN p_registration_id INT, IN p_user_id INT, OUT p_drive_link VARCHAR(500))`**
   * Mengecek kepemilikan (`registrations.user_id = p_user_id`), `events.status = 'completed'`, `events.cert_publish_status = 'published'`, `registrations.payment_status = 'paid'`, dan `registrations.attendance_status = 'present'`.
   * Jika tidak memenuhi syarat → `SIGNAL SQLSTATE '45000'` dengan alasan spesifik.
   * Jika `events.cert_type = 'batch'` → ambil `events.cert_batch_link` dan catat `claimed_at` di `certificates` (`INSERT ... ON DUPLICATE KEY UPDATE claimed_at = COALESCE(claimed_at, NOW())`).
   * Jika `events.cert_type = 'individual'` → ambil `certificates.drive_link` dan update `claimed_at = COALESCE(claimed_at, NOW())`.

#### B. Triggers
1. **`trg_sync_attendance_insert` (`AFTER INSERT ON attendances`):**
   * Jika `NEW.status = 'verified'` → `UPDATE registrations SET attendance_status = 'present' WHERE id = NEW.registration_id`.
   * Jika `NEW.status = 'pending'` → `UPDATE registrations SET attendance_status = 'pending' WHERE id = NEW.registration_id`.
   * Jika `NEW.status = 'rejected'` → `UPDATE registrations SET attendance_status = 'absent' WHERE id = NEW.registration_id`.
2. **`trg_sync_attendance_update` (`AFTER UPDATE ON attendances`):**
   * Logika sinkronisasi yang sama setiap kali status pada `attendances` diperbarui oleh admin.
3. **`trg_dispute_approved` (`AFTER UPDATE ON disputes`):**
   * Jika `NEW.status = 'approved'` dan `OLD.status != 'approved'`, otomatis mengeksekusi:
     ```sql
     INSERT INTO attendances (registration_id, method, proof_image, status, notes, verified_by, check_in_time)
     VALUES (NEW.registration_id, 'dispute_approved', NEW.proof_image, 'verified', CONCAT('Disetujui melalui sanggahan #', NEW.id), NEW.reviewed_by, NOW())
     ON DUPLICATE KEY UPDATE
       method = 'dispute_approved',
       status = 'verified',
       verified_by = NEW.reviewed_by,
       check_in_time = NOW();
     ```
     *(Yang secara berantai otomatis memicu `trg_sync_attendance_insert` / `update` sehingga `registrations.attendance_status` berubah menjadi `'present'`!).*

#### C. Views
1. **`v_laporan_pendapatan`**: Menampilkan `event_id`, `title`, `created_by`, `organizer_name`, total pendaftar, total tiket `paid`, dan `SUM(amount)` dari `payments` berstatus `verified`.
2. **`v_peserta_belum_bayar`**: Menampilkan daftar pendaftar dengan `payment_status IN ('unpaid','pending','rejected')`, lengkap dengan `name`, `nim`, `phone_wa`, `ticket_code`, `category_name`, `price`, `payment_status`, `payment_deadline`, dan sisa menit menuju kedaluwarsa.
3. **`v_peserta_eligible_sertifikat`**: Menampilkan `event_id`, `event_title`, `registration_id`, `ticket_code`, `certificate_name`, `nim`, `prodi_name`, `institution`, `email`, `phone_wa`, dan `individual_drive_link` khusus untuk peserta dengan `payment_status = 'paid'` dan `attendance_status = 'present'`.
4. **`v_feedback_sertifikat`**: Menampilkan daftar pesan dari tabel `feedbacks` dengan `category = 'sertifikat'`, di-join dengan data `users` (`name`, `nim`, `phone_wa`, `email`) dan `events` (`title`, `created_by`).

---

## 5. Peta Halaman (Sitemap) & Kontrak Endpoint API

### 5.1 Struktur Halaman Next.js (App Router)
* **Publik & Auth:**
  * `/` — Landing Page UNPERBA Event (Hero Emerald Liquid Glass, Highlight Event Terbaru, Statistik Kampus)
  * `/login` — Halaman Login (Split-screen ala SIAKAD UNPERBA)
  * `/register` — Halaman Registrasi Peserta (Toggle `Mahasiswa UNPERBA` [NIM 8 digit + 8 Prodi] vs `Umum`)
* **Portal Peserta (`/dashboard/...` atau route terproteksi):**
  * `/dashboard` — Dashboard Peserta (Statistik, Notifikasi, Event Terdekat, Sertifikat Siap Klaim)
  * `/events` — Jelajah & Cari Event (Filter & Sort)
  * `/events/[id]` — Detail Event, Benefit, & Form Pendaftaran (`SP_DaftarEvent`)
  * `/my-events` — Daftar Tiket Saya (*4-Step Progress Tracker*, Countdown 24 Jam, Link Grup WA)
  * `/my-events/[registrationId]` — Detail Tiket: Upload Bukti Bayar (Transfer/QRIS), Upload Bukti Hadir Online, Form Ajukan Sanggahan Offline, Form Evaluasi/Feedback, & Klaim Sertifikat
  * `/my-certificates` — Portofolio & Klaim Sertifikat Saya (`SP_KlaimSertifikat`)
  * `/profile` — Edit Profil Peserta
* **Portal Admin Pusat & Panitia UKM (`/admin/...`):**
  * `/admin` — Dashboard Statistik Admin/Panitia & Ringkasan `v_laporan_pendapatan`
  * `/admin/organizers` — **(Khusus `super_admin`)** Manajemen Akun Panitia / UKM
  * `/admin/events` — Daftar Event & Kontrol Status (`draft`/`published`/`ongoing`/`completed`)
  * `/admin/events/new` & `/admin/events/[id]/edit` — Form Buat/Edit Event, Kategori Tiket, & Metode Pembayaran Manual
  * `/admin/payments` — Antrean Verifikasi Pembayaran & Monitoring `v_peserta_belum_bayar`
  * `/admin/attendances` — Kelola Kehadiran 3-Tab (*Offline Checklist & Import CSV*, *Verifikasi Bukti Online*, *Verifikasi Sanggahan/Dispute*)
  * `/admin/certificates` — Export CSV `v_peserta_eligible_sertifikat`, Input/Import CSV Link G-Drive (Transaction), & Publish Sertifikat
  * `/admin/reports` — Detail Laporan Pendapatan & Kotak Masuk Feedback (`v_feedback_sertifikat`)

### 5.2 Daftar Endpoint API Utama
* `POST /api/auth/register` | `POST /api/auth/login` | `POST /api/auth/logout`
* `GET/PUT /api/profile`
* `GET/POST /api/admin/organizers` | `PATCH /api/admin/organizers/[id]`
* `GET/POST /api/events` | `GET/PUT/PATCH /api/events/[id]`
* `POST /api/registrations` *(menjalankan `CALL SP_DaftarEvent` + terlebih dahulu memicu `CALL SP_ExpireUnpaidRegistrations`)*
* `POST /api/payments/upload` *(unggah bukti bayar via `lib/storage.ts`)*
* `POST /api/admin/payments/[id]/verify` *(menjalankan `CALL SP_VerifikasiPembayaran`)*
* `POST /api/attendances/online-proof` *(peserta unggah bukti hadir online)*
* `POST /api/admin/attendances/offline` *(centang manual / import CSV daftar hadir fisik dalam Transaction)*
* `POST /api/admin/attendances/[id]/verify` *(verifikasi bukti hadir online)*
* `POST /api/disputes` *(peserta ajukan sanggahan)* | `POST /api/admin/disputes/[id]/review` *(memicu Trigger `trg_dispute_approved`)*
* `GET /api/admin/certificates/export-eligible` *(ekspor CSV dari `v_peserta_eligible_sertifikat`)*
* `POST /api/admin/certificates/import-individual` *(import CSV `ticket_code,drive_link` dalam 1 Transaction; rollback jika ada 1 kode tidak valid)*
* `POST /api/admin/certificates/publish` *(validasi kelengkapan link & ubah `cert_publish_status = 'published'`)*
* `POST /api/certificates/claim` *(menjalankan `CALL SP_KlaimSertifikat`)*
* `GET/POST /api/feedbacks`

---

## 6. Kebutuhan Non-Fungsional (Keamanan, Storage, & Performa)

1. **Keamanan:**
   * Password di-hash menggunakan `bcryptjs`.
   * Session autentikasi berbasis HTTP-Only Cookie JWT.
   *Seluruh query SQL menggunakan **Parameterized Queries / Prepared Statements** pada `mysql2/promise` untuk mencegah SQL Injection.
2. **Abstraksi File Upload (`lib/storage.ts`):**
   * Validasi ekstensi (`jpg, jpeg, png, webp` untuk gambar; `csv` untuk import data) dan ukuran maksimal `2 MB`.
   * Secara default menyimpan ke `public/uploads/{banners|qris|payments|attendances|disputes}/` dengan nama file unik, dan siap dialihkan ke Cloud Storage saat deploy.
3. **Performa UI Liquid Glass:**
   * Mengikuti aturan **3-Tier Selective Liquid Glass** pada [DESIGN_SYSTEM_UNPERBA_EVENT.md](./DESIGN_SYSTEM_UNPERBA_EVENT.md) agar animasi dan scroll tetap stabil di 60 FPS.

---

## 7. Skenario Pengujian & Checklist Demo Sidang Dosen DBMS

Berikut 6 skenario wajib yang akan diuji dan disiapkan untuk didemokan langsung di depan dosen penguji:

| Kode Uji | Komponen DBMS | Skenario Demo di Depan Dosen | Hasil yang Diharapkan |
| :--- | :--- | :--- | :--- |
| **TC-DBMS-01** | **Normalisasi 3NF & Master Prodi** | Tunjukkan relasi `study_programs` → `users` dan validasi pendaftaran event `khusus_unperba` oleh akun `umum` vs `mahasiswa_unperba` (NIM `02405024`). | Akun `umum` ditolak oleh `SP_DaftarEvent`; akun mahasiswa UNPERBA berhasil dan angka `0` depan NIM tetap utuh. |
| **TC-DBMS-02** | **Transaction & Row Locking (`SP_DaftarEvent`)** | Buat kategori tiket dengan `remaining_quota = 1`. Daftar dengan 2 akun berurutan. | Pendaftar ke-1 berhasil (`remaining_quota` jadi `0`); pendaftar ke-2 otomatis di-**ROLLBACK** dengan pesan kuota habis (tidak pernah minus). |
| **TC-DBMS-03** | **Transaction Verifikasi & Auto-Expire 24 Jam** | Simulasikan `SP_VerifikasiPembayaran` (Approve/Reject) dan `SP_ExpireUnpaidRegistrations` pada tiket yang melewati `payment_deadline`. | Saat `expired`, kuota otomatis bertambah kembali `+1` secara atomik. |
| **TC-DBMS-04** | **Trigger Berantai (`trg_dispute_approved` → `trg_sync_attendance`)** | Peserta offline berstatus `absent` mengajukan sanggahan → Admin klik **Approve** pada sanggahan. | Tanpa query update manual ke tabel `registrations`, trigger otomatis mengisi tabel `attendances` **dan** mengubah `registrations.attendance_status` menjadi `'present'`. |
| **TC-DBMS-05** | **Transaction Rollback Import CSV Sertifikat** | Admin mengunggah CSV berisi 5 baris `ticket_code,drive_link`, di mana baris ke-4 sengaja diisi `ticket_code` palsu (`UNP-SALAH`). | Seluruh 5 baris dibatalkan (**ROLLBACK**), tidak ada data setengah masuk di tabel `certificates`. |
| **TC-DBMS-06** | **Stored Procedure Klaim & 4 Database Views** | Jalankan `SP_KlaimSertifikat` serta tampilkan hasil query `v_laporan_pendapatan`, `v_peserta_belum_bayar`, `v_peserta_eligible_sertifikat` (Export CSV ber-NIM), dan `v_feedback_sertifikat`. | Seluruh View menampilkan rekap real-time dan peserta yang memenuhi 4 syarat berhasil mendapatkan link Google Drive sertifikatnya. |
