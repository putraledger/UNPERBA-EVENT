import { NextRequest, NextResponse } from "next/server";
import { pool } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { saveUploadedFile } from "@/lib/storage";
import { RowDataPacket } from "mysql2";

export async function POST(req: NextRequest) {
  const conn = await pool.getConnection();
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const contentType = req.headers.get("content-type") || "";
    let registrationId = 0;
    let paymentMethodId = 0;
    let proofImagePath = "/uploads/payments/proof-reg-8.svg";

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      registrationId = Number(formData.get("registration_id"));
      paymentMethodId = Number(formData.get("payment_method_id"));
      const file = formData.get("proof_image");
      if (file && file instanceof File && file.size > 0) {
        proofImagePath = await saveUploadedFile(file, "payments");
      }
    } else {
      const body = await req.json();
      registrationId = Number(body.registration_id);
      paymentMethodId = Number(body.payment_method_id);
      if (body.proof_image) {
        proofImagePath = String(body.proof_image);
      }
    }

    if (!registrationId || !paymentMethodId) {
      return NextResponse.json(
        { error: "ID registrasi dan metode pembayaran wajib dipilih." },
        { status: 400 }
      );
    }

    await conn.beginTransaction();

    // Ambil harga resmi dari server (ticket_categories.price) agar tidak bisa dimanipulasi dari client
    const [regRows] = await conn.query<RowDataPacket[]>(
      `SELECT r.id, r.user_id, r.payment_status, tc.price
         FROM registrations r
         JOIN ticket_categories tc ON tc.id = r.ticket_category_id
        WHERE r.id = ?
        FOR UPDATE`,
      [registrationId]
    );

    const reg = regRows[0];
    if (!reg || reg.user_id !== user.id) {
      throw new Error("Tiket registrasi tidak ditemukan.");
    }

    if (reg.payment_status === "expired") {
      throw new Error(
        "Masa pembayaran 24 jam tiket ini telah berakhir (Expired). Silakan daftar ulang."
      );
    }

    await conn.query(
      `INSERT INTO payments (
         registration_id, payment_method_id, amount, proof_image, status
       ) VALUES (?, ?, ?, ?, 'pending')`,
      [registrationId, paymentMethodId, reg.price, proofImagePath]
    );

    await conn.query(
      `UPDATE registrations SET payment_status = 'pending' WHERE id = ?`,
      [registrationId]
    );

    await conn.commit();
    return NextResponse.json({
      success: true,
      proof_image: proofImagePath,
      message:
        "Bukti pembayaran berhasil diunggah dan sedang menunggu verifikasi panitia.",
    });
  } catch (err: unknown) {
    await conn.rollback();
    const message =
      err instanceof Error ? err.message : "Gagal mengunggah bukti pembayaran.";
    return NextResponse.json({ error: message }, { status: 400 });
  } finally {
    conn.release();
  }
}
