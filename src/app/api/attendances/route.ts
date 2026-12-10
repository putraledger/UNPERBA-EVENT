import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { saveUploadedFile } from "@/lib/storage";

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const contentType = req.headers.get("content-type") || "";
    let action = "online_proof";
    let registrationId = 0;
    let reason = "";
    let proofImagePath = "";

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      action = String(formData.get("action") || "online_proof");
      registrationId = Number(formData.get("registration_id"));
      reason = String(formData.get("reason") || "");
      const file = formData.get("proof_image");
      if (file && file instanceof File && file.size > 0) {
        proofImagePath = await saveUploadedFile(
          file,
          action === "dispute" ? "disputes" : "attendances"
        );
      }
    } else {
      const body = await req.json();
      action = String(body.action || "online_proof");
      registrationId = Number(body.registration_id);
      reason = String(body.reason || "");
      proofImagePath = String(body.proof_image || "");
    }

    if (action === "online_proof") {
      const finalImg =
        proofImagePath || "/uploads/attendances/zoom-kazael.svg";
      await query(
        `INSERT INTO attendances (
           registration_id, method, proof_image, status, notes, check_in_time
         ) VALUES (?, 'online_upload', ?, 'pending', 'Menunggu pemeriksaan bukti foto daring oleh panitia', NOW())
         ON DUPLICATE KEY UPDATE
           method = 'online_upload',
           proof_image = VALUES(proof_image),
           status = 'pending',
           notes = 'Unggah ulang bukti foto daring oleh peserta',
           check_in_time = NOW()`,
        [registrationId, finalImg]
      );

      return NextResponse.json({
        success: true,
        message:
          "Bukti kehadiran daring berhasil dikirim dan sedang menunggu verifikasi panitia.",
      });
    }

    if (action === "dispute") {
      if (!reason.trim()) {
        return NextResponse.json(
          { error: "Alasan kronologi sanggahan kehadiran wajib diisi." },
          { status: 400 }
        );
      }

      const existing = await query<Array<{ id: number }>>(
        `SELECT id FROM disputes WHERE registration_id = ? AND status = 'pending' LIMIT 1`,
        [registrationId]
      );
      if (existing.length > 0) {
        return NextResponse.json(
          {
            error:
              "Anda masih memiliki pengajuan sanggahan yang sedang ditinjau panitia.",
          },
          { status: 400 }
        );
      }

      const finalImg =
        proofImagePath || "/uploads/disputes/bukti-selfie-dimas.svg";

      await query(
        `INSERT INTO disputes (registration_id, reason, proof_image, status, created_at)
         VALUES (?, ?, ?, 'pending', NOW())`,
        [registrationId, reason.trim(), finalImg]
      );

      return NextResponse.json({
        success: true,
        message:
          "Sanggahan kehadiran berhasil diajukan dan akan segera diperiksa panitia.",
      });
    }

    return NextResponse.json({ error: "Aksi tidak valid." }, { status: 400 });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Gagal memproses kehadiran.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
