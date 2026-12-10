-- ============================================================================
-- UNPERBA EVENT - DATABASE SCHEMA & ADVANCED DBMS OBJECTS (v1.0)
-- Target DBMS : MariaDB 10.4+ / MySQL 8.0+ (XAMPP Compatible)
-- Normalization: 3NF (11 Tables)
-- Advanced DBMS: 5 Stored Procedures (with Transactions), 3 Triggers, 4 Views
-- ============================================================================

DROP DATABASE IF EXISTS unperba_event;
CREATE DATABASE unperba_event
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE unperba_event;

-- ============================================================================
-- BAGIAN 1: DDL 11 TABEL (TER-NORMALISASI 3NF)
-- ============================================================================

-- 1. Tabel Master Program Studi Resmi UNPERBA (Bukti 3NF)
CREATE TABLE study_programs (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(10) NOT NULL UNIQUE,
  name VARCHAR(100) NOT NULL UNIQUE,
  faculty VARCHAR(100) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Tabel Users (3-Level RBAC: super_admin, organizer, participant)
CREATE TABLE users (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('super_admin', 'organizer', 'participant') NOT NULL DEFAULT 'participant',
  user_type ENUM('mahasiswa_unperba', 'umum') NOT NULL DEFAULT 'umum',
  nim VARCHAR(8) NULL UNIQUE COMMENT 'Disimpan VARCHAR(8) agar leading zero (02405024) tidak hilang',
  study_program_id INT UNSIGNED NULL,
  organization_name VARCHAR(120) NULL COMMENT 'Nama UKM/HIMA/BEM untuk role organizer',
  institution VARCHAR(150) NOT NULL DEFAULT 'Universitas Perwira Purbalingga',
  phone_wa VARCHAR(20) NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_users_study_program
    FOREIGN KEY (study_program_id) REFERENCES study_programs(id)
    ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT chk_users_nim_format
    CHECK (nim IS NULL OR nim REGEXP '^[0-9]{8}$')
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Tabel Events
CREATE TABLE events (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  created_by INT UNSIGNED NOT NULL,
  title VARCHAR(200) NOT NULL,
  description TEXT NOT NULL,
  benefits TEXT NOT NULL,
  banner_image VARCHAR(255) NULL,
  type ENUM('online', 'offline') NOT NULL,
  target ENUM('umum', 'khusus_unperba') NOT NULL DEFAULT 'umum',
  start_date DATETIME NOT NULL,
  end_date DATETIME NOT NULL,
  registration_deadline DATETIME NOT NULL,
  location VARCHAR(255) NOT NULL,
  wa_link VARCHAR(255) NOT NULL,
  status ENUM('draft', 'published', 'ongoing', 'completed', 'cancelled') NOT NULL DEFAULT 'draft',
  cert_type ENUM('individual', 'batch') NOT NULL DEFAULT 'batch',
  cert_batch_link VARCHAR(500) NULL,
  cert_publish_status ENUM('hidden', 'published') NOT NULL DEFAULT 'hidden',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_events_created_by
    FOREIGN KEY (created_by) REFERENCES users(id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT chk_events_dates
    CHECK (start_date <= end_date AND registration_deadline <= end_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Tabel Kategori Tiket (1 Event -> Many Ticket Categories)
CREATE TABLE ticket_categories (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  event_id INT UNSIGNED NOT NULL,
  name VARCHAR(100) NOT NULL,
  price DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  quota INT NOT NULL,
  remaining_quota INT NOT NULL,
  CONSTRAINT fk_ticket_categories_event
    FOREIGN KEY (event_id) REFERENCES events(id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT chk_ticket_categories_price
    CHECK (price >= 0),
  CONSTRAINT chk_ticket_categories_quota
    CHECK (quota > 0 AND remaining_quota >= 0 AND remaining_quota <= quota)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Tabel Metode Pembayaran Manual per Event (Transfer & QRIS)
CREATE TABLE payment_methods (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  event_id INT UNSIGNED NOT NULL,
  method_type ENUM('transfer', 'qris') NOT NULL,
  provider_name VARCHAR(80) NOT NULL,
  account_number VARCHAR(50) NULL,
  account_name VARCHAR(120) NULL,
  qris_image VARCHAR(255) NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  CONSTRAINT fk_payment_methods_event
    FOREIGN KEY (event_id) REFERENCES events(id)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Tabel Registrations (3NF: Terhubung ke events melalui ticket_category_id)
CREATE TABLE registrations (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  ticket_category_id INT UNSIGNED NOT NULL,
  ticket_code VARCHAR(30) NOT NULL UNIQUE,
  certificate_name VARCHAR(150) NOT NULL,
  payment_status ENUM('unpaid', 'pending', 'paid', 'rejected', 'expired') NOT NULL DEFAULT 'unpaid',
  payment_deadline DATETIME NULL COMMENT 'Batas bayar 24 jam untuk tiket berbayar',
  attendance_status ENUM('absent', 'pending', 'present') NOT NULL DEFAULT 'absent',
  registered_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_registrations_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_registrations_ticket_category
    FOREIGN KEY (ticket_category_id) REFERENCES ticket_categories(id)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_registrations_user ON registrations(user_id);
CREATE INDEX idx_registrations_payment_status ON registrations(payment_status, payment_deadline);

-- 7. Tabel Payments (1 Registration -> Many Payment Attempts)
CREATE TABLE payments (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  registration_id INT UNSIGNED NOT NULL,
  payment_method_id INT UNSIGNED NOT NULL,
  amount DECIMAL(12,2) NOT NULL,
  proof_image VARCHAR(255) NOT NULL,
  status ENUM('pending', 'verified', 'rejected') NOT NULL DEFAULT 'pending',
  rejection_reason TEXT NULL,
  verified_by INT UNSIGNED NULL,
  verified_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_payments_registration
    FOREIGN KEY (registration_id) REFERENCES registrations(id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_payments_method
    FOREIGN KEY (payment_method_id) REFERENCES payment_methods(id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_payments_verified_by
    FOREIGN KEY (verified_by) REFERENCES users(id)
    ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT chk_payments_amount
    CHECK (amount >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. Tabel Attendances (1-to-1 dengan Registrations: Offline, Online Upload, Dispute)
CREATE TABLE attendances (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  registration_id INT UNSIGNED NOT NULL UNIQUE,
  method ENUM('offline_admin', 'online_upload', 'dispute_approved') NOT NULL,
  proof_image VARCHAR(255) NULL,
  status ENUM('pending', 'verified', 'rejected') NOT NULL DEFAULT 'verified',
  notes TEXT NULL,
  verified_by INT UNSIGNED NULL,
  check_in_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_attendances_registration
    FOREIGN KEY (registration_id) REFERENCES registrations(id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_attendances_verified_by
    FOREIGN KEY (verified_by) REFERENCES users(id)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. Tabel Disputes / Sanggahan Kehadiran
CREATE TABLE disputes (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  registration_id INT UNSIGNED NOT NULL,
  reason TEXT NOT NULL,
  proof_image VARCHAR(255) NOT NULL,
  status ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending',
  admin_note TEXT NULL,
  reviewed_by INT UNSIGNED NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  reviewed_at DATETIME NULL,
  CONSTRAINT fk_disputes_registration
    FOREIGN KEY (registration_id) REFERENCES registrations(id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_disputes_reviewed_by
    FOREIGN KEY (reviewed_by) REFERENCES users(id)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 10. Tabel Certificates (1-to-1 dengan Registrations untuk Link Individu & Timestamp Klaim)
CREATE TABLE certificates (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  registration_id INT UNSIGNED NOT NULL UNIQUE,
  drive_link VARCHAR(500) NULL,
  claimed_at DATETIME NULL,
  CONSTRAINT fk_certificates_registration
    FOREIGN KEY (registration_id) REFERENCES registrations(id)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 11. Tabel Feedbacks / Kritik, Saran, & Evaluasi
CREATE TABLE feedbacks (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  event_id INT UNSIGNED NOT NULL,
  category ENUM('sertifikat', 'acara', 'pembayaran', 'lainnya') NOT NULL,
  rating TINYINT UNSIGNED NOT NULL DEFAULT 5,
  message TEXT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_feedbacks_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_feedbacks_event
    FOREIGN KEY (event_id) REFERENCES events(id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT chk_feedbacks_rating
    CHECK (rating BETWEEN 1 AND 5)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ============================================================================
-- BAGIAN 2: TRIGGERS (OTOMASI SINKRONISASI KEHADIRAN & SANGGAHAN)
-- ============================================================================

DELIMITER //

-- Trigger 1: Sinkronisasi otomatis registrations.attendance_status saat INSERT ke attendances
CREATE TRIGGER trg_sync_attendance_insert
AFTER INSERT ON attendances
FOR EACH ROW
BEGIN
  IF NEW.status = 'verified' THEN
    UPDATE registrations SET attendance_status = 'present' WHERE id = NEW.registration_id;
  ELSEIF NEW.status = 'pending' THEN
    UPDATE registrations SET attendance_status = 'pending' WHERE id = NEW.registration_id;
  ELSE
    UPDATE registrations SET attendance_status = 'absent' WHERE id = NEW.registration_id;
  END IF;
END //

-- Trigger 2: Sinkronisasi otomatis registrations.attendance_status saat UPDATE di attendances
CREATE TRIGGER trg_sync_attendance_update
AFTER UPDATE ON attendances
FOR EACH ROW
BEGIN
  IF NEW.status = 'verified' THEN
    UPDATE registrations SET attendance_status = 'present' WHERE id = NEW.registration_id;
  ELSEIF NEW.status = 'pending' THEN
    UPDATE registrations SET attendance_status = 'pending' WHERE id = NEW.registration_id;
  ELSE
    UPDATE registrations SET attendance_status = 'absent' WHERE id = NEW.registration_id;
  END IF;
END //

-- Trigger 3: Saat Sanggahan (Dispute) di-Approve Admin, otomatis catat ke attendances
-- (yang kemudian memicu Trigger 1/2 untuk mengubah registrations.attendance_status = 'present')
CREATE TRIGGER trg_dispute_approved
AFTER UPDATE ON disputes
FOR EACH ROW
BEGIN
  IF NEW.status = 'approved' AND OLD.status <> 'approved' THEN
    INSERT INTO attendances (
      registration_id,
      method,
      proof_image,
      status,
      notes,
      verified_by,
      check_in_time
    )
    VALUES (
      NEW.registration_id,
      'dispute_approved',
      NEW.proof_image,
      'verified',
      CONCAT('Disetujui melalui sanggahan #', NEW.id, COALESCE(CONCAT(': ', NEW.admin_note), '')),
      NEW.reviewed_by,
      NOW()
    )
    ON DUPLICATE KEY UPDATE
      method = 'dispute_approved',
      proof_image = NEW.proof_image,
      status = 'verified',
      notes = CONCAT('Disetujui melalui sanggahan #', NEW.id, COALESCE(CONCAT(': ', NEW.admin_note), '')),
      verified_by = NEW.reviewed_by,
      check_in_time = NOW();
  END IF;
END //


-- ============================================================================
-- BAGIAN 3: STORED PROCEDURES & TRANSACTIONS
-- ============================================================================

-- SP 1: Pendaftaran Event dengan Row-Level Locking & Transaction (Anti-Overbooking)
CREATE PROCEDURE SP_DaftarEvent(
  IN p_user_id INT UNSIGNED,
  IN p_ticket_category_id INT UNSIGNED,
  IN p_certificate_name VARCHAR(150),
  OUT p_registration_id INT UNSIGNED,
  OUT p_ticket_code VARCHAR(30)
)
BEGIN
  DECLARE v_user_role VARCHAR(20);
  DECLARE v_user_type VARCHAR(30);
  DECLARE v_user_active TINYINT(1);
  DECLARE v_event_id INT UNSIGNED;
  DECLARE v_event_status VARCHAR(20);
  DECLARE v_event_target VARCHAR(30);
  DECLARE v_reg_deadline DATETIME;
  DECLARE v_price DECIMAL(12,2);
  DECLARE v_remaining_quota INT;
  DECLARE v_existing_reg INT DEFAULT 0;
  DECLARE v_payment_status VARCHAR(20);
  DECLARE v_payment_deadline DATETIME;

  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    RESIGNAL;
  END;

  START TRANSACTION;

  -- 1. Validasi data peserta
  SELECT role, user_type, is_active
    INTO v_user_role, v_user_type, v_user_active
    FROM users
   WHERE id = p_user_id
   FOR UPDATE;

  IF v_user_role IS NULL OR v_user_active = 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Akun pengguna tidak ditemukan atau tidak aktif.';
  END IF;

  IF v_user_role <> 'participant' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Hanya akun peserta yang dapat mendaftar event.';
  END IF;

  -- 2. Kunci baris kategori tiket & ambil info event (FOR UPDATE mencegah race condition kuota)
  SELECT tc.event_id, tc.price, tc.remaining_quota, e.status, e.target, e.registration_deadline
    INTO v_event_id, v_price, v_remaining_quota, v_event_status, v_event_target, v_reg_deadline
    FROM ticket_categories tc
    JOIN events e ON e.id = tc.event_id
   WHERE tc.id = p_ticket_category_id
   FOR UPDATE;

  IF v_event_id IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Kategori tiket tidak ditemukan.';
  END IF;

  -- 3. Validasi status event & batas waktu pendaftaran
  IF v_event_status <> 'published' OR NOW() > v_reg_deadline THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Pendaftaran untuk event ini sudah ditutup atau belum dibuka.';
  END IF;

  -- 4. Validasi event khusus Mahasiswa UNPERBA
  IF v_event_target = 'khusus_unperba' AND v_user_type <> 'mahasiswa_unperba' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Event ini khusus untuk Mahasiswa Universitas Perwira Purbalingga (UNPERBA).';
  END IF;

  -- 5. Cek apakah user sudah punya pendaftaran aktif di event yang sama
  SELECT COUNT(*)
    INTO v_existing_reg
    FROM registrations r
    JOIN ticket_categories tc ON tc.id = r.ticket_category_id
   WHERE r.user_id = p_user_id
     AND tc.event_id = v_event_id
     AND r.payment_status <> 'expired';

  IF v_existing_reg > 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Anda sudah terdaftar pada event ini.';
  END IF;

  -- 6. Validasi sisa kuota tiket
  IF v_remaining_quota <= 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Mohon maaf, kuota kategori tiket ini sudah habis.';
  END IF;

  -- 7. Kurangi kuota tiket 1
  UPDATE ticket_categories
     SET remaining_quota = remaining_quota - 1
   WHERE id = p_ticket_category_id;

  -- 8. Tentukan status pembayaran awal & batas waktu 24 jam
  IF v_price = 0 THEN
    SET v_payment_status = 'paid';
    SET v_payment_deadline = NULL;
  ELSE
    SET v_payment_status = 'unpaid';
    SET v_payment_deadline = DATE_ADD(NOW(), INTERVAL 24 HOUR);
  END IF;

  -- 9. Buat kode tiket sementara lalu finalisasi dengan ID registrasi agar dijamin 100% unik
  SET p_ticket_code = CONCAT('TMP-', UUID_SHORT());

  INSERT INTO registrations (
    user_id,
    ticket_category_id,
    ticket_code,
    certificate_name,
    payment_status,
    payment_deadline,
    attendance_status,
    registered_at
  ) VALUES (
    p_user_id,
    p_ticket_category_id,
    p_ticket_code,
    TRIM(p_certificate_name),
    v_payment_status,
    v_payment_deadline,
    'absent',
    NOW()
  );

  SET p_registration_id = LAST_INSERT_ID();
  SET p_ticket_code = CONCAT('UNP-', LPAD(v_event_id, 2, '0'), '-', LPAD(p_registration_id, 4, '0'));

  UPDATE registrations
     SET ticket_code = p_ticket_code
   WHERE id = p_registration_id;

  COMMIT;
END //

-- SP 2: Verifikasi Pembayaran Manual oleh Admin/Panitia dalam 1 Transaction
CREATE PROCEDURE SP_VerifikasiPembayaran(
  IN p_payment_id INT UNSIGNED,
  IN p_admin_id INT UNSIGNED,
  IN p_decision VARCHAR(20),
  IN p_reason TEXT
)
BEGIN
  DECLARE v_registration_id INT UNSIGNED;
  DECLARE v_current_status VARCHAR(20);

  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    RESIGNAL;
  END;

  START TRANSACTION;

  SELECT registration_id, status
    INTO v_registration_id, v_current_status
    FROM payments
   WHERE id = p_payment_id
   FOR UPDATE;

  IF v_registration_id IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Data pembayaran tidak ditemukan.';
  END IF;

  IF p_decision = 'verified' THEN
    UPDATE payments
       SET status = 'verified',
           rejection_reason = NULL,
           verified_by = p_admin_id,
           verified_at = NOW()
     WHERE id = p_payment_id;

    UPDATE registrations
       SET payment_status = 'paid',
           payment_deadline = NULL
     WHERE id = v_registration_id;

  ELSEIF p_decision = 'rejected' THEN
    IF p_reason IS NULL OR TRIM(p_reason) = '' THEN
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Alasan penolakan pembayaran wajib diisi.';
    END IF;

    UPDATE payments
       SET status = 'rejected',
           rejection_reason = TRIM(p_reason),
           verified_by = p_admin_id,
           verified_at = NOW()
     WHERE id = p_payment_id;

    -- Beri perpanjangan 12 jam untuk upload ulang bukti transfer tanpa langsung kehilangan kuota
    UPDATE registrations
       SET payment_status = 'rejected',
           payment_deadline = DATE_ADD(NOW(), INTERVAL 12 HOUR)
     WHERE id = v_registration_id;
  ELSE
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Keputusan verifikasi tidak valid (gunakan verified atau rejected).';
  END IF;

  COMMIT;
END //

-- SP 3: Auto-Expire Pendaftaran Unpaid/Rejected yang Melewati Batas Waktu & Kembalikan Kuota
CREATE PROCEDURE SP_ExpireUnpaidRegistrations(
  OUT p_expired_count INT
)
BEGIN
  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    RESIGNAL;
  END;

  START TRANSACTION;

  -- Hitung jumlah registrasi yang akan di-expire
  SELECT COUNT(*)
    INTO p_expired_count
    FROM registrations
   WHERE payment_status IN ('unpaid', 'rejected')
     AND payment_deadline IS NOT NULL
     AND payment_deadline < NOW();

  IF p_expired_count > 0 THEN
    -- Kembalikan kuota ke masing-masing ticket_categories
    UPDATE ticket_categories tc
      JOIN (
        SELECT ticket_category_id, COUNT(*) AS cnt
          FROM registrations
         WHERE payment_status IN ('unpaid', 'rejected')
           AND payment_deadline IS NOT NULL
           AND payment_deadline < NOW()
         GROUP BY ticket_category_id
      ) exp ON exp.ticket_category_id = tc.id
       SET tc.remaining_quota = LEAST(tc.quota, tc.remaining_quota + exp.cnt);

    -- Ubah status registrasi menjadi expired
    UPDATE registrations
       SET payment_status = 'expired'
     WHERE payment_status IN ('unpaid', 'rejected')
       AND payment_deadline IS NOT NULL
       AND payment_deadline < NOW();
  END IF;

  COMMIT;
END //

-- SP 4: Input / Import Item Sertifikat Individu (Mendukung Rollback Batch CSV)
CREATE PROCEDURE SP_InputSertifikatIndividu(
  IN p_event_id INT UNSIGNED,
  IN p_ticket_code VARCHAR(30),
  IN p_drive_link VARCHAR(500)
)
BEGIN
  DECLARE v_reg_id INT UNSIGNED;
  DECLARE v_pay_status VARCHAR(20);
  DECLARE v_att_status VARCHAR(20);

  SELECT r.id, r.payment_status, r.attendance_status
    INTO v_reg_id, v_pay_status, v_att_status
    FROM registrations r
    JOIN ticket_categories tc ON tc.id = r.ticket_category_id
   WHERE r.ticket_code = TRIM(p_ticket_code)
     AND tc.event_id = p_event_id
   LIMIT 1;

  IF v_reg_id IS NULL THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Kode tiket tidak ditemukan pada event ini. Seluruh proses import dibatalkan (Rollback).';
  END IF;

  IF v_pay_status <> 'paid' OR v_att_status <> 'present' THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Peserta dengan kode tiket tersebut belum memenuhi syarat Paid & Hadir.';
  END IF;

  IF p_drive_link IS NULL OR TRIM(p_drive_link) = '' THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Link Google Drive sertifikat tidak boleh kosong.';
  END IF;

  INSERT INTO certificates (registration_id, drive_link)
  VALUES (v_reg_id, TRIM(p_drive_link))
  ON DUPLICATE KEY UPDATE
    drive_link = TRIM(p_drive_link);
END //

-- SP 5: Klaim Sertifikat oleh Peserta (Validasi 4 Syarat Mutlak)
CREATE PROCEDURE SP_KlaimSertifikat(
  IN p_registration_id INT UNSIGNED,
  IN p_user_id INT UNSIGNED,
  OUT p_drive_link VARCHAR(500)
)
BEGIN
  DECLARE v_owner_id INT UNSIGNED;
  DECLARE v_pay_status VARCHAR(20);
  DECLARE v_att_status VARCHAR(20);
  DECLARE v_event_status VARCHAR(20);
  DECLARE v_cert_type VARCHAR(20);
  DECLARE v_cert_batch_link VARCHAR(500);
  DECLARE v_cert_pub_status VARCHAR(20);
  DECLARE v_ind_link VARCHAR(500);

  SELECT r.user_id, r.payment_status, r.attendance_status,
         e.status, e.cert_type, e.cert_batch_link, e.cert_publish_status,
         c.drive_link
    INTO v_owner_id, v_pay_status, v_att_status,
         v_event_status, v_cert_type, v_cert_batch_link, v_cert_pub_status,
         v_ind_link
    FROM registrations r
    JOIN ticket_categories tc ON tc.id = r.ticket_category_id
    JOIN events e ON e.id = tc.event_id
    LEFT JOIN certificates c ON c.registration_id = r.id
   WHERE r.id = p_registration_id;

  IF v_owner_id IS NULL OR v_owner_id <> p_user_id THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Data tiket tidak ditemukan atau bukan milik akun Anda.';
  END IF;

  IF v_event_status <> 'completed' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Sertifikat belum dapat diklaim karena event belum berstatus Selesai.';
  END IF;

  IF v_cert_pub_status <> 'published' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Sertifikat untuk event ini belum dipublikasikan oleh penyelenggara.';
  END IF;

  IF v_pay_status <> 'paid' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Tiket Anda belum berstatus lunas (Paid).';
  END IF;

  IF v_att_status <> 'present' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Anda tidak tercatat hadir pada event ini sehingga tidak berhak mengklaim sertifikat.';
  END IF;

  IF v_cert_type = 'batch' THEN
    SET p_drive_link = v_cert_batch_link;
  ELSE
    SET p_drive_link = v_ind_link;
  END IF;

  IF p_drive_link IS NULL OR TRIM(p_drive_link) = '' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Link sertifikat belum tersedia. Silakan hubungi panitia melalui fitur Feedback.';
  END IF;

  -- Catat waktu klaim pertama kali
  INSERT INTO certificates (registration_id, drive_link, claimed_at)
  VALUES (p_registration_id, v_ind_link, NOW())
  ON DUPLICATE KEY UPDATE
    claimed_at = COALESCE(claimed_at, NOW());
END //

DELIMITER ;


-- ============================================================================
-- BAGIAN 4: DATABASE VIEWS (LAPORAN & REKAP REAL-TIME)
-- ============================================================================

-- View 1: Laporan Pendapatan per Event (Hanya menghitung pembayaran Verified)
CREATE OR REPLACE VIEW v_laporan_pendapatan AS
SELECT
  e.id AS event_id,
  e.title AS event_title,
  e.type AS event_type,
  e.target AS event_target,
  e.status AS event_status,
  e.created_by AS organizer_user_id,
  COALESCE(u.organization_name, u.name) AS organizer_name,
  COUNT(DISTINCT r.id) AS total_registrations,
  COUNT(DISTINCT CASE WHEN r.payment_status = 'paid' THEN r.id END) AS total_paid_participants,
  COUNT(DISTINCT CASE WHEN r.attendance_status = 'present' THEN r.id END) AS total_present_participants,
  COALESCE(SUM(CASE WHEN p.status = 'verified' THEN p.amount ELSE 0 END), 0.00) AS total_verified_revenue
FROM events e
JOIN users u ON u.id = e.created_by
LEFT JOIN ticket_categories tc ON tc.event_id = e.id
LEFT JOIN registrations r ON r.ticket_category_id = tc.id
LEFT JOIN payments p ON p.registration_id = r.id
GROUP BY e.id, e.title, e.type, e.target, e.status, e.created_by, u.organization_name, u.name;

-- View 2: Daftar Peserta Belum Lunas / Menunggu Verifikasi (Monitoring Admin)
CREATE OR REPLACE VIEW v_peserta_belum_bayar AS
SELECT
  r.id AS registration_id,
  r.ticket_code,
  e.id AS event_id,
  e.title AS event_title,
  tc.name AS ticket_category_name,
  tc.price AS ticket_price,
  u.id AS user_id,
  u.name AS participant_name,
  u.user_type,
  u.nim,
  sp.name AS study_program_name,
  u.phone_wa,
  u.email,
  r.payment_status,
  r.payment_deadline,
  TIMESTAMPDIFF(MINUTE, NOW(), r.payment_deadline) AS remaining_minutes_to_pay,
  r.registered_at
FROM registrations r
JOIN users u ON u.id = r.user_id
LEFT JOIN study_programs sp ON sp.id = u.study_program_id
JOIN ticket_categories tc ON tc.id = r.ticket_category_id
JOIN events e ON e.id = tc.event_id
WHERE r.payment_status IN ('unpaid', 'pending', 'rejected');

-- View 3: Daftar Peserta Eligible Sertifikat (Pengganti Rekap GForm - Lengkap NIM & Prodi)
CREATE OR REPLACE VIEW v_peserta_eligible_sertifikat AS
SELECT
  e.id AS event_id,
  e.title AS event_title,
  e.status AS event_status,
  e.cert_type,
  e.cert_publish_status,
  r.id AS registration_id,
  r.ticket_code,
  r.certificate_name,
  u.id AS user_id,
  u.user_type,
  u.nim,
  sp.name AS study_program_name,
  u.institution,
  u.email,
  u.phone_wa,
  a.method AS attendance_method,
  a.check_in_time,
  CASE
    WHEN e.cert_type = 'batch' THEN e.cert_batch_link
    ELSE c.drive_link
  END AS certificate_drive_link,
  c.claimed_at
FROM registrations r
JOIN users u ON u.id = r.user_id
LEFT JOIN study_programs sp ON sp.id = u.study_program_id
JOIN ticket_categories tc ON tc.id = r.ticket_category_id
JOIN events e ON e.id = tc.event_id
LEFT JOIN attendances a ON a.registration_id = r.id
LEFT JOIN certificates c ON c.registration_id = r.id
WHERE r.payment_status = 'paid'
  AND r.attendance_status = 'present';

-- View 4: Kotak Masuk Feedback Khusus Kategori Sertifikat
CREATE OR REPLACE VIEW v_feedback_sertifikat AS
SELECT
  f.id AS feedback_id,
  f.event_id,
  e.title AS event_title,
  e.created_by AS organizer_user_id,
  f.user_id,
  u.name AS participant_name,
  u.nim,
  sp.name AS study_program_name,
  u.email,
  u.phone_wa,
  f.category,
  f.rating,
  f.message,
  f.created_at
FROM feedbacks f
JOIN users u ON u.id = f.user_id
LEFT JOIN study_programs sp ON sp.id = u.study_program_id
JOIN events e ON e.id = f.event_id
WHERE f.category = 'sertifikat';
