import type { Metadata } from "next";
import "./globals.css";
import IconProvider from "@/components/IconProvider";

export const metadata: Metadata = {
  title: "UNPERBA Event — Sistem Manajemen Event, Presensi & Sertifikat Kampus",
  description:
    "Portal Manajemen Kegiatan, Pembayaran Manual, Presensi, Sanggahan Kehadiran, dan E-Sertifikat Ber-NIM Universitas Perwira Purbalingga (UNPERBA).",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" data-theme="light" data-backdrop="wallpaper">
      <body className="canvas-bg min-h-screen text-slate-900 antialiased selection:bg-unperba-mint selection:text-unperba-deep">
        <IconProvider>{children}</IconProvider>
      </body>
    </html>
  );
}
