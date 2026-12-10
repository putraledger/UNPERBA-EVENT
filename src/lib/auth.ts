import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { query } from "./db";

const SECRET_KEY = new TextEncoder().encode(
  process.env.JWT_SECRET || "unperba-event-spatial-liquid-glass-secret-2026"
);

export const SESSION_COOKIE = "unperba_session";

export interface SessionUser {
  id: number;
  name: string;
  email: string;
  role: "super_admin" | "organizer" | "participant";
  user_type: "mahasiswa_unperba" | "umum";
  nim: string | null;
  study_program_id: number | null;
  study_program_name: string | null;
  faculty: string | null;
  organization_name: string | null;
  institution: string;
  phone_wa: string;
  is_active: number;
}

export async function createSessionToken(userId: number): Promise<string> {
  return await new SignJWT({ userId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(SECRET_KEY);
}

export async function verifySessionToken(
  token: string
): Promise<{ userId: number } | null> {
  try {
    const { payload } = await jwtVerify(token, SECRET_KEY);
    if (typeof payload.userId === "number") {
      return { userId: payload.userId };
    }
    return null;
  } catch {
    return null;
  }
}

export async function getUserById(userId: number): Promise<SessionUser | null> {
  const rows = await query<SessionUser[]>(
    `SELECT u.id, u.name, u.email, u.role, u.user_type, u.nim,
            u.study_program_id, sp.name AS study_program_name, sp.faculty,
            u.organization_name, u.institution, u.phone_wa, u.is_active
       FROM users u
       LEFT JOIN study_programs sp ON sp.id = u.study_program_id
      WHERE u.id = ?
      LIMIT 1`,
    [userId]
  );
  return rows[0] || null;
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token || token === "logged_out") {
    return null;
  }
  const verified = await verifySessionToken(token);
  if (!verified) {
    return null;
  }
  const user = await getUserById(verified.userId);
  if (user && user.is_active) {
    return user;
  }
  return null;
}
