import { NextRequest, NextResponse } from "next/server";
import { pool, query } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { RowDataPacket } from "mysql2";

export async function POST(req: NextRequest) {
  const conn = await pool.getConnection();
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();

    if (body.action === "feedback") {
      const { event_id, category, rating, message } = body;
      if (!event_id || !message || !String(message).trim()) {
        return NextResponse.json(
          { error: "Pesan evaluasi atau kendala wajib diisi." },
          { status: 400 }
        );
      }

      await query(
        `INSERT INTO feedbacks (user_id, event_id, category, rating, message, created_at)
         VALUES (?, ?, ?, ?, ?, NOW())`,
        [
          user.id,
          Number(event_id),
          category || "sertifikat",
          Math.min(5, Math.max(1, Number(rating || 5))),
          String(message).trim(),
        ]
      );

      return NextResponse.json({
        success: true,
        message:
          "Terima kasih! Evaluasi dan masukan Anda telah diteruskan ke panitia acara.",
      });
    }

    const registrationId = Number(body.registration_id);
    if (!registrationId) {
      return NextResponse.json(
        { error: "ID tiket tidak valid." },
        { status: 400 }
      );
    }

    await conn.query(`CALL SP_KlaimSertifikat(?, ?, @out_drive_link);`, [
      registrationId,
      user.id,
    ]);

    const [rows] = await conn.query<RowDataPacket[]>(
      `SELECT @out_drive_link AS drive_link;`
    );

    const driveLink = rows[0]?.drive_link;
    return NextResponse.json({
      success: true,
      drive_link: driveLink,
      message: "E-Sertifikat Anda berhasil diverifikasi dan siap diunduh.",
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Gagal mengklaim sertifikat.";
    return NextResponse.json({ error: message }, { status: 400 });
  } finally {
    conn.release();
  }
}
