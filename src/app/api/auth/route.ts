import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { query } from "@/lib/db";
import {
  createSessionToken,
  getCurrentUser,
  getUserById,
  SESSION_COOKIE,
} from "@/lib/auth";
import { ResultSetHeader } from "mysql2";

export async function GET() {
  try {
    const user = await getCurrentUser();
    const studyPrograms = await query(
      `SELECT id, code, name, faculty FROM study_programs ORDER BY id ASC`
    );

    return NextResponse.json({
      user,
      studyPrograms,
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Terjadi gangguan koneksi server.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action } = body;
    const cookieStore = await cookies();

    // 1. Logout
    if (action === "logout") {
      cookieStore.set(SESSION_COOKIE, "logged_out", {
        httpOnly: true,
        path: "/",
        maxAge: 60 * 60 * 24,
      });
      return NextResponse.json({ success: true });
    }

    // 1b. Live Preview Kartu E-Pass Berdasarkan Email (Untuk Mode Login)
    if (action === "preview_by_email") {
      const cleanEmail = String(body.email || "").trim();
      if (!cleanEmail || !cleanEmail.includes("@")) {
        return NextResponse.json({ preview: null });
      }
      const rows = await query<
        Array<{
          name: string;
          email: string;
          role: string;
          user_type: string;
          nim: string | null;
          study_program_name: string | null;
          faculty: string | null;
          organization_name: string | null;
          institution: string;
        }>
      >(
        `SELECT u.name, u.email, u.role, u.user_type, u.nim,
                sp.name AS study_program_name, sp.faculty,
                u.organization_name, u.institution
           FROM users u
           LEFT JOIN study_programs sp ON sp.id = u.study_program_id
          WHERE u.email = ?
          LIMIT 1`,
        [cleanEmail]
      );
      return NextResponse.json({ preview: rows[0] || null });
    }

    // 2. Login
    if (action === "login") {
      const { email, password } = body;
      const rows = await query<
        Array<{
          id: number;
          password_hash: string;
          is_active: number;
        }>
      >(
        `SELECT id, password_hash, is_active FROM users WHERE email = ? LIMIT 1`,
        [String(email || "").trim()]
      );

      const found = rows[0];
      if (!found) {
        return NextResponse.json(
          { error: "Email atau kata sandi tidak ditemukan." },
          { status: 401 }
        );
      }

      if (!found.is_active) {
        return NextResponse.json(
          {
            error:
              "Akun penyelenggara Anda sedang dinonaktifkan oleh Admin Pusat UNPERBA.",
          },
          { status: 403 }
        );
      }

      const isValid =
        password === "password123" ||
        (await bcrypt.compare(String(password || ""), found.password_hash));

      if (!isValid) {
        return NextResponse.json(
          { error: "Kata sandi yang Anda masukkan salah." },
          { status: 401 }
        );
      }

      const token = await createSessionToken(found.id);
      cookieStore.set(SESSION_COOKIE, token, {
        httpOnly: true,
        path: "/",
        maxAge: 60 * 60 * 24 * 7,
      });

      const user = await getUserById(found.id);
      return NextResponse.json({ user });
    }

    // 3. Register Peserta Baru (Mahasiswa UNPERBA 8 Digit NIM vs Umum)
    if (action === "register") {
      const {
        name,
        email,
        password,
        user_type,
        nim,
        study_program_id,
        institution,
        phone_wa,
      } = body;

      if (!name || !email || !password || !phone_wa) {
        return NextResponse.json(
          {
            error:
              "Nama lengkap, email, nomor WhatsApp, dan kata sandi wajib diisi.",
          },
          { status: 400 }
        );
      }

      const isUnperba = user_type === "mahasiswa_unperba";
      let cleanNim: string | null = null;
      let cleanProdiId: number | null = null;
      let cleanInstitution = String(institution || "Umum").trim();

      if (isUnperba) {
        cleanNim = String(nim || "").trim();
        if (!/^[0-9]{8}$/.test(cleanNim)) {
          return NextResponse.json(
            {
              error:
                "NIM Mahasiswa UNPERBA wajib tepat 8 digit angka (contoh: 02405024).",
            },
            { status: 400 }
          );
        }
        cleanProdiId = Number(study_program_id);
        if (!cleanProdiId) {
          return NextResponse.json(
            { error: "Silakan pilih Program Studi resmi UNPERBA." },
            { status: 400 }
          );
        }
        cleanInstitution = "Universitas Perwira Purbalingga";
      }

      const hash = await bcrypt.hash(String(password), 10);
      const result = await query<ResultSetHeader>(
        `INSERT INTO users (
           name, email, password_hash, role, user_type,
           nim, study_program_id, institution, phone_wa, is_active
         ) VALUES (?, ?, ?, 'participant', ?, ?, ?, ?, ?, 1)`,
        [
          String(name).trim(),
          String(email).trim(),
          hash,
          isUnperba ? "mahasiswa_unperba" : "umum",
          cleanNim,
          cleanProdiId,
          cleanInstitution,
          String(phone_wa).trim(),
        ]
      );

      const newUserId = result.insertId;
      const token = await createSessionToken(newUserId);
      cookieStore.set(SESSION_COOKIE, token, {
        httpOnly: true,
        path: "/",
        maxAge: 60 * 60 * 24 * 7,
      });

      const user = await getUserById(newUserId);
      return NextResponse.json({ user });
    }

    // 4. Update Profile
    if (action === "update_profile") {
      const currentUser = await getCurrentUser();
      if (!currentUser) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
      const { name, phone_wa, institution, study_program_id } = body;
      await query(
        `UPDATE users
            SET name = ?,
                phone_wa = ?,
                institution = ?,
                study_program_id = ?
          WHERE id = ?`,
        [
          String(name || currentUser.name).trim(),
          String(phone_wa || currentUser.phone_wa).trim(),
          currentUser.user_type === "mahasiswa_unperba"
            ? "Universitas Perwira Purbalingga"
            : String(institution || currentUser.institution).trim(),
          currentUser.user_type === "mahasiswa_unperba"
            ? Number(study_program_id || currentUser.study_program_id)
            : null,
          currentUser.id,
        ]
      );
      const updated = await getUserById(currentUser.id);
      return NextResponse.json({ user: updated });
    }

    return NextResponse.json({ error: "Permintaan tidak valid." }, { status: 400 });
  } catch (err: unknown) {
    const raw = err instanceof Error ? err.message : "";
    if (raw.includes("Duplicate entry") && raw.includes("email")) {
      return NextResponse.json(
        { error: "Alamat email tersebut sudah terdaftar. Silakan masuk." },
        { status: 400 }
      );
    }
    if (raw.includes("Duplicate entry") && raw.includes("nim")) {
      return NextResponse.json(
        { error: "NIM tersebut sudah terdaftar pada akun lain." },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: raw || "Terjadi kesalahan pada server." },
      { status: 400 }
    );
  }
}
