import fs from "fs/promises";
import path from "path";

export type UploadCategory =
  | "banners"
  | "qris"
  | "payments"
  | "attendances"
  | "disputes";

/**
 * Local-First, Deploy-Ready File Storage Abstraction (lib/storage.ts)
 * Di mode Local menyimpan ke public/uploads/{category}/{filename}.
 * Jika nanti dideploy ke Cloud (Cloudinary / Supabase Storage), cukup ganti implementasi fungsi ini.
 */
export async function saveUploadedFile(
  file: File,
  category: UploadCategory
): Promise<string> {
  const allowedMime = [
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/svg+xml",
  ];
  if (!allowedMime.includes(file.type)) {
    throw new Error("Format file harus berupa gambar (JPG, PNG, atau WEBP).");
  }

  const maxBytes = 2 * 1024 * 1024; // 2 MB
  if (file.size > maxBytes) {
    throw new Error("Ukuran file maksimal adalah 2 MB.");
  }

  const ext = path.extname(file.name) || ".jpg";
  const safeBase = path
    .basename(file.name, ext)
    .replace(/[^a-zA-Z0-9_-]/g, "_")
    .slice(0, 32);
  const fileName = `${Date.now()}-${safeBase}${ext}`;

  const uploadDir = path.join(process.cwd(), "public", "uploads", category);
  await fs.mkdir(uploadDir, { recursive: true });

  const buffer = Buffer.from(await file.arrayBuffer());
  const fullPath = path.join(uploadDir, fileName);
  await fs.writeFile(fullPath, buffer);

  return `/uploads/${category}/${fileName}`;
}
