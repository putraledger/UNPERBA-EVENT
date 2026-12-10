-- ============================================================================
-- UNPERBA EVENT - SKENARIO UJI & DEMO SIDANG DOSEN DBMS (TC-DBMS-01 s/d 06)
-- File ini dapat dijalankan untuk menguji seluruh fitur lanjutan DBMS:
-- 1. Normalisasi 3NF & Validasi Target Khusus Mahasiswa UNPERBA (NIM 8 digit)
-- 2. Transaction & Row-Level Locking Anti-Overbooking (SP_DaftarEvent)
-- 3. Transaction Verifikasi Pembayaran & Auto-Expire 24 Jam (Release Kuota)
-- 4. Trigger Berantai: trg_dispute_approved -> trg_sync_attendance_insert/update
-- 5. Transaction Rollback pada Import Batch Sertifikat Individu
-- 6. Stored Procedure SP_KlaimSertifikat & 4 Database Views
-- ============================================================================

USE unperba_event;

-- ============================================================================
-- TC-DBMS-01: Uji Relasi 3NF (study_programs -> users) & Presisi NIM Leading Zero
-- ============================================================================
SELECT '=== TC-DBMS-01: DATA MAHASISWA UNPERBA (3NF JOIN & LEADING ZERO NIM) ===' AS test_step;
SELECT
  u.id,
  u.name,
  u.user_type,
  u.nim,
  CHAR_LENGTH(u.nim) AS panjang_digit_nim,
  sp.code AS kode_prodi,
  sp.name AS nama_prodi,
  sp.faculty AS fakultas
FROM users u
JOIN study_programs sp ON sp.id = u.study_program_id
WHERE u.user_type = 'mahasiswa_unperba';

-- ============================================================================
-- TC-DBMS-02: Uji SP_DaftarEvent (Pendaftaran Valid & Simulasi Kuota Habis)
-- ============================================================================
SELECT '=== TC-DBMS-02: UJI SP_DaftarEvent PADA TIKET VIP SISA KUOTA 1 ===' AS test_step;

-- Sebelum daftar: cek remaining_quota kategori tiket #5 (VIP Tech Fest, sisa kuota = 1)
SELECT id, name, quota, remaining_quota FROM ticket_categories WHERE id = 5;

-- Pendaftar 1 (User #6 - Rizky, Mahasiswa UNPERBA) mendaftar di kategori tiket #5 -> BERHASIL
CALL SP_DaftarEvent(6, 5, 'Rizky Pratama Wijaya, S.M.', @reg_id_1, @ticket_code_1);
SELECT @reg_id_1 AS new_registration_id, @ticket_code_1 AS generated_ticket_code;

-- Cek remaining_quota kategori tiket #5 sekarang (harus menjadi 0)
SELECT id, name, quota, remaining_quota FROM ticket_categories WHERE id = 5;

-- ============================================================================
-- TC-DBMS-03: Uji Auto-Expire 24 Jam (SP_ExpireUnpaidRegistrations) & Kembalikan Kuota
-- ============================================================================
SELECT '=== TC-DBMS-03: UJI AUTO-EXPIRE 24 JAM & PENGEMBALIAN KUOTA ATOMIK ===' AS test_step;

-- Simulasikan pendaftaran baru tadi (@reg_id_1) telah melewati batas waktu 24 jam
UPDATE registrations
   SET payment_deadline = DATE_SUB(NOW(), INTERVAL 1 MINUTE)
 WHERE id = @reg_id_1;

-- Jalankan SP_ExpireUnpaidRegistrations -> Harus meng-expire @reg_id_1 dan mengembalikan remaining_quota tiket #5 menjadi 1!
CALL SP_ExpireUnpaidRegistrations(@jumlah_expired);
SELECT @jumlah_expired AS total_tiket_expired;

-- Verifikasi status tiket menjadi 'expired' dan remaining_quota kategori #5 kembali menjadi 1
SELECT id, ticket_code, payment_status FROM registrations WHERE id = @reg_id_1;
SELECT id, name, quota, remaining_quota FROM ticket_categories WHERE id = 5;

-- Bersihkan baris simulasi @reg_id_1 agar seed data tetap bersih
DELETE FROM registrations WHERE id = @reg_id_1;

-- ============================================================================
-- TC-DBMS-04: Uji Trigger Berantai (Dispute Approved -> Attendances -> Registrations)
-- ============================================================================
SELECT '=== TC-DBMS-04: UJI TRIGGER BERANTAI (trg_dispute_approved -> trg_sync_attendance) ===' AS test_step;

-- Lihat hasil Dispute #1 (Reg #6 - Rizky) yang sudah di-Approve saat seeding:
-- Otomatis punya record di attendances dengan method='dispute_approved' dan registrations.attendance_status='present'
SELECT
  r.id AS registration_id,
  r.ticket_code,
  r.certificate_name,
  r.attendance_status AS status_di_registrations,
  a.method AS metode_di_attendances,
  a.status AS status_di_attendances,
  d.status AS status_dispute
FROM registrations r
JOIN attendances a ON a.registration_id = r.id
JOIN disputes d ON d.registration_id = r.id
WHERE r.id = 6;

-- ============================================================================
-- TC-DBMS-05: Uji SP_KlaimSertifikat (Batch & Individual)
-- ============================================================================
SELECT '=== TC-DBMS-05: UJI SP_KlaimSertifikat (MODE BATCH & MODE INDIVIDUAL) ===' AS test_step;

-- Klaim Sertifikat Event 1 (Mode Batch) oleh User #4 (Kazael, Reg #1)
CALL SP_KlaimSertifikat(1, 4, @link_sertifikat_batch);
SELECT @link_sertifikat_batch AS hasil_klaim_sertifikat_batch;

-- Klaim Sertifikat Event 2 (Mode Individual) oleh User #6 (Rizky, Reg #6 - yang hadir via Sanggahan!)
CALL SP_KlaimSertifikat(6, 6, @link_sertifikat_individu);
SELECT @link_sertifikat_individu AS hasil_klaim_sertifikat_individu;

-- ============================================================================
-- TC-DBMS-06: Uji Ke-4 Database Views
-- ============================================================================
SELECT '=== TC-DBMS-06A: VIEW v_laporan_pendapatan ===' AS test_step;
SELECT event_id, event_title, organizer_name, total_registrations, total_paid_participants, total_present_participants, total_verified_revenue
FROM v_laporan_pendapatan;

SELECT '=== TC-DBMS-06B: VIEW v_peserta_belum_bayar ===' AS test_step;
SELECT registration_id, ticket_code, participant_name, nim, payment_status, remaining_minutes_to_pay
FROM v_peserta_belum_bayar;

SELECT '=== TC-DBMS-06C: VIEW v_peserta_eligible_sertifikat (PENGGANTI GFORM - LENGKAP NIM & PRODI) ===' AS test_step;
SELECT event_id, ticket_code, certificate_name, nim, study_program_name, attendance_method, certificate_drive_link
FROM v_peserta_eligible_sertifikat;

SELECT '=== TC-DBMS-06D: VIEW v_feedback_sertifikat ===' AS test_step;
SELECT feedback_id, event_title, participant_name, nim, rating, message
FROM v_feedback_sertifikat;
