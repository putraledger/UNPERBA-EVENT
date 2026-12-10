import { NextRequest, NextResponse } from "next/server";
import { pool, query } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { RowDataPacket } from "mysql2";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ registrations: [] });
    }

    await query(`CALL SP_ExpireUnpaidRegistrations(@exp_cnt);`);

    const registrations = await query<Record<string, unknown>[]>(
      `SELECT r.*,
              tc.name AS category_name,
              tc.price AS ticket_price,
              tc.event_id,
              e.title AS event_title,
              e.description AS event_description,
              e.type AS event_type,
              e.target AS event_target,
              e.start_date,
              e.end_date,
              e.location,
              e.wa_link,
              e.status AS event_status,
              e.cert_type,
              e.cert_batch_link,
              e.cert_publish_status,
              COALESCE(org.organization_name, org.name) AS organizer_name,
              u.nim,
              sp.name AS study_program_name,
              u.institution,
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
         JOIN users org ON org.id = e.created_by
         LEFT JOIN attendances a ON a.registration_id = r.id
         LEFT JOIN certificates c ON c.registration_id = r.id
        WHERE r.user_id = ?
        ORDER BY r.registered_at DESC, r.id DESC`,
      [user.id]
    );

    const payments = await query<Record<string, unknown>[]>(
      `SELECT p.*, pm.provider_name, pm.method_type
         FROM payments p
         JOIN payment_methods pm ON pm.id = p.payment_method_id
         JOIN registrations r ON r.id = p.registration_id
        WHERE r.user_id = ?
        ORDER BY p.created_at DESC`,
      [user.id]
    );

    const disputes = await query<Record<string, unknown>[]>(
      `SELECT d.*
         FROM disputes d
         JOIN registrations r ON r.id = d.registration_id
        WHERE r.user_id = ?
        ORDER BY d.created_at DESC`,
      [user.id]
    );

    const paymentMethods = await query<Record<string, unknown>[]>(
      `SELECT * FROM payment_methods WHERE is_active = 1`
    );

    const enriched = registrations.map((reg) => ({
      ...reg,
      payments: payments.filter((p) => p.registration_id === reg.id),
      disputes: disputes.filter((d) => d.registration_id === reg.id),
      available_payment_methods: paymentMethods.filter(
        (pm) => pm.event_id === reg.event_id
      ),
    }));

    return NextResponse.json({ registrations: enriched });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Database error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const conn = await pool.getConnection();
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Silakan login terlebih dahulu untuk mendaftar event." },
        { status: 401 }
      );
    }

    const body = await req.json();
    const { ticket_category_id, certificate_name } = body;

    if (!ticket_category_id) {
      return NextResponse.json(
        { error: "Silakan pilih kategori tiket terlebih dahulu." },
        { status: 400 }
      );
    }

    // Panggil Stored Procedure SP_DaftarEvent langsung di MariaDB!
    await conn.query(`CALL SP_DaftarEvent(?, ?, ?, @out_reg_id, @out_code);`, [
      user.id,
      Number(ticket_category_id),
      String(certificate_name || user.name).trim(),
    ]);

    const [outRows] = await conn.query<RowDataPacket[]>(
      `SELECT @out_reg_id AS registration_id, @out_code AS ticket_code;`
    );

    const out = outRows[0];
    return NextResponse.json({
      success: true,
      registration_id: out?.registration_id,
      ticket_code: out?.ticket_code,
      message: `Pendaftaran berhasil! Kode Tiket Anda: ${out?.ticket_code}`,
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error
        ? err.message
        : "Gagal memproses pendaftaran tiket.";
    return NextResponse.json({ error: message }, { status: 400 });
  } finally {
    conn.release();
  }
}
