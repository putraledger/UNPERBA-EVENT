import { NextRequest, NextResponse } from "next/server";
import { pool, query } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { ResultSetHeader, RowDataPacket } from "mysql2";

export async function GET() {
  try {
    // Otomatis jalankan SP_ExpireUnpaidRegistrations setiap memuat katalog event
    await query(`CALL SP_ExpireUnpaidRegistrations(@expired_cnt);`);

    const events = await query<Record<string, unknown>[]>(
      `SELECT e.*,
              COALESCE(u.organization_name, u.name) AS organizer_name,
              u.email AS organizer_email
         FROM events e
         JOIN users u ON u.id = e.created_by
        ORDER BY FIELD(e.status, 'published', 'ongoing', 'completed', 'draft', 'cancelled'),
                 e.start_date ASC`
    );

    const ticketCategories = await query<Record<string, unknown>[]>(
      `SELECT * FROM ticket_categories ORDER BY price ASC, id ASC`
    );

    const paymentMethods = await query<Record<string, unknown>[]>(
      `SELECT * FROM payment_methods WHERE is_active = 1 ORDER BY id ASC`
    );

    const enriched = events.map((ev) => ({
      ...ev,
      ticket_categories: ticketCategories.filter(
        (tc) => tc.event_id === ev.id
      ),
      payment_methods: paymentMethods.filter((pm) => pm.event_id === ev.id),
    }));

    return NextResponse.json({ events: enriched });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Database error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const conn = await pool.getConnection();
  try {
    const user = await getCurrentUser();
    if (!user || (user.role !== "super_admin" && user.role !== "organizer")) {
      return NextResponse.json(
        { error: "Hanya Admin Pusat atau Panitia UKM yang dapat mengelola event." },
        { status: 403 }
      );
    }

    const body = await req.json();

    // Update status event (draft -> published -> ongoing -> completed -> cancelled)
    if (body.action === "update_status") {
      const { event_id, status } = body;
      await conn.query(`UPDATE events SET status = ? WHERE id = ?`, [
        status,
        Number(event_id),
      ]);
      return NextResponse.json({ success: true });
    }

    // Buat Event Baru beserta Kategori Tiket & Metode Pembayaran Manual dalam 1 Transaction
    await conn.beginTransaction();

    const {
      title,
      description,
      benefits,
      type,
      target,
      start_date,
      end_date,
      registration_deadline,
      location,
      wa_link,
      status,
      cert_type,
      ticket_categories,
      payment_methods,
    } = body;

    const [evRes] = await conn.query<ResultSetHeader>(
      `INSERT INTO events (
         created_by, title, description, benefits, banner_image,
         type, target, start_date, end_date, registration_deadline,
         location, wa_link, status, cert_type, cert_publish_status
       ) VALUES (?, ?, ?, ?, '/uploads/banners/event-techfest-2026.svg', ?, ?, ?, ?, ?, ?, ?, ?, ?, 'hidden')`,
      [
        user.id,
        String(title).trim(),
        String(description).trim(),
        String(benefits).trim(),
        type || "offline",
        target || "umum",
        start_date,
        end_date,
        registration_deadline,
        String(location).trim(),
        String(wa_link).trim(),
        status || "published",
        cert_type || "individual",
      ]
    );

    const newEventId = evRes.insertId;

    if (Array.isArray(ticket_categories) && ticket_categories.length > 0) {
      for (const tc of ticket_categories) {
        const q = Math.max(1, Number(tc.quota || 50));
        await conn.query(
          `INSERT INTO ticket_categories (event_id, name, price, quota, remaining_quota)
           VALUES (?, ?, ?, ?, ?)`,
          [
            newEventId,
            String(tc.name || "Tiket Reguler").trim(),
            Math.max(0, Number(tc.price || 0)),
            q,
            q,
          ]
        );
      }
    }

    if (Array.isArray(payment_methods) && payment_methods.length > 0) {
      for (const pm of payment_methods) {
        if (!pm.provider_name) continue;
        await conn.query(
          `INSERT INTO payment_methods (
             event_id, method_type, provider_name, account_number, account_name, qris_image, is_active
           ) VALUES (?, ?, ?, ?, ?, ?, 1)`,
          [
            newEventId,
            pm.method_type || "transfer",
            String(pm.provider_name).trim(),
            pm.account_number ? String(pm.account_number).trim() : null,
            pm.account_name ? String(pm.account_name).trim() : null,
            pm.method_type === "qris"
              ? pm.qris_image || "/uploads/qris/qris-hmif.svg"
              : null,
          ]
        );
      }
    }

    await conn.commit();
    return NextResponse.json({
      success: true,
      eventId: newEventId,
      message: "Event baru berhasil diterbitkan ke katalog kegiatan.",
    });
  } catch (err: unknown) {
    await conn.rollback();
    const message =
      err instanceof Error ? err.message : "Gagal menyimpan event.";
    return NextResponse.json({ error: message }, { status: 400 });
  } finally {
    conn.release();
  }
}

export async function PUT(req: NextRequest) {
  const conn = await pool.getConnection();
  try {
    const user = await getCurrentUser();
    if (!user || (user.role !== "super_admin" && user.role !== "organizer")) {
      return NextResponse.json(
        { error: "Hanya Admin Pusat atau Panitia UKM yang dapat mengubah event." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const {
      event_id,
      title,
      description,
      benefits,
      type,
      target,
      start_date,
      end_date,
      registration_deadline,
      location,
      wa_link,
      status,
      ticket_categories,
      payment_methods,
    } = body;

    const targetEventId = Number(event_id);
    if (!targetEventId) {
      return NextResponse.json(
        { error: "ID Event tidak valid." },
        { status: 400 }
      );
    }

    // Pastikan penyelenggara hanya bisa mengedit event miliknya sendiri (kecuali super_admin)
    const [existingRows] = await conn.query<RowDataPacket[]>(
      `SELECT id, created_by FROM events WHERE id = ? LIMIT 1`,
      [targetEventId]
    );
    if (!existingRows[0]) {
      return NextResponse.json(
        { error: "Data event tidak ditemukan." },
        { status: 404 }
      );
    }
    if (
      user.role !== "super_admin" &&
      Number(existingRows[0].created_by) !== user.id
    ) {
      return NextResponse.json(
        { error: "Anda tidak memiliki izin mengubah event milik UKM lain." },
        { status: 403 }
      );
    }

    await conn.beginTransaction();

    await conn.query(
      `UPDATE events
          SET title = ?,
              description = ?,
              benefits = ?,
              type = ?,
              target = ?,
              start_date = ?,
              end_date = ?,
              registration_deadline = ?,
              location = ?,
              wa_link = ?,
              status = COALESCE(?, status)
        WHERE id = ?`,
      [
        String(title).trim(),
        String(description).trim(),
        String(benefits).trim(),
        type || "offline",
        target || "umum",
        start_date,
        end_date,
        registration_deadline,
        String(location).trim(),
        String(wa_link).trim(),
        status || null,
        targetEventId,
      ]
    );

    // Update atau Insert Kategori Tiket dengan menjaga selisih kuota terpakai
    if (Array.isArray(ticket_categories) && ticket_categories.length > 0) {
      for (const tc of ticket_categories) {
        const newQuota = Math.max(1, Number(tc.quota || 50));
        const newPrice = Math.max(0, Number(tc.price || 0));
        const newName = String(tc.name || "Tiket Reguler").trim();

        if (tc.id) {
          const [tcRows] = await conn.query<RowDataPacket[]>(
            `SELECT quota, remaining_quota FROM ticket_categories WHERE id = ? AND event_id = ? LIMIT 1`,
            [Number(tc.id), targetEventId]
          );
          if (tcRows[0]) {
            const usedSeats = Math.max(
              0,
              Number(tcRows[0].quota) - Number(tcRows[0].remaining_quota)
            );
            const adjustedQuota = Math.max(newQuota, usedSeats);
            const adjustedRemaining = Math.max(0, adjustedQuota - usedSeats);
            await conn.query(
              `UPDATE ticket_categories
                  SET name = ?, price = ?, quota = ?, remaining_quota = ?
                WHERE id = ? AND event_id = ?`,
              [
                newName,
                newPrice,
                adjustedQuota,
                adjustedRemaining,
                Number(tc.id),
                targetEventId,
              ]
            );
          }
        } else {
          await conn.query(
            `INSERT INTO ticket_categories (event_id, name, price, quota, remaining_quota)
             VALUES (?, ?, ?, ?, ?)`,
            [targetEventId, newName, newPrice, newQuota, newQuota]
          );
        }
      }
    }

    // Update atau Insert Metode Pembayaran Manual
    if (Array.isArray(payment_methods)) {
      for (const pm of payment_methods) {
        if (!pm.provider_name || !String(pm.provider_name).trim()) continue;
        if (pm.id) {
          await conn.query(
            `UPDATE payment_methods
                SET method_type = ?,
                    provider_name = ?,
                    account_number = ?,
                    account_name = ?,
                    is_active = 1
              WHERE id = ? AND event_id = ?`,
            [
              pm.method_type || "transfer",
              String(pm.provider_name).trim(),
              pm.account_number ? String(pm.account_number).trim() : null,
              pm.account_name ? String(pm.account_name).trim() : null,
              Number(pm.id),
              targetEventId,
            ]
          );
        } else {
          await conn.query(
            `INSERT INTO payment_methods (
               event_id, method_type, provider_name, account_number, account_name, qris_image, is_active
             ) VALUES (?, ?, ?, ?, ?, ?, 1)`,
            [
              targetEventId,
              pm.method_type || "transfer",
              String(pm.provider_name).trim(),
              pm.account_number ? String(pm.account_number).trim() : null,
              pm.account_name ? String(pm.account_name).trim() : null,
              pm.method_type === "qris"
                ? pm.qris_image || "/uploads/qris/qris-hmif.svg"
                : null,
            ]
          );
        }
      }
    }

    await conn.commit();
    return NextResponse.json({
      success: true,
      message: "Perubahan data event berhasil disimpan.",
    });
  } catch (err: unknown) {
    await conn.rollback();
    const message =
      err instanceof Error ? err.message : "Gagal memperbarui data event.";
    return NextResponse.json({ error: message }, { status: 400 });
  } finally {
    conn.release();
  }
}

export async function DELETE(req: NextRequest) {
  const conn = await pool.getConnection();
  try {
    const user = await getCurrentUser();
    if (!user || (user.role !== "super_admin" && user.role !== "organizer")) {
      return NextResponse.json(
        { error: "Hanya Admin Pusat atau Panitia UKM yang dapat menghapus event." },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(req.url);
    const eventId = Number(searchParams.get("event_id"));
    if (!eventId) {
      return NextResponse.json(
        { error: "ID Event wajib disertakan." },
        { status: 400 }
      );
    }

    const [evRows] = await conn.query<RowDataPacket[]>(
      `SELECT id, title, created_by FROM events WHERE id = ? LIMIT 1`,
      [eventId]
    );
    if (!evRows[0]) {
      return NextResponse.json(
        { error: "Event tidak ditemukan." },
        { status: 404 }
      );
    }
    if (
      user.role !== "super_admin" &&
      Number(evRows[0].created_by) !== user.id
    ) {
      return NextResponse.json(
        { error: "Anda tidak dapat menghapus event milik penyelenggara lain." },
        { status: 403 }
      );
    }

    await conn.beginTransaction();

    // Hapus seluruh data turunan event secara berurutan dalam 1 Transaction agar tidak melanggar FK constraint
    await conn.query(
      `DELETE p FROM payments p
       JOIN registrations r ON r.id = p.registration_id
       JOIN ticket_categories tc ON tc.id = r.ticket_category_id
       WHERE tc.event_id = ?`,
      [eventId]
    );
    await conn.query(
      `DELETE d FROM disputes d
       JOIN registrations r ON r.id = d.registration_id
       JOIN ticket_categories tc ON tc.id = r.ticket_category_id
       WHERE tc.event_id = ?`,
      [eventId]
    );
    await conn.query(
      `DELETE a FROM attendances a
       JOIN registrations r ON r.id = a.registration_id
       JOIN ticket_categories tc ON tc.id = r.ticket_category_id
       WHERE tc.event_id = ?`,
      [eventId]
    );
    await conn.query(
      `DELETE c FROM certificates c
       JOIN registrations r ON r.id = c.registration_id
       JOIN ticket_categories tc ON tc.id = r.ticket_category_id
       WHERE tc.event_id = ?`,
      [eventId]
    );
    await conn.query(
      `DELETE r FROM registrations r
       JOIN ticket_categories tc ON tc.id = r.ticket_category_id
       WHERE tc.event_id = ?`,
      [eventId]
    );
    await conn.query(`DELETE FROM feedbacks WHERE event_id = ?`, [eventId]);
    await conn.query(`DELETE FROM payment_methods WHERE event_id = ?`, [
      eventId,
    ]);
    await conn.query(`DELETE FROM ticket_categories WHERE event_id = ?`, [
      eventId,
    ]);
    await conn.query(`DELETE FROM events WHERE id = ?`, [eventId]);

    await conn.commit();
    return NextResponse.json({
      success: true,
      message: `Event '${evRows[0].title}' telah berhasil dihapus dari sistem.`,
    });
  } catch (err: unknown) {
    await conn.rollback();
    const message =
      err instanceof Error ? err.message : "Gagal menghapus event.";
    return NextResponse.json({ error: message }, { status: 400 });
  } finally {
    conn.release();
  }
}
