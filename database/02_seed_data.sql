-- ============================================================================
-- UNPERBA EVENT - SEED DATA (v1.0)
-- Berisi: 8 Prodi Resmi UNPERBA, 9 Akun Demo (3 Role), 4 Event Kampus,
-- Kategori Tiket, Metode Pembayaran Manual (Transfer & QRIS), Registrasi,
-- Pembayaran, Kehadiran, Sanggahan (Dispute), Sertifikat, dan Feedback.
-- Password seluruh akun demo: password123
-- ============================================================================

USE unperba_event;

-- 1. Seed 8 Program Studi Resmi Universitas Perwira Purbalingga (UNPERBA)
INSERT INTO study_programs (id, code, name, faculty) VALUES
  (1, 'AKT', 'Akuntansi',       'Fakultas Ekonomi dan Bisnis'),
  (2, 'MNJ', 'Manajemen',       'Fakultas Ekonomi dan Bisnis'),
  (3, 'HKB', 'Hukum Bisnis',    'Fakultas Ekonomi dan Bisnis'),
  (4, 'AGR', 'Agribisnis',      'Fakultas Sains dan Teknik'),
  (5, 'INF', 'Informatika',     'Fakultas Sains dan Teknik'),
  (6, 'TMS', 'Teknik Mesin',    'Fakultas Sains dan Teknik'),
  (7, 'TKP', 'Teknik Komputer', 'Fakultas Sains dan Teknik'),
  (8, 'TIN', 'Teknik Industri', 'Fakultas Sains dan Teknik');

-- 2. Seed Users (Password semua akun: password123)
-- Hash bcrypt untuk 'password123': $2a$12$ZQFBLBV8HFhrQVAd/4uoOuBmUPXqr31ARabQVttgIHkj51yU4Fxza
INSERT INTO users (
  id, name, email, password_hash, role, user_type,
  nim, study_program_id, organization_name, institution, phone_wa, is_active
) VALUES
  -- Admin Pusat UNPERBA
  (1, 'Admin Pusat Kemahasiswaan UNPERBA', 'admin@unperba.ac.id',
      '$2a$12$ZQFBLBV8HFhrQVAd/4uoOuBmUPXqr31ARabQVttgIHkj51yU4Fxza',
      'super_admin', 'umum', NULL, NULL, 'Kemahasiswaan & Humas UNPERBA',
      'Universitas Perwira Purbalingga', '081227001001', 1),

  -- Akun Panitia / UKM / HIMA (Role: organizer)
  (2, 'Panitia HMIF UNPERBA', 'hmif@unperba.ac.id',
      '$2a$12$ZQFBLBV8HFhrQVAd/4uoOuBmUPXqr31ARabQVttgIHkj51yU4Fxza',
      'organizer', 'umum', NULL, 5, 'HMIF (Himpunan Mahasiswa Informatika) UNPERBA',
      'Universitas Perwira Purbalingga', '081227001002', 1),

  (3, 'Panitia BEM UNPERBA', 'bem@unperba.ac.id',
      '$2a$12$ZQFBLBV8HFhrQVAd/4uoOuBmUPXqr31ARabQVttgIHkj51yU4Fxza',
      'organizer', 'umum', NULL, NULL, 'BEM Universitas Perwira Purbalingga',
      'Universitas Perwira Purbalingga', '081227001003', 1),

  -- Akun Peserta: Mahasiswa UNPERBA (dengan NIM 8 digit leading zero)
  (4, 'Putra Ari Satria', 'putra.ari@student.unperba.ac.id',
      '$2a$12$ZQFBLBV8HFhrQVAd/4uoOuBmUPXqr31ARabQVttgIHkj51yU4Fxza',
      'participant', 'mahasiswa_unperba', '02405024', 5, NULL,
      'Universitas Perwira Purbalingga', '085726110024', 1),

  (5, 'Nadia Putri Lestari', 'nadia.putri@gmail.com',
      '$2a$12$ZQFBLBV8HFhrQVAd/4uoOuBmUPXqr31ARabQVttgIHkj51yU4Fxza',
      'participant', 'mahasiswa_unperba', '02401011', 1, NULL,
      'Universitas Perwira Purbalingga', '085726110011', 1),

  (6, 'Rizky Pratama Wijaya', 'rizky.wijaya@gmail.com',
      '$2a$12$ZQFBLBV8HFhrQVAd/4uoOuBmUPXqr31ARabQVttgIHkj51yU4Fxza',
      'participant', 'mahasiswa_unperba', '02402018', 2, NULL,
      'Universitas Perwira Purbalingga', '085726110018', 1),

  (7, 'Dimas Arya Saputra', 'dimas.arya@gmail.com',
      '$2a$12$ZQFBLBV8HFhrQVAd/4uoOuBmUPXqr31ARabQVttgIHkj51yU4Fxza',
      'participant', 'mahasiswa_unperba', '02407009', 7, NULL,
      'Universitas Perwira Purbalingga', '085726110009', 1),

  -- Akun Peserta: Umum (Non-UNPERBA)
  (8, 'Budi Santoso', 'budi.santoso@gmail.com',
      '$2a$12$ZQFBLBV8HFhrQVAd/4uoOuBmUPXqr31ARabQVttgIHkj51yU4Fxza',
      'participant', 'umum', NULL, NULL, NULL,
      'SMK Negeri 1 Purbalingga', '081391002201', 1),

  (9, 'Siti Rahmawati', 'siti.rahma@gmail.com',
      '$2a$12$ZQFBLBV8HFhrQVAd/4uoOuBmUPXqr31ARabQVttgIHkj51yU4Fxza',
      'participant', 'umum', NULL, NULL, NULL,
      'Komunitas Startup Banyumas', '081391002202', 1);


-- 3. Seed Events (4 Event Kampus UNPERBA)
INSERT INTO events (
  id, created_by, title, description, benefits, banner_image,
  type, target, start_date, end_date, registration_deadline,
  location, wa_link, status, cert_type, cert_batch_link, cert_publish_status
) VALUES
  -- Event 1: Completed + Sertifikat Batch (Gabungan) sudah Published
  (1, 2,
   'Workshop Nasional Database Engineering & Cloud Architecture HMIF UNPERBA 2026',
   'Workshop intensif perancangan basis data relasional 3NF, optimasi query, Stored Procedure, Trigger, dan arsitektur cloud modern bersama praktisi industri dan dosen Informatika UNPERBA.',
   'E-Sertifikat Nasional 32 JP\nModul Praktikum SQL & Cloud PDF\nRekaman Video Sesi Lengkap\nRelasi Komunitas Developer Purbalingga',
   '/uploads/banners/event-dbms-hmif.svg',
   'online', 'umum',
   DATE_SUB(NOW(), INTERVAL 10 DAY),
   DATE_SUB(NOW(), INTERVAL 9 DAY),
   DATE_SUB(NOW(), INTERVAL 11 DAY),
   'Zoom Cloud Meetings (Link di Grup WhatsApp)',
   'https://chat.whatsapp.com/UNPERBAWorkshopDBMS2026',
   'completed', 'batch',
   'https://drive.google.com/drive/folders/1UNPERBA_Batch_Sertifikat_DBMS_2026',
   'published'),

  -- Event 2: Completed + Sertifikat Individu sudah Published (Khusus Mahasiswa UNPERBA, Offline)
  (2, 3,
   'Seminar Kepemimpinan & Entrepreneur Perwira Muda UNPERBA 2026',
   'Seminar eksklusif pembentukan karakter kepemimpinan dan inkubasi bisnis mahasiswa Universitas Perwira Purbalingga menuju Kampus Entrepreneur.',
   'E-Sertifikat Resmi BEM UNPERBA (Ber-NIM)\nSeminar Kit & Goodie Bag\nSnack & Makan Siang\nPoin SKPI Kemahasiswaan',
   '/uploads/banners/event-entrepreneur-bem.svg',
   'offline', 'khusus_unperba',
   DATE_SUB(NOW(), INTERVAL 5 DAY),
   DATE_SUB(NOW(), INTERVAL 5 DAY),
   DATE_SUB(NOW(), INTERVAL 6 DAY),
   'Aula Utama Kampus UNPERBA, Jl. S. Parman No. 53 Purbalingga',
   'https://chat.whatsapp.com/UNPERBASeminarPerwira2026',
   'completed', 'individual',
   NULL,
   'published'),

  -- Event 3: Published (Sedang Buka Pendaftaran, Umum, Berbayar, ada tiket sisa kuota 1 untuk demo Rollback)
  (3, 2,
   'UNPERBA Tech Fest & Web Development Bootcamp 2026',
   'Festival teknologi tahunan HMIF UNPERBA yang menghadirkan sesi live coding Next.js, kompetisi UI/UX, dan pameran karya inovasi mahasiswa.',
   'E-Sertifikat Resmi\nSource Code Starter Kit Fullstack\nSnack & Merchandise Eksklusif\nDoorprize Mechanical Keyboard',
   '/uploads/banners/event-techfest-2026.svg',
   'offline', 'umum',
   DATE_ADD(NOW(), INTERVAL 14 DAY),
   DATE_ADD(NOW(), INTERVAL 15 DAY),
   DATE_ADD(NOW(), INTERVAL 12 DAY),
   'Auditorium & Lab Komputer Fakultas Sains dan Teknik UNPERBA',
   'https://chat.whatsapp.com/UNPERBATechFest2026',
   'published', 'individual',
   NULL,
   'hidden'),

  -- Event 4: Published (Sedang Buka Pendaftaran, Khusus Mahasiswa UNPERBA, Gratis)
  (4, 1,
   'Sosialisasi PKM & Pembekalan Hibah Riset Mahasiswa UNPERBA 2026',
   'Pembekalan penyusunan proposal Program Kreativitas Mahasiswa (PKM) bagi seluruh mahasiswa aktif dari 8 Program Studi Universitas Perwira Purbalingga.',
   'E-Sertifikat Resmi Kemahasiswaan UNPERBA\nTemplate Proposal PKM Lolos Pendanaan\nPendampingan Dosen Pembimbing',
   '/uploads/banners/event-pkm-unperba.svg',
   'online', 'khusus_unperba',
   DATE_ADD(NOW(), INTERVAL 7 DAY),
   DATE_ADD(NOW(), INTERVAL 7 DAY),
   DATE_ADD(NOW(), INTERVAL 6 DAY),
   'Google Meet (Tautan di Grup WhatsApp)',
   'https://chat.whatsapp.com/UNPERBAPKM2026',
   'published', 'batch',
   NULL,
   'hidden');


-- 4. Seed Ticket Categories
INSERT INTO ticket_categories (id, event_id, name, price, quota, remaining_quota) VALUES
  -- Event 1 (Workshop Online DBMS)
  (1, 1, 'Tiket Mahasiswa', 25000.00, 100, 97),
  (2, 1, 'Tiket Umum / Profesional', 50000.00, 50, 49),

  -- Event 2 (Seminar Offline Entrepreneur UNPERBA)
  (3, 2, 'Tiket Mahasiswa UNPERBA', 15000.00, 150, 147),

  -- Event 3 (UNPERBA Tech Fest - Buka Pendaftaran)
  (4, 3, 'Presale Mahasiswa', 35000.00, 80, 78),
  (5, 3, 'VIP All-Access + Workshop Kit', 75000.00, 10, 1),

  -- Event 4 (Sosialisasi PKM - Gratis Khusus UNPERBA)
  (6, 4, 'Tiket Gratis Mahasiswa UNPERBA', 0.00, 200, 199);


-- 5. Seed Payment Methods (Transfer Rekening & QRIS Manual)
INSERT INTO payment_methods (
  id, event_id, method_type, provider_name, account_number, account_name, qris_image, is_active
) VALUES
  -- Event 1
  (1, 1, 'transfer', 'Bank BRI', '0077-01-024050-53-9', 'Bendahara HMIF UNPERBA', NULL, 1),
  (2, 1, 'qris',     'QRIS Resmi HMIF UNPERBA', NULL, 'HMIF UNPERBA', '/uploads/qris/qris-hmif.svg', 1),

  -- Event 2
  (3, 2, 'transfer', 'Bank Jateng', '3-021-09887-1', 'BEM Universitas Perwira Purbalingga', NULL, 1),
  (4, 2, 'qris',     'QRIS BEM UNPERBA', NULL, 'BEM UNPERBA', '/uploads/qris/qris-bem.svg', 1),

  -- Event 3
  (5, 3, 'transfer', 'Bank BCA', '0461-8899-21', 'Panitia Tech Fest HMIF UNPERBA', NULL, 1),
  (6, 3, 'transfer', 'DANA E-Wallet', '081227001002', 'Bendahara HMIF UNPERBA', NULL, 1),
  (7, 3, 'qris',     'QRIS Tech Fest UNPERBA', NULL, 'HMIF UNPERBA', '/uploads/qris/qris-techfest.svg', 1);


-- 6. Seed Registrations
INSERT INTO registrations (
  id, user_id, ticket_category_id, ticket_code, certificate_name,
  payment_status, payment_deadline, attendance_status, registered_at
) VALUES
  -- Event 1 (Completed - Batch Certificate)
  (1, 4, 1, 'UNP-01-0001', 'Putra Ari Satria', 'paid', NULL, 'absent', DATE_SUB(NOW(), INTERVAL 13 DAY)),
  (2, 5, 1, 'UNP-01-0002', 'Nadia Putri Lestari', 'paid', NULL, 'absent', DATE_SUB(NOW(), INTERVAL 13 DAY)),
  (3, 8, 2, 'UNP-01-0003', 'Budi Santoso', 'paid', NULL, 'absent', DATE_SUB(NOW(), INTERVAL 12 DAY)),
  (4, 9, 1, 'UNP-01-0004', 'Siti Rahmawati', 'paid', NULL, 'absent', DATE_SUB(NOW(), INTERVAL 12 DAY)),

  -- Event 2 (Completed - Individual Certificate, Khusus UNPERBA)
  (5, 4, 3, 'UNP-02-0005', 'Putra Ari Satria', 'paid', NULL, 'absent', DATE_SUB(NOW(), INTERVAL 8 DAY)),
  (6, 6, 3, 'UNP-02-0006', 'Rizky Pratama Wijaya', 'paid', NULL, 'absent', DATE_SUB(NOW(), INTERVAL 8 DAY)),
  (7, 7, 3, 'UNP-02-0007', 'Dimas Arya Saputra', 'paid', NULL, 'absent', DATE_SUB(NOW(), INTERVAL 7 DAY)),

  -- Event 3 (Published - Sedang berjalan pendaftaran, contoh Pending & Unpaid untuk v_peserta_belum_bayar)
  (8, 5, 4, 'UNP-03-0008', 'Nadia Putri Lestari', 'pending', DATE_ADD(NOW(), INTERVAL 18 HOUR), 'absent', DATE_SUB(NOW(), INTERVAL 6 HOUR)),
  (9, 8, 4, 'UNP-03-0009', 'Budi Santoso', 'unpaid', DATE_ADD(NOW(), INTERVAL 20 HOUR), 'absent', DATE_SUB(NOW(), INTERVAL 4 HOUR)),

  -- Event 4 (Published - Gratis Khusus UNPERBA)
  (10, 4, 6, 'UNP-04-0010', 'Putra Ari Satria', 'paid', NULL, 'absent', DATE_SUB(NOW(), INTERVAL 1 DAY));


-- 7. Seed Payments
INSERT INTO payments (
  id, registration_id, payment_method_id, amount, proof_image,
  status, rejection_reason, verified_by, verified_at, created_at
) VALUES
  (1, 1, 2, 25000.00, '/uploads/payments/proof-reg-1.svg', 'verified', NULL, 2, DATE_SUB(NOW(), INTERVAL 13 DAY), DATE_SUB(NOW(), INTERVAL 13 DAY)),
  (2, 2, 1, 25000.00, '/uploads/payments/proof-reg-2.svg', 'verified', NULL, 2, DATE_SUB(NOW(), INTERVAL 13 DAY), DATE_SUB(NOW(), INTERVAL 13 DAY)),
  (3, 3, 2, 50000.00, '/uploads/payments/proof-reg-3.svg', 'verified', NULL, 2, DATE_SUB(NOW(), INTERVAL 12 DAY), DATE_SUB(NOW(), INTERVAL 12 DAY)),
  (4, 4, 1, 25000.00, '/uploads/payments/proof-reg-4.svg', 'verified', NULL, 2, DATE_SUB(NOW(), INTERVAL 12 DAY), DATE_SUB(NOW(), INTERVAL 12 DAY)),
  (5, 5, 4, 15000.00, '/uploads/payments/proof-reg-5.svg', 'verified', NULL, 3, DATE_SUB(NOW(), INTERVAL 8 DAY), DATE_SUB(NOW(), INTERVAL 8 DAY)),
  (6, 6, 3, 15000.00, '/uploads/payments/proof-reg-6.svg', 'verified', NULL, 3, DATE_SUB(NOW(), INTERVAL 8 DAY), DATE_SUB(NOW(), INTERVAL 8 DAY)),
  (7, 7, 4, 15000.00, '/uploads/payments/proof-reg-7.svg', 'verified', NULL, 3, DATE_SUB(NOW(), INTERVAL 7 DAY), DATE_SUB(NOW(), INTERVAL 7 DAY)),
  -- Pembayaran menunggu verifikasi admin di Event 3
  (8, 8, 7, 35000.00, '/uploads/payments/proof-reg-8.svg', 'pending',  NULL, NULL, NULL, DATE_SUB(NOW(), INTERVAL 2 HOUR));


-- 8. Seed Attendances
-- Catatan: INSERT ke attendances akan OTOMATIS memicu Trigger trg_sync_attendance_insert
-- sehingga registrations.attendance_status berubah menjadi 'present'!
INSERT INTO attendances (
  id, registration_id, method, proof_image, status, notes, verified_by, check_in_time
) VALUES
  -- Event 1 (Online Upload -> Verified)
  (1, 1, 'online_upload', '/uploads/attendances/zoom-kazael.svg', 'verified', 'Bukti screenshot Zoom valid', 2, DATE_SUB(NOW(), INTERVAL 9 DAY)),
  (2, 2, 'online_upload', '/uploads/attendances/zoom-nadia.svg',  'verified', 'Bukti screenshot Zoom valid', 2, DATE_SUB(NOW(), INTERVAL 9 DAY)),
  (3, 3, 'online_upload', '/uploads/attendances/zoom-budi.svg',   'verified', 'Bukti screenshot Zoom valid', 2, DATE_SUB(NOW(), INTERVAL 9 DAY)),
  -- Reg #4 (Siti Rahmawati) sengaja tidak hadir agar menjadi contoh peserta Paid tetapi Absent (tidak bisa klaim sertifikat)

  -- Event 2 (Offline Admin Checklist)
  (4, 5, 'offline_admin', NULL, 'verified', 'Hadir di daftar hadir fisik meja registrasi Aula UNPERBA', 3, DATE_SUB(NOW(), INTERVAL 5 DAY));
  -- Reg #6 (Rizky) hadir lewat jalur Dispute di bawah!
  -- Reg #7 (Dimas) sedang mengajukan Dispute berstatus Pending!


-- 9. Seed Disputes (Sanggahan Kehadiran Event Offline)
INSERT INTO disputes (
  id, registration_id, reason, proof_image, status, admin_note, reviewed_by, created_at, reviewed_at
) VALUES
  -- Dispute #1: Awalnya pending, lalu di-update menjadi approved di bawah agar Trigger trg_dispute_approved beraksi!
  (1, 6, 'Saya hadir penuh dari awal sampai akhir di Aula Utama dan sudah tanda tangan di lembar absensi nomor 42.',
      '/uploads/disputes/bukti-absen-rizky.svg', 'pending', NULL, NULL, DATE_SUB(NOW(), INTERVAL 4 DAY), NULL),

  -- Dispute #2: Masih berstatus Pending (siap di-klik Approve saat demo sidang dosen!)
  (2, 7, 'Nama saya terlewat belum dicentang panitia, berikut foto selfie saya bersama narasumber dan kartu peserta di Aula UNPERBA.',
      '/uploads/disputes/bukti-selfie-dimas.svg', 'pending', NULL, NULL, DATE_SUB(NOW(), INTERVAL 3 DAY), NULL);

-- Update Dispute #1 menjadi 'approved' -> Memicu Trigger trg_dispute_approved -> Memicu trg_sync_attendance_insert!
UPDATE disputes
   SET status = 'approved',
       admin_note = 'Terverifikasi ada tanda tangan di lembar presensi fisik halaman 2.',
       reviewed_by = 3,
       reviewed_at = DATE_SUB(NOW(), INTERVAL 3 DAY)
 WHERE id = 1;


-- 10. Seed Certificates (Untuk Event 2 yang bertipe Individual)
INSERT INTO certificates (id, registration_id, drive_link, claimed_at) VALUES
  (1, 5, 'https://drive.google.com/file/d/1UNPERBA_Cert_02405024_PutraAriSatria/view', DATE_SUB(NOW(), INTERVAL 2 DAY)),
  (2, 6, 'https://drive.google.com/file/d/1UNPERBA_Cert_02402018_Rizky/view',  NULL);


-- 11. Seed Feedbacks (Termasuk kategori 'sertifikat' untuk v_feedback_sertifikat)
INSERT INTO feedbacks (id, user_id, event_id, category, rating, message, created_at) VALUES
  (1, 4, 1, 'acara',      5, 'Materi Stored Procedure dan Transaction sangat jelas dan membantu persiapan Tugas Akhir DBMS!', DATE_SUB(NOW(), INTERVAL 8 DAY)),
  (2, 5, 1, 'sertifikat', 5, 'Sertifikat sudah berhasil diklaim lewat link G-Drive, namun izin bertanya apakah nomor sertifikat bisa dicek untuk SKPI?', DATE_SUB(NOW(), INTERVAL 8 DAY)),
  (3, 6, 2, 'sertifikat', 4, 'Terima kasih panitia BEM UNPERBA, setelah sanggahan kehadiran saya disetujui tombol klaim sertifikat langsung aktif.', DATE_SUB(NOW(), INTERVAL 2 DAY));
