import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { pool, query } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { RowDataPacket } from "mysql2";

export async function GET() {
  try {
    const currentUser = await getCurrentUser();
    if (
      !currentUser ||
      (currentUser.role !== "super_admin" && currentUser.role !== "organizer")
    ) {
      return NextResponse.json(
        { error: "Akses ditolak. Khusus Admin atau Penyelenggara." },
        { status: 403 }
      );
    }

    const isOrganizer = currentUser.role === "organizer";
    const orgFilterParams = isOrganizer ? [currentUser.id] : [];

    // 1. Ke-4 Database Views (tetap terhubung langsung ke View di MariaDB)
    const viewPendapatan = await query(
      `SELECT * FROM v_laporan_pendapatan ${
        isOrganizer ? "WHERE organizer_user_id = ?" : ""
      } ORDER BY event_id ASC`,
      orgFilterParams
    );

    const viewBelumBayar = await query(
      `SELECT vb.*
         FROM v_peserta_belum_bayar vb
         JOIN events e ON e.id = vb.event_id
        ${isOrganizer ? "WHERE e.created_by = ?" : ""}
        ORDER BY vb.registered_at DESC`,
      orgFilterParams
    );

    const viewEligibleSertifikat = await query(
      `SELECT ve.*
         FROM v_peserta_eligible_sertifikat ve
         JOIN events e ON e.id = ve.event_id
        ${isOrganizer ? "WHERE e.created_by = ?" : ""}
        ORDER BY ve.event_id ASC, ve.registration_id ASC`,
      orgFilterParams
    );

    const viewFeedbackSertifikat = await query(
      `SELECT * FROM v_feedback_sertifikat ${
        isOrganizer ? "WHERE organizer_user_id = ?" : ""
      } ORDER BY created_at DESC`,
      orgFilterParams
    );

    // 2. Semua Feedback
    const allFeedbacks = await query(
      `SELECT f.*, e.title AS event_title, u.name AS participant_name, u.nim, sp.name AS study_program_name, u.email, u.phone_wa
         FROM feedbacks f
         JOIN users u ON u.id = f.user_id
         LEFT JOIN study_programs sp ON sp.id = u.study_program_id
         JOIN events e ON e.id = f.event_id
        ${isOrganizer ? "WHERE e.created_by = ?" : ""}
        ORDER BY f.created_at DESC`,
      orgFilterParams
    );

    // 3. Antrean & Riwayat Pembayaran Manual
    const paymentsQueue = await query(
      `SELECT p.*,
              r.ticket_code,
              r.certificate_name,
              r.payment_status AS registration_payment_status,
              r.payment_deadline,
              u.name AS participant_name,
              u.nim,
              u.user_type,
              sp.name AS study_program_name,
              u.phone_wa,
              e.id AS event_id,
              e.title AS event_title,
              tc.name AS category_name,
              pm.provider_name,
              pm.method_type
         FROM payments p
         JOIN registrations r ON r.id = p.registration_id
         JOIN users u ON u.id = r.user_id
         LEFT JOIN study_programs sp ON sp.id = u.study_program_id
         JOIN ticket_categories tc ON tc.id = r.ticket_category_id
         JOIN events e ON e.id = tc.event_id
         JOIN payment_methods pm ON pm.id = p.payment_method_id
        ${isOrganizer ? "WHERE e.created_by = ?" : ""}
        ORDER BY FIELD(p.status, 'pending', 'rejected', 'verified'), p.created_at DESC`,
      orgFilterParams
    );

    // 4. Antrean & Riwayat Sanggahan Kehadiran
    const disputesQueue = await query(
      `SELECT d.*,
              r.ticket_code,
              r.certificate_name,
              r.attendance_status,
              u.name AS participant_name,
              u.nim,
              u.user_type,
              sp.name AS study_program_name,
              u.phone_wa,
              e.id AS event_id,
              e.title AS event_title,
              e.type AS event_type,
              e.location
         FROM disputes d
         JOIN registrations r ON r.id = d.registration_id
         JOIN users u ON u.id = r.user_id
         LEFT JOIN study_programs sp ON sp.id = u.study_program_id
         JOIN ticket_categories tc ON tc.id = r.ticket_category_id
         JOIN events e ON e.id = tc.event_id
        ${isOrganizer ? "WHERE e.created_by = ?" : ""}
        ORDER BY FIELD(d.status, 'pending', 'approved', 'rejected'), d.created_at DESC`,
      orgFilterParams
    );

    // 5. Daftar Seluruh Registrasi Lunas untuk Presensi Offline / Verifikasi Bukti Online
    const attendanceRoster = await query(
      `SELECT r.id AS registration_id,
              r.ticket_code,
              r.certificate_name,
              r.payment_status,
              r.attendance_status,
              u.id AS user_id,
              u.name AS participant_name,
              u.nim,
              u.user_type,
              sp.name AS study_program_name,
              u.institution,
              u.phone_wa,
              e.id AS event_id,
              e.title AS event_title,
              e.type AS event_type,
              e.status AS event_status,
              a.id AS attendance_id,
              a.method AS attendance_method,
              a.proof_image AS attendance_proof_image,
              a.status AS attendance_record_status,
              a.notes AS attendance_notes,
              a.check_in_time,
              c.drive_link AS individual_drive_link,
              c.claimed_at
         FROM registrations r
         JOIN users u ON u.id = r.user_id
         LEFT JOIN study_programs sp ON sp.id = u.study_program_id
         JOIN ticket_categories tc ON tc.id = r.ticket_category_id
         JOIN events e ON e.id = tc.event_id
         LEFT JOIN attendances a ON a.registration_id = r.id
         LEFT JOIN certificates c ON c.registration_id = r.id
        WHERE r.payment_status = 'paid'
        ${isOrganizer ? "AND e.created_by = ?" : ""}
        ORDER BY FIELD(r.attendance_status, 'pending', 'absent', 'present'), r.id DESC`,
      orgFilterParams
    );

    // 6. Daftar Akun Penyelenggara / UKM / HIMA (Eksklusif Admin Pusat)
    const organizers =
      currentUser.role === "super_admin"
        ? await query(
            `SELECT u.id, u.name, u.email, u.role, u.organization_name, u.phone_wa, u.is_active, u.created_at,
                    u.study_program_id,
                    sp.name AS study_program_name,
                    COUNT(e.id) AS total_events
               FROM users u
               LEFT JOIN study_programs sp ON sp.id = u.study_program_id
               LEFT JOIN events e ON e.created_by = u.id
              WHERE u.role IN ('super_admin', 'organizer')
              GROUP BY u.id
              ORDER BY u.role ASC, u.id ASC`
          )
        : [];

    return NextResponse.json({
      views: {
        v_laporan_pendapatan: viewPendapatan,
        v_peserta_belum_bayar: viewBelumBayar,
        v_peserta_eligible_sertifikat: viewEligibleSertifikat,
        v_feedback_sertifikat: viewFeedbackSertifikat,
      },
      allFeedbacks,
      paymentsQueue,
      disputesQueue,
      attendanceRoster,
      organizers,
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Gagal memuat data operasional.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const conn = await pool.getConnection();
  try {
    const admin = await getCurrentUser();
    if (!admin || (admin.role !== "super_admin" && admin.role !== "organizer")) {
      return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
    }
    const adminId = admin.id;

    const body = await req.json();
    const { action } = body;

    // 1. Verifikasi Pembayaran Manual (CALL SP_VerifikasiPembayaran)
    if (action === "verify_payment") {
      const { payment_id, decision, reason } = body;
      await conn.query(`CALL SP_VerifikasiPembayaran(?, ?, ?, ?);`, [
        Number(payment_id),
        adminId,
        decision,
        reason || null,
      ]);

      return NextResponse.json({
        success: true,
        message:
          decision === "verified"
            ? "Pembayaran berhasil diverifikasi. Tiket peserta telah aktif dan tautan Grup WhatsApp kini terbuka."
            : "Bukti pembayaran ditolak. Peserta telah diberi perpanjangan waktu 12 jam untuk mengunggah ulang bukti transfer.",
      });
    }

    // 2. Presensi Offline Manual / Verifikasi Bukti Online (Memicu Trigger)
    if (action === "verify_attendance") {
      const { registration_id, status, method, notes } = body;
      await conn.query(
        `INSERT INTO attendances (
           registration_id, method, status, notes, verified_by, check_in_time
         ) VALUES (?, ?, ?, ?, ?, NOW())
         ON DUPLICATE KEY UPDATE
           status = VALUES(status),
           notes = COALESCE(VALUES(notes), notes),
           verified_by = VALUES(verified_by),
           check_in_time = NOW()`,
        [
          Number(registration_id),
          method || "offline_admin",
          status || "verified",
          notes || "Diverifikasi oleh panitia",
          adminId,
        ]
      );

      return NextResponse.json({
        success: true,
        message:
          status === "verified"
            ? "Status kehadiran peserta berhasil diperbarui menjadi Hadir."
            : "Status kehadiran peserta diubah menjadi Tidak Hadir.",
      });
    }

    // 3. Import CSV Daftar Hadir Fisik Offline (Dalam 1 Transaction)
    if (action === "import_offline_csv") {
      const { event_id, csv_text } = body;
      const lines = String(csv_text || "")
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter((l) => l && !l.toLowerCase().startsWith("ticket_code"));

      if (lines.length === 0) {
        return NextResponse.json(
          { error: "Daftar kode tiket pada berkas CSV masih kosong." },
          { status: 400 }
        );
      }

      await conn.beginTransaction();
      let count = 0;

      for (const line of lines) {
        const ticketCode = line.split(",")[0].trim();
        const [rows] = await conn.query<RowDataPacket[]>(
          `SELECT r.id, r.payment_status
             FROM registrations r
             JOIN ticket_categories tc ON tc.id = r.ticket_category_id
            WHERE r.ticket_code = ? AND tc.event_id = ?
            LIMIT 1`,
          [ticketCode, Number(event_id)]
        );

        const reg = rows[0];
        if (!reg) {
          throw new Error(
            `Proses import dibatalkan karena kode tiket '${ticketCode}' tidak ditemukan pada acara ini.`
          );
        }
        if (reg.payment_status !== "paid") {
          throw new Error(
            `Proses import dibatalkan karena tiket '${ticketCode}' belum berstatus lunas.`
          );
        }

        await conn.query(
          `INSERT INTO attendances (registration_id, method, status, notes, verified_by, check_in_time)
           VALUES (?, 'offline_admin', 'verified', 'Import CSV Daftar Hadir Fisik', ?, NOW())
           ON DUPLICATE KEY UPDATE
             method = 'offline_admin',
             status = 'verified',
             notes = 'Import CSV Daftar Hadir Fisik',
             verified_by = VALUES(verified_by),
             check_in_time = NOW()`,
          [reg.id, adminId]
        );
        count++;
      }

      await conn.commit();
      return NextResponse.json({
        success: true,
        message: `Berhasil mengimpor daftar hadir untuk ${count} peserta.`,
      });
    }

    // 4. Keputusan Sanggahan Kehadiran (Memicu Trigger trg_dispute_approved -> trg_sync_attendance)
    if (action === "review_dispute") {
      const { dispute_id, status, admin_note } = body;
      await conn.query(
        `UPDATE disputes
            SET status = ?,
                admin_note = ?,
                reviewed_by = ?,
                reviewed_at = NOW()
          WHERE id = ?`,
        [
          status,
          String(
            admin_note ||
              (status === "approved"
                ? "Bukti kehadiran fisik valid dan disetujui panitia."
                : "Bukti kehadiran belum memenuhi syarat verifikasi.")
          ).trim(),
          adminId,
          Number(dispute_id),
        ]
      );

      return NextResponse.json({
        success: true,
        message:
          status === "approved"
            ? "Sanggahan disetujui. Status kehadiran peserta otomatis diperbarui menjadi Hadir."
            : "Sanggahan kehadiran telah ditolak.",
      });
    }

    // 5. Publikasi Sertifikat (Gabungan 1 Link vs Individu CSV Transaction)
    if (action === "publish_certificates") {
      const { event_id, cert_type, cert_batch_link, csv_rows } = body;
      const targetEventId = Number(event_id);

      await conn.beginTransaction();

      await conn.query(`UPDATE events SET status = 'completed' WHERE id = ?`, [
        targetEventId,
      ]);

      if (cert_type === "batch") {
        if (!cert_batch_link || !String(cert_batch_link).trim()) {
          throw new Error("Tautan folder Google Drive gabungan wajib diisi.");
        }
        await conn.query(
          `UPDATE events
              SET cert_type = 'batch',
                  cert_batch_link = ?,
                  cert_publish_status = 'published'
            WHERE id = ?`,
          [String(cert_batch_link).trim(), targetEventId]
        );
        await conn.commit();
        return NextResponse.json({
          success: true,
          message:
            "Sertifikat (Mode Gabungan) berhasil dipublikasikan dan kini dapat diklaim oleh peserta yang hadir.",
        });
      } else {
        const lines = String(csv_rows || "")
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter((l) => l && !l.toLowerCase().startsWith("ticket_code"));

        let importedCount = 0;
        for (const line of lines) {
          const parts = line.split(",");
          const code = (parts[0] || "").trim();
          const link = parts.slice(1).join(",").trim();
          await conn.query(`CALL SP_InputSertifikatIndividu(?, ?, ?);`, [
            targetEventId,
            code,
            link,
          ]);
          importedCount++;
        }

        await conn.query(
          `UPDATE events
              SET cert_type = 'individual',
                  cert_publish_status = 'published'
            WHERE id = ?`,
          [targetEventId]
        );

        await conn.commit();
        return NextResponse.json({
          success: true,
          message: `${importedCount} tautan sertifikat individu berhasil disimpan dan dipublikasikan ke peserta.`,
        });
      }
    }

    // 6. Segarkan Tiket Kedaluwarsa >24 Jam (SP_ExpireUnpaidRegistrations)
    if (action === "run_auto_expire") {
      await conn.query(`CALL SP_ExpireUnpaidRegistrations(@out_expired);`);
      const [rows] = await conn.query<RowDataPacket[]>(
        `SELECT @out_expired AS expired_count;`
      );
      const cnt = rows[0]?.expired_count || 0;

      return NextResponse.json({
        success: true,
        expired_count: cnt,
        message:
          cnt > 0
            ? `${cnt} tiket yang melewati batas 24 jam berhasil ditandai kedaluwarsa dan kuotanya telah dikembalikan.`
            : "Tidak ada tiket yang melewati batas pembayaran 24 jam saat ini.",
      });
    }

    // 7. Manajemen Akun Panitia UKM / HIMA (Eksklusif Admin Pusat)
    if (action === "create_organizer") {
      if (admin.role !== "super_admin") {
        return NextResponse.json(
          { error: "Hanya Admin Pusat yang dapat membuat akun penyelenggara." },
          { status: 403 }
        );
      }
      const {
        name,
        organization_name,
        email,
        phone_wa,
        password,
        study_program_id,
      } = body;
      if (!name || !organization_name || !email || !phone_wa) {
        return NextResponse.json(
          {
            error:
              "Nama penanggung jawab, nama organisasi/UKM, email, dan nomor WhatsApp wajib diisi.",
          },
          { status: 400 }
        );
      }
      const hash = await bcrypt.hash(String(password || "password123"), 10);
      await conn.query(
        `INSERT INTO users (
           name, email, password_hash, role, user_type,
           study_program_id, organization_name, institution, phone_wa, is_active
         ) VALUES (?, ?, ?, 'organizer', 'umum', ?, ?, 'Universitas Perwira Purbalingga', ?, 1)`,
        [
          String(name).trim(),
          String(email).trim(),
          hash,
          study_program_id ? Number(study_program_id) : null,
          String(organization_name).trim(),
          String(phone_wa).trim(),
        ]
      );
      return NextResponse.json({
        success: true,
        message: `Akun penyelenggara '${organization_name}' berhasil ditambahkan.`,
      });
    }

    if (action === "toggle_organizer") {
      if (admin.role !== "super_admin") {
        return NextResponse.json(
          { error: "Hanya Admin Pusat yang dapat mengubah status akun UKM." },
          { status: 403 }
        );
      }
      const { organizer_id, is_active } = body;
      await conn.query(
        `UPDATE users SET is_active = ? WHERE id = ? AND role = 'organizer'`,
        [is_active ? 1 : 0, Number(organizer_id)]
      );
      return NextResponse.json({
        success: true,
        message: is_active
          ? "Akun penyelenggara telah diaktifkan kembali."
          : "Akun penyelenggara berhasil dinonaktifkan.",
      });
    }

    if (action === "update_organizer") {
      if (admin.role !== "super_admin") {
        return NextResponse.json(
          { error: "Hanya Admin Pusat yang dapat mengedit akun UKM/HIMA." },
          { status: 403 }
        );
      }
      const {
        organizer_id,
        name,
        organization_name,
        email,
        phone_wa,
        study_program_id,
        password,
      } = body;

      if (!organizer_id || !name || !organization_name || !email || !phone_wa) {
        return NextResponse.json(
          {
            error:
              "Nama UKM, penanggung jawab, email, dan nomor WhatsApp wajib diisi.",
          },
          { status: 400 }
        );
      }

      if (password && String(password).trim().length > 0) {
        const hash = await bcrypt.hash(String(password).trim(), 10);
        await conn.query(
          `UPDATE users
              SET name = ?,
                  organization_name = ?,
                  email = ?,
                  phone_wa = ?,
                  study_program_id = ?,
                  password_hash = ?
            WHERE id = ? AND role = 'organizer'`,
          [
            String(name).trim(),
            String(organization_name).trim(),
            String(email).trim(),
            String(phone_wa).trim(),
            study_program_id ? Number(study_program_id) : null,
            hash,
            Number(organizer_id),
          ]
        );
      } else {
        await conn.query(
          `UPDATE users
              SET name = ?,
                  organization_name = ?,
                  email = ?,
                  phone_wa = ?,
                  study_program_id = ?
            WHERE id = ? AND role = 'organizer'`,
          [
            String(name).trim(),
            String(organization_name).trim(),
            String(email).trim(),
            String(phone_wa).trim(),
            study_program_id ? Number(study_program_id) : null,
            Number(organizer_id),
          ]
        );
      }

      return NextResponse.json({
        success: true,
        message: `Data akun penyelenggara '${organization_name}' berhasil diperbarui.`,
      });
    }

    if (action === "delete_organizer") {
      if (admin.role !== "super_admin") {
        return NextResponse.json(
          { error: "Hanya Admin Pusat yang dapat menghapus akun UKM/HIMA." },
          { status: 403 }
        );
      }
      const { organizer_id } = body;
      const targetOrgId = Number(organizer_id);

      await conn.beginTransaction();

      // Alihkan kepemilikan event milik UKM ini ke Admin Pusat agar tidak melanggar Foreign Key
      await conn.query(
        `UPDATE events SET created_by = ? WHERE created_by = ?`,
        [adminId, targetOrgId]
      );

      await conn.query(
        `DELETE FROM users WHERE id = ? AND role = 'organizer'`,
        [targetOrgId]
      );

      await conn.commit();

      return NextResponse.json({
        success: true,
        message: "Akun penyelenggara UKM/HIMA berhasil dihapus dari sistem.",
      });
    }

    return NextResponse.json(
      { error: "Aksi tidak dikenali." },
      { status: 400 }
    );
  } catch (err: unknown) {
    await conn.rollback();
    const message =
      err instanceof Error ? err.message : "Gagal memproses permintaan.";
    return NextResponse.json({ error: message }, { status: 400 });
  } finally {
    conn.release();
  }
}
