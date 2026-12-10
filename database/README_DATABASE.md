# 🗄️ PANDUAN DATABASE & CHEAT SHEET DEMO SIDANG DBMS (UNPERBA EVENT)

Database **`unperba_event`** telah terpasang dan teruji otomatis di **XAMPP MariaDB (`10.11.16-MariaDB`)** dengan user `root` (tanpa password).

---

## 1. Struktur File SQL di Folder `database/`

1. **[01_schema_and_objects.sql](./01_schema_and_objects.sql)**
   * Membuat database `unperba_event`
   * Membuat **11 Tabel (3NF)** dengan Foreign Key, Unique Constraint, & Check Constraint
   * Membuat **3 Trigger** (`trg_sync_attendance_insert`, `trg_sync_attendance_update`, `trg_dispute_approved`)
   * Membuat **5 Stored Procedure ber-Transaction** (`SP_DaftarEvent`, `SP_VerifikasiPembayaran`, `SP_ExpireUnpaidRegistrations`, `SP_InputSertifikatIndividu`, `SP_KlaimSertifikat`)
   * Membuat **4 View** (`v_laporan_pendapatan`, `v_peserta_belum_bayar`, `v_peserta_eligible_sertifikat`, `v_feedback_sertifikat`)
2. **[02_seed_data.sql](./02_seed_data.sql)**
   * Mengisi **8 Program Studi Resmi UNPERBA**, **9 Akun Demo**, **4 Event Kampus**, Kategori Tiket, Metode Pembayaran Manual (Transfer & QRIS), Registrasi, Pembayaran, Kehadiran, Sanggahan, Sertifikat, dan Feedback.
3. **[03_test_scenarios.sql](./03_test_scenarios.sql)**
   * Skrip pengujian otomatis 6 skenario penilaian DBMS (`TC-DBMS-01` s/d `TC-DBMS-06`).

---

## 2. Daftar Akun Demo (Password Semua Akun: `password123`)

| Role | Nama / Organisasi | Email Login | NIM / Tipe |
| :--- | :--- | :--- | :--- |
| **`super_admin`** | Admin Pusat Kemahasiswaan UNPERBA | `admin@unperba.ac.id` | Admin Pusat |
| **`organizer`** | Panitia HMIF UNPERBA | `hmif@unperba.ac.id` | HIMA Informatika |
| **`organizer`** | Panitia BEM UNPERBA | `bem@unperba.ac.id` | BEM Kampus |
| **`participant`** | Putra Ari Satria (Informatika) | `putra.ari@student.unperba.ac.id` | `02405024` (`mahasiswa_unperba`) |
| **`participant`** | Nadia Putri Lestari (Akuntansi) | `nadia.putri@gmail.com` | `02401011` (`mahasiswa_unperba`) |
| **`participant`** | Rizky Pratama Wijaya (Manajemen) | `rizky.wijaya@gmail.com` | `02402018` (`mahasiswa_unperba`) |
| **`participant`** | Dimas Arya Saputra (Teknik Komputer) | `dimas.arya@gmail.com` | `02407009` (`mahasiswa_unperba`) |
| **`participant`** | Budi Santoso | `budi.santoso@gmail.com` | Peserta `umum` |
| **`participant`** | Siti Rahmawati | `siti.rahma@gmail.com` | Peserta `umum` |

---

## 3. Cara Reset Database Kapan Saja (Jika Habis Coba-Coba)

Jalankan perintah berikut di PowerShell / Terminal:
```powershell
& "C:\xampp\mysql\bin\mysql.exe" -u root --default-character-set=utf8mb4 -e "SOURCE c:/Users/Kazael Shirogane/TA DBMS/database/01_schema_and_objects.sql; SOURCE c:/Users/Kazael Shirogane/TA DBMS/database/02_seed_data.sql;"
```

---

## 4. Cheat Sheet Query untuk Demo Langsung di Depan Dosen (phpMyAdmin / SQL Tab)

### A. Tunjukkan Ke-4 View
```sql
SELECT * FROM v_laporan_pendapatan;
SELECT * FROM v_peserta_belum_bayar;
SELECT * FROM v_peserta_eligible_sertifikat;
SELECT * FROM v_feedback_sertifikat;
```

### B. Demo Validasi Khusus Mahasiswa UNPERBA (Ditolak & Rollback jika Akun Umum)
```sql
-- User #8 (Budi Santoso - Umum) mencoba daftar Event #4 (Tiket #6 - Khusus Mahasiswa UNPERBA)
-- Hasil: ERROR 1644 (45000): Event ini khusus untuk Mahasiswa Universitas Perwira Purbalingga (UNPERBA).
CALL SP_DaftarEvent(8, 6, 'Budi Santoso', @reg_id, @ticket_code);
```

### C. Demo Trigger Berantai Sanggahan Kehadiran (`disputes` → `attendances` → `registrations`)
```sql
-- Dispute #2 milik Dimas Arya (registration_id = 7) saat ini masih 'pending' dan attendance_status = 'absent'
SELECT id, ticket_code, certificate_name, attendance_status FROM registrations WHERE id = 7;

-- Admin menyetujui Dispute #2:
UPDATE disputes
   SET status = 'approved',
       admin_note = 'Terbukti hadir berdasarkan foto dokumentasi di Aula UNPERBA',
       reviewed_by = 3,
       reviewed_at = NOW()
 WHERE id = 2;

-- Cek kembali: otomatis tercatat di attendances DAN registrations.attendance_status berubah jadi 'present'!
SELECT id, ticket_code, certificate_name, attendance_status FROM registrations WHERE id = 7;
SELECT * FROM attendances WHERE registration_id = 7;
```
