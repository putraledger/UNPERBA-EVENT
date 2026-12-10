import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/db";

export async function GET(req: NextRequest) {
  try {
    const eventId = req.nextUrl.searchParams.get("event_id");

    let sql = `SELECT * FROM v_peserta_eligible_sertifikat`;
    const params: unknown[] = [];

    if (eventId && Number(eventId) > 0) {
      sql += ` WHERE event_id = ?`;
      params.push(Number(eventId));
    }
    sql += ` ORDER BY event_id ASC, registration_id ASC`;

    const rows = await query<Record<string, unknown>[]>(sql, params);

    const headers = [
      "ticket_code",
      "certificate_name",
      "nim",
      "study_program_name",
      "institution",
      "email",
      "phone_wa",
      "event_title",
      "attendance_method",
      "certificate_drive_link",
    ];

    const escapeCsv = (val: unknown) => {
      if (val === null || val === undefined) return "";
      const str = String(val);
      if (str.includes(",") || str.includes('"') || str.includes("\n")) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    const csvLines = [
      headers.join(","),
      ...rows.map((r) => headers.map((h) => escapeCsv(r[h])).join(",")),
    ];

    const csvContent = csvLines.join("\r\n");

    return new NextResponse(csvContent, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="UNPERBA_Peserta_Eligible_Sertifikat${
          eventId ? `_Event_${eventId}` : ""
        }.csv"`,
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Export CSV error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
