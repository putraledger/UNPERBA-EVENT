# ✨ DESIGN SYSTEM & PANDUAN UI/UX: UNPERBA EVENT

> **Konsep Visual:** **UNPERBA Emerald Liquid Glass** *(Perpaduan Identitas Resmi Emerald Green UNPERBA + Estetika Liquid Glass ala iOS Terbaru + Spring Motion 60 FPS)*  
> **Target Implementasi:** Desain di **Google Stitch** → Implementasi di **Next.js (App Router) + Tailwind CSS + Framer Motion + Lucide React**

---

## 1. Filosofi Visual & Strategi Anti-Lemot (60 FPS Liquid Glass)

Efek **Liquid Glass** (translucency, specular light edge, refraksi lembut, kapsul melayang) terlihat sangat mewah, namun bisa membuat browser berat jika semua elemen memakai `backdrop-filter: blur()` berlebihan.

Oleh karena itu, **UNPERBA Event** menerapkan arsitektur **3-Tier Selective Liquid Glass**:

| Tier | Elemen UI | Teknik CSS | Beban GPU |
| :--- | :--- | :--- | :--- |
| **Tier 1 — True Liquid Glass** *(Floating & Chrome)* | Floating Navbar, Sidebar Dock, Modal/Dialog, Segmented Pill Switcher, Toast Notifikasi, Glass Card di atas Hero Emerald | `backdrop-filter: blur(16px) saturate(180%)` + `rgba(255,255,255,0.72)` + **Specular Highlight Border** (`inset 0 1px 1px rgba(255,255,255,0.9)`) | Ringan (hanya 2–4 layer aktif di viewport) |
| **Tier 2 — Soft Frosted Surface** *(Content Cards & Forms)* | Kartu Event di Grid, Kartu Statistik KPI, Panel Form Pendaftaran & Detail Event | `rgba(255,255,255,0.88)` + border kaca halus + highlight tepi atas + shadow emerald lembut *(tanpa heavy blur per kartu)* | Sangat Ringan (Scroll 60 FPS) |
| **Tier 3 — Crisp Data Surface** *(Dense Tables)* | Tabel Verifikasi Pembayaran, Tabel Kehadiran/CSV, Laporan Pendapatan Admin | Solid `#FFFFFF` / `#F8FAFC` dengan divider tipis `#E2E8F0` agar data angka & NIM super tajam terbaca | Nol beban ekstra |

> **Aturan Emas Performa:**
> 1. Background ambient *mesh gradient* (semburat hijau emerald & mint di belakang layar) dibuat menggunakan **CSS `radial-gradient` statis** (bukan video/canvas animasi berat).
> 2. **Tidak memakai SVG displacement filter (`feTurbulence`) real-time** saat scroll.
> 3. Semua animasi Framer Motion **hanya menganimasikan `transform` dan `opacity`** (GPU Compositor) — tidak pernah menganimasikan `width`, `height`, atau `blur`.

---

## 2. Design Tokens (Warna, Kaca, & Tipografi)

### A. Palet Warna Resmi UNPERBA × Liquid Glass

| Token | Nilai | Fungsi |
| :--- | :--- | :--- |
| `--brand-primary` | `#15803D` | Warna utama UNPERBA (tombol CTA, active state, ikon) |
| `--brand-dark` | `#0F5132` | Hover gelap, teks di atas badge mint, hero depth |
| `--brand-deep` | `#093821` | Titik awal gradien gelap Hero & Panel Auth |
| `--brand-accent` | `#16A34A` / `#22C55E` | Gradien tombol aktif, indikator status *Hadir / Paid* |
| `--brand-glow` | `#86EFAC` | Eyebrow text & highlight halus di atas panel gelap |
| `--mint-soft` | `#DCFCE7` | Background pill badge (*Khusus UNPERBA*, *Verified*, *Gratis*) |
| `--gold-accent` | `#D97706` / `#F5A623` | Aksen emblem UNPERBA, badge *Menunggu Verifikasi*, *Timer 24 Jam* |
| `--gold-soft` | `#FEF3C7` | Background pill badge status *Pending / Sanggahan* |
| `--danger` | `#DC2626` (BG `#FEE2E2`) | Status *Ditolak / Expired / Kuota Habis* |
| `--canvas-base` | `#F4F7F5` | Warna dasar kanvas (putih keabuan sangat halus bernuansa hijau) |
| `--text-primary` | `#0F172A` | Judul, angka statistik, nama event |
| `--text-secondary` | `#475569` | Body text, deskripsi event |
| `--text-muted` | `#64748B` | Label kecil, metadata tanggal/lokasi, placeholder |

### B. Resep CSS Liquid Glass (Siap Pakai di Tailwind)

```css
/* Ambient Canvas Background (Static, 0% GPU Overhead) */
.bg-unperba-mesh {
  background-color: #F4F7F5;
  background-image:
    radial-gradient(at 10% 10%, rgba(34, 197, 94, 0.14) 0px, transparent 45%),
    radial-gradient(at 90% 15%, rgba(21, 128, 61, 0.10) 0px, transparent 40%),
    radial-gradient(at 80% 85%, rgba(245, 166, 35, 0.08) 0px, transparent 45%),
    radial-gradient(at 15% 80%, rgba(134, 239, 172, 0.16) 0px, transparent 45%);
}

/* Tier 1: Light Liquid Glass (Navbar, Modal, Floating Pill) */
.liquid-glass {
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.78), rgba(255, 255, 255, 0.56));
  backdrop-filter: blur(16px) saturate(180%);
  -webkit-backdrop-filter: blur(16px) saturate(180%);
  border: 1px solid rgba(255, 255, 255, 0.75);
  box-shadow:
    0 12px 32px -8px rgba(15, 81, 50, 0.12),
    inset 0 1px 1px rgba(255, 255, 255, 0.92),
    inset 0 -1px 1px rgba(15, 81, 50, 0.05);
}

/* Tier 1: Dark Emerald Liquid Glass (Hero Panel & Dark Cards ala SIAKAD UNPERBA) */
.liquid-glass-dark {
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.14), rgba(255, 255, 255, 0.06));
  backdrop-filter: blur(14px) saturate(160%);
  -webkit-backdrop-filter: blur(14px) saturate(160%);
  border: 1px solid rgba(255, 255, 255, 0.22);
  box-shadow:
    0 16px 36px -12px rgba(9, 56, 33, 0.35),
    inset 0 1px 1px rgba(255, 255, 255, 0.30);
}

/* Tier 2: Soft Frosted Card (Grid Event & Form Panel - Ringan saat Scroll) */
.frosted-card {
  background: rgba(255, 255, 255, 0.88);
  border: 1px solid rgba(226, 232, 240, 0.85);
  box-shadow:
    0 10px 28px -10px rgba(15, 81, 50, 0.08),
    inset 0 1px 0 rgba(255, 255, 255, 1);
}
```

### C. Tipografi & Bentuk (Shape)
* **Font Utama:** **`Plus Jakarta Sans`** (`400, 500, 600, 700, 800`) — konsisten dengan SIAKAD UNPERBA.
* **Font Monospace (Kode Tiket & NIM):** **`JetBrains Mono`** atau `tabular-nums` pada angka NIM (`02405024`), kode tiket (`UNP-2026-0042`), harga Rupiah, dan timer countdown 24 jam agar angka tidak bergeser saat berdetak.
* **Border Radius (Squircle Feel ala iOS):**
  * Modal & Hero Container: `24px` (`rounded-3xl`)
  * Kartu Event & Panel Form: `20px` (`rounded-2xl`)
  * Tombol & Input Field: `14px` (`rounded-xl`)
  * Segmented Control, Badge, Floating Navbar: `9999px` (`rounded-full`)

---

## 3. Sistem Animasi & Transisi (iOS Spring Motion Spec)

Seluruh interaksi menggunakan **Framer Motion** dengan fisika pegas (*spring physics*) ala iOS agar terasa mulus, responsif, dan organik:

| Pola Interaksi | Konfigurasi Motion | Lokasi Penerapan |
| :--- | :--- | :--- |
| **iOS Liquid Pill Morph (`layoutId`)** | `spring: { stiffness: 420, damping: 32 }` | Segmented Switcher (`Mahasiswa UNPERBA` / `Umum`), Navbar Active Pill, Tab Kehadiran Admin (`Offline` / `Online` / `Sanggahan`), Filter Kategori Event |
| **Page Transition** | `initial: { opacity: 0, y: 12 }`, `animate: { opacity: 1, y: 0 }`, `duration: 0.28s` (`ease: [0.22, 1, 0.36, 1]`) | Perpindahan halaman Dashboard → Jelajah Event → Detail Event → Event Saya |
| **Staggered Card Grid** | `staggerChildren: 0.05` (maksimal delay 0.3s agar tidak lambat) | Grid kartu Event di Beranda & Jelajah Event, KPI Cards Dashboard |
| **Tactile Button & Card Press** | `whileHover: { y: -3, scale: 1.01 }`, `whileTap: { scale: 0.97 }` | Semua tombol CTA, Kartu Event, Tombol Klaim Sertifikat |
| **Glass Modal / Preview Bukti** | `initial: { opacity: 0, scale: 0.94, y: 8 }` + backdrop fade `0.2s` | Modal Preview Bukti Transfer, Preview Bukti Hadir Online, Modal Ajukan Sanggahan, Modal Klaim Sertifikat |
| **Live Progress Stepper** | Animated progress bar fill (`scaleX`) + pulse dot lembut pada step aktif | Tracker 4 tahap di kartu **Event Saya** (`Terdaftar → Bayar → Hadir → Sertifikat`) |
| **Skeleton Shimmer** | Emerald-tinted shimmer halus saat data diambil dari MySQL | Loading daftar event & tabel admin |

---

## 4. Arsitektur Navigasi & Tata Letak Spatial (Anti-Mainstream & Tetap Clean)

Agar tampilan aplikasi tidak membosankan seperti template SaaS/admin standar (yang selalu memakai sidebar kaku menempel di kiri + 4 kotak KPI + tabel lebar), **UNPERBA Event** menerapkan **5 Signature Spatial Layout**:

### 1. Detached Floating Glass Islands (Tanpa Sidebar Kaku!)
* **Portal Peserta (3-Island Floating Header):**
  * *Left Island:* Kapsul kaca berisi Logo UNPERBA + identitas mahasiswa (`Putra Ari Satria • 02405024`).
  * *Center Island:* **iOS Morphing Capsule Dock** (`Eksplorasi` | `Tiket Saya` | `Sertifikat` | `Sanggahan`).
  * *Right Island:* **Live Action Pill** yang menampilkan status terpenting secara kontekstual (misal pill emerald `"2 Sertifikat Siap Klaim ↗"` atau pill amber countdown `"Bayar 18:40:12"`).
* **Portal Admin & Panitia UKM (Suspended Vertical Capsule Rail + Telemetry Ribbon):**
  * Tidak memakai sidebar penuh dari atas ke bawah. Sebagai gantinya, terdapat **Detached Vertical Glass Capsule Rail** (`lebar 72px`, `rounded-full`, melayang `24px` dari tepi kiri layar dengan ruang kosong di atas dan bawahnya) yang berisi ikon-ikon navigasi berlampu indikator emerald + *tooltip* kaca saat di-hover.
  * Di bagian atas halaman, 4 kotak KPI konvensional diganti dengan **1 Continuous Glass Telemetry Ribbon** (pita horizontal tipis dari kaca dengan pembatas garis tipis `1px` untuk metrik-metrik utama).

### 2. Asymmetric Editorial Magazine Bento (`7 : 5` Split)
* Katalog event **tidak** memakai grid 3×3 kartu kotak yang seragam dan monoton.
* Baris utama menggunakan proporsi **`7 Kolom : 5 Kolom`**:
  * **Kiri (7 Kolom — Hero Spotlight Pass):** Kartu horizontal lebar bergaya majalah untuk event kampus terdekat, dilengkapi *embedded ticket stub* di sisi kanannya dan *live quota meter bar*.
  * **Kanan (5 Kolom — Stacked Passes):** 2 kartu tiket horizontal ringkas yang tersusun vertikal dengan lencana status kaca (`Khusus Mahasiswa UNPERBA`, `Gratis`, `Sisa 1 Kuota VIP`).

### 3. Perforated Apple-Wallet Boarding Pass (Kartu Tiket dengan Lekukan Sobekan Asli)
* Kartu di halaman **Tiket Saya** dan **Checkout** memiliki geometri **tiket fisik / boarding pass**:
  * **Sisi Kiri (`68%`):** Info acara + **Liquid Capillary Tube 4-Step Progress Tracker** (pipa kaca tipis tempat cairan hijau emerald mengalir dari `1. Terdaftar` → `2. Pembayaran` → `3. Kehadiran` → `4. Sertifikat`).
  * **Garis Potong (`Perforation Line`):** Garis putus-putus vertikal dengan **lekukan setengah lingkaran (`cutout notches` diameter `22px`)** di tepi atas dan bawah kartu yang menembus ke warna kanvas `#F4F7F5`.
  * **Sisi Kanan (`32%` — Ticket Stub):** Kode tiket monospace `UNP-02-0005`, `NIM 02405024 • Informatika`, tombol grup WA, dan tombol utama (`Klaim Sertifikat ↗` atau `Ajukan Sanggahan`).

### 4. Admin "Split-Stage Master–Inspector Studio" (Tanpa Popup Modal Berulang)
* Halaman kerja Admin tidak memakai tabel lebar penuh yang mengharuskan klik popup berkali-kali.
* Layar dibagi menjadi **2 Panggung Spasial (`58% Queue Stream : 42% Docked Glass Inspector`)**:
  * **Kiri (`58%`):** Daftar antrean verifikasi (Pembayaran / Kehadiran Online / Sanggahan) dengan tab kapsul iOS.
  * **Kanan (`42%`):** **Floating Liquid Glass Inspector Stage** yang selalu terbuka menampilkan foto bukti transfer atau foto bukti sanggahan mahasiswa secara berdampingan dengan NIM `02405024`, tombol `Setujui (Otomatis Hadir)` / `Tolak`, serta panel **Export CSV Eligible & Publish Sertifikat G-Drive**.

### 5. Z-Axis Overlapping Auth + Live Digital Student ID Preview
* Halaman Login/Register tidak memakai kotak 50:50 datar, melainkan **kartu poster hijau tua (`#093821`) di belakang-kiri** yang **ditumpuki (overlap) oleh panel form Liquid Glass putih transparan yang melayang di sisi kanan** dengan efek kedalaman sumbu-Z.
* Di dalam panel hijau tua terdapat **Live Glass UNPERBA Student ID Card Preview** yang otomatis menampilkan kartu digital `"Putra Ari Satria • NIM 02405024 • S1 Informatika"` saat form diisi.

---

## 5. Kumpulan Prompt Anti-AI-Slop & Unconventional Layout untuk Google Stitch

> **Tips Penggunaan di Google Stitch:**
> - Lampirkan / tempel terlebih dahulu isi **[DESIGN.md](./DESIGN.md)** sebagai *Design Context*.
> - Gunakan 5 prompt di bawah pada mode **Desktop Web (1440px)**.

### Prompt 1 — Login & Register (Z-Axis Overlapping Glass + Live UNPERBA Student Pass Preview)
```text
Design an unconventional, editorial desktop web authentication screen (1440x900) for "UNPERBA Event" (Universitas Perwira Purbalingga) using Apple iOS 26 / visionOS Spatial Liquid Glass and UNPERBA Forest Emerald (#15803D, #0F5132, #093821) on a warm alabaster-mint canvas (#F4F7F5).

UNCONVENTIONAL SPATIAL LAYOUT (Z-AXIS OVERLAP, NOT A FLAT 50/50 BOX):
- Do NOT use a standard symmetrical split box. Instead, place a deep forest-emerald architectural poster slab (width 560px, height 640px, radius 28px, gradient #093821 to #0F5132) offset to the left-center.
- Overlapping its right edge by 80px and suspended forward in Z-space (with a soft emerald ambient shadow 0 28px 60px -15px rgba(9,56,33,0.22) and 1px white specular rim) floats a translucent frosted white Liquid Glass authentication card (width 540px, radius 26px, background rgba(255,255,255,0.78), backdrop-blur 20px).

LEFT EMERALD ARCHITECTURAL SLAB CONTENT:
- Top: 50x50px white squircle badge with the green-and-gold UNPERBA shield emblem, micro-label "UNIVERSITAS PERWIRA PURBALINGGA" (#86EFAC), and editorial headline "Portal Kegiatan, Presensi & E-Sertifikat Kampus".
- Center feature: A tilted, floating dark-glass "LIVE UNPERBA DIGITAL STUDENT PASS" preview card (backdrop-blur 16px, 1px holographic mint border rgba(134,239,172,0.4), radius 20px) displaying live data as the student types:
  * Badge: "MAHASISWA AKTIF TERVERIFIKASI" (#86EFAC)
  * Name: "Putra Ari Satria"
  * Monospace NIM: "02405024"
  * Study Program: "S1 Informatika • Fakultas Sains & Teknik"
  * Bottom strip: "Akses Penuh Event Internal & Klaim Sertifikat Ber-NIM"

RIGHT FLOATING LIQUID GLASS FORM CARD:
- Top: iOS 26 segmented capsule switcher on a #F1F5F9 track toggling "Mahasiswa UNPERBA" (active glowing white pill with #15803D text) vs "Peserta Umum".
- Clean 2-column form inputs (radius 14px, #FFFFFF/90% fill, 1px border #E2E8F0):
  * "Nama Lengkap Sertifikat" -> "Putra Ari Satria"
  * "NIM (8 Digit)" in JetBrains Mono -> "02405024"
  * "Program Studi (8 Prodi Resmi)" -> "Informatika"
  * "Nomor WhatsApp" -> "085726110024"
  * "Email" -> "putra.ari@student.unperba.ac.id"
  * "Kata Sandi" -> "••••••••••••"
- Bottom CTA: Tactile emerald glass button (#15803D to #16A34A, radius 14px, inner top white specular line) " Buat Akun & Aktifkan Kartu Peserta →".

TYPOGRAPHY: Plus Jakarta Sans + JetBrains Mono.
STRICT NEGATIVE RULES (NO AI SLOP): No neon purple/blue, no 3D cartoon characters, no flat 50/50 boring box, keep 35% open #F4F7F5 canvas around the overlapping cards.
```

### Prompt 2 — Eksplorasi Event & Dashboard Peserta (3-Island Floating Header + Asymmetric 7:5 Magazine Bento)
```text
Design an unconventional, magazine-grade Event Discovery & Participant Workspace (1440x900) for "UNPERBA Event" blending Apple visionOS / iOS 26 Liquid Glass islands with Luma (lu.ma) editorial layout and UNPERBA Emerald Green (#15803D) on a #F4F7F5 canvas.

SIGNATURE 1 — 3-ISLAND FLOATING TOP HEADER (NO FULL-WIDTH NAVBAR BAR):
Instead of a single edge-to-edge header bar, float 3 separate translucent Liquid Glass capsule islands (top 20px, backdrop-blur 18px, rgba(255,255,255,0.76), 1px white specular border, radius 999px):
- LEFT ISLAND: UNPERBA shield logo + "UNPERBA Event" + vertical hairline + monospace student chip "Putra Ari Satria • 02405024".
- CENTER ISLAND: iOS morphing navigation dock: "Eksplorasi" (active mint capsule #DCFCE7 / #0F5132), "Tiket Saya (3)", "Sertifikat (2)", "Sanggahan".
- RIGHT ISLAND (Live Action Capsule): Warm amber glass pill "1 Menunggu Bayar • 18:40:12" next to an emerald pill "2 Sertifikat Siap Klaim ↗".

FLOATING COMMAND & FILTER CAPSULE:
- Below the islands, a sleek floating glass filter bar with search prompt "Cari seminar, workshop HIMA, atau pelatihan prodi..." and tactile pill toggles: "Semua", "Khusus Mahasiswa UNPERBA", "Terbuka Umum", "Gratis", "Berbayar", "Luring", "Daring".

SIGNATURE 2 — ASYMMETRIC 7:5 EDITORIAL MAGAZINE BENTO (NO BORING 3x3 EQUAL CARDS):
Use an asymmetric 12-column bento layout (24px gap):
- LEFT 7 COLUMNS (Featured Spotlight Horizontal Pass, radius 24px, frosted white glass):
  * Left side of card: Deep emerald editorial tag "SOROTAN UTAMA • HMIF UNPERBA", large title "UNPERBA Tech Fest & Web Development Bootcamp 2026", metadata "Sabtu, 5 Des 2026 • Auditorium Fakultas Sains & Teknik", and 3 benefit chips ("E-Sertifikat Ber-NIM", "Starter Kit Fullstack", "Poin SKPI").
  * Right side of card (separated by a vertical perforated dashed tear-line with top/bottom semicircular cutout notches!): Attached glass ticket stub showing "VIP Sisa 1/10 Kuota" (amber progress bar), price "Rp 35.000", and emerald button "Ambil Tiket →".
- RIGHT 5 COLUMNS (2 Stacked Compact Horizontal Boarding Passes, radius 20px):
  * Top Stacked Pass: "Sosialisasi PKM & Hibah Riset Mahasiswa 2026" | Badge: "Khusus Mahasiswa UNPERBA" (mint #DCFCE7) | "Daring • Google Meet" | Price: "GRATIS" | Quota: "199/200" | Pill CTA: "Daftar Instan".
  * Bottom Stacked Pass: "Seminar Kepemimpinan & Entrepreneur Perwira Muda" | Organizer: "BEM UNPERBA" | Badge: "Selesai • Sertifikat Terbit" | Price: "Rp 15.000" | Pill CTA: "Klaim Sertifikat ↗".

TYPOGRAPHY: Plus Jakarta Sans + JetBrains Mono tabular numerals.
STRICT NEGATIVE RULES (NO AI SLOP): No uniform 3-column square card grid, no left sidebar, no decorative spline charts, no neon colors.
```

### Prompt 3 — Detail Event & Perforated Ticket Checkout Studio (Manual Transfer / QRIS + 24h Lock)
```text
Design an architectural Event Detail & Manual Payment Ticket Studio (1440x900) for "UNPERBA Event" using Apple iOS 26 Liquid Glass and Luma editorial layout in UNPERBA Emerald (#15803D) on a #F4F7F5 canvas.

Keep the 3-Island Floating Top Header. Below it, arrange an asymmetric Split Workbench:

LEFT STAGE (55% width — Editorial Event Sheet):
- Floating glass breadcrumb pill "← Kembali ke Eksplorasi • Diselenggarakan oleh HMIF UNPERBA".
- Large editorial title "UNPERBA Tech Fest & Web Development Bootcamp 2026" with status pills "Offline • Auditorium FST UNPERBA" and "Terbuka untuk Mahasiswa UNPERBA & Umum".
- Horizontal date-time-location glass strip divided by hairlines: "05 DES 2026" | "08.30 - 15.30 WIB" | "Jl. S. Parman No. 53 Purbalingga".
- Bento grid of 4 tactile Benefit Pods (frosted glass, radius 18px): "01. E-Sertifikat Resmi Ber-NIM", "02. Modul & Source Code", "03. Konsumsi & Merchandise", "04. Grup WhatsApp Koordinasi".

RIGHT STAGE (45% width — Suspended Perforated Boarding-Pass Checkout Console, radius 26px, translucent white rgba(255,255,255,0.82), backdrop-blur 20px, 1px specular white border):
- Top Section (Ticket Selection & Identity Lock):
  * Header "Reservasi Tiket & Kunci Kuota (Transaction Lock)" with amber 24h timer pill "Batas Bayar: 23:54:12".
  * 2 tactile ticket tier pills: [Presale Mahasiswa • Rp 35.000 • Sisa 78] (Selected, emerald rim) and [VIP All-Access • Rp 75.000 • Sisa 1 Kuota!].
  * Locked Student Identity Strip (#F3FCF8 mint glass): "Nama Cetak Sertifikat: Putra Ari Satria" | Monospace "NIM: 02405024 • Prodi: Informatika".
- Middle Divider: Horizontal perforated dashed tear-line with left and right semicircular cutout notches (22px diameter) revealing the #F4F7F5 background!
- Bottom Stub Section (Manual Campus Payment — Transfer vs QRIS):
  * iOS segmented pill switcher: "Transfer Bank / E-Wallet" (Active) vs "Scan QRIS Panitia".
  * Split manual payment view: Left shows copyable bank card ("Bank BCA • 0461-8899-21 a.n. Bendahara HMIF UNPERBA" with tactile "Salin" button); Right shows a compact QRIS code frame thumbnail.
  * Sleek horizontal dropzone pill: "Tarik atau Pilih Foto Bukti Transfer (JPG/PNG maks 2MB)".
  * Full-width emerald glass CTA: "Konfirmasi Pembayaran & Buka Link Grup WhatsApp →".

STRICT NEGATIVE RULES (NO AI SLOP): No Visa/Mastercard credit card fields, no generic shopping cart icons, crisp Plus Jakarta Sans and JetBrains Mono typography.
```

### Prompt 4 — Halaman "Tiket & Sertifikat Saya" (Perforated Apple-Wallet Passes + Liquid Capillary Stepper)
```text
Design an unconventional "Tiket & Sertifikat Saya" screen (1440x900) for "UNPERBA Event" where registrations are displayed as tactile Apple Wallet / High-Speed Rail Perforated Boarding Passes in iOS 26 Liquid Glass and UNPERBA Emerald (#15803D) on a #F4F7F5 canvas.

Keep the 3-Island Floating Top Header with "Tiket Saya (3)" active.
Below a compact filter pill bar ("Semua Tiket", "Siap Klaim Sertifikat", "Perlu Tindakan / Sanggahan"), showcase 2 wide Perforated Boarding-Pass Cards (max-width 1120px, centered, height 230px, radius 24px, frosted white glass):

BOARDING PASS 1 (Completed Event — Eligible & Ready to Claim Certificate):
- LEFT MAIN ZONE (68% width):
  * Top: Organizer tag "BEM UNPERBA • Khusus Mahasiswa UNPERBA" and title "Seminar Kepemimpinan & Entrepreneur Perwira Muda UNPERBA 2026".
  * Middle — LIQUID CAPILLARY 4-STEP TUBE TRACKER: A translucent horizontal glass capillary tube completely filled with glowing emerald liquid (#15803D to #22C55E) connecting 4 illuminated nodes:
    (1. Terdaftar ✓) ━━━ (2. Lunas Rp 15.000 ✓) ━━━ (3. Hadir Fisik Terverifikasi ✓) ━━━ (4. Sertifikat Published ★)
  * Bottom: Student data "Nama Sertifikat: Putra Ari Satria • NIM: 02405024 • Prodi: Informatika" + subtle link "Tulis Evaluasi Acara".
- PERFORATION DIVIDER: Vertical dashed tear-line at 68% width with top and bottom semicircular cutout notches (24px) showing the #F4F7F5 canvas behind.
- RIGHT DETACHABLE STUB (32% width, soft mint glass tint #F3FCF8):
  * Large monospace ticket code "UNP-02-0005" + badge "Mode: Sertifikat Individu".
  * WhatsApp Group chip "Grup WA Aktif ✓".
  * Glowing Emerald Primary Capsule Button: "Klaim E-Sertifikat (G-Drive) ↗".

BOARDING PASS 2 (Completed Offline Event — Absent State Triggering Dispute / Sanggahan Drawer):
- LEFT MAIN ZONE (68% width):
  * Title: "Workshop Jaringan & IoT Fakultas Sains dan Teknik" | Ticket: "UNP-02-0007".
  * Liquid Capillary Tube fills steps 1 and 2 in emerald, but stops at Step 3 ("3. Tercatat Tidak Hadir / Absent" in crimson #DC2626) with helper prompt "Hadir mengisi daftar hadir kertas di aula namun terlewat oleh panitia?".
- PERFORATION DIVIDER with semicircular cutout notches.
- RIGHT DETACHABLE STUB (32% width, soft amber/rose tint):
  * Shows inline expanded Liquid Glass Dispute Mini-Panel: input "Alasan: Sudah tanda tangan di lembar presensi meja 2", attached photo chip "bukti-absen-aula.jpg", and tactile button "Kirim Sanggahan Kehadiran →".

STRICT NEGATIVE RULES (NO AI SLOP): Must feature real boarding-pass perforation notches and horizontal 68:32 ticket stub proportions, no generic square cards, no clutter.
```

### Prompt 5 — Admin & UKM "Split-Stage Master–Inspector Studio" (Detached Capsule Rail + Live Inspector)
```text
Design an unconventional, pro-grade Admin & Campus Organizer Workspace (1440x900) for "UNPERBA Event" inspired by Apple visionOS Spatial Studio and Linear—completely rejecting the cliché fixed left sidebar and 4 boxy KPI cards. Use UNPERBA Emerald (#15803D) and iOS 26 Liquid Glass on a #F4F7F5 canvas.

SIGNATURE 1 — DETACHED FLOATING VERTICAL CAPSULE RAIL (NO TRADITIONAL LEFT SIDEBAR WALL):
- Float a slim vertical pill-shaped glass dock on the far left (width 68px, height 520px, border-radius 999px, detached 24px from left edge and vertically centered, translucent white rgba(255,255,255,0.78), backdrop-blur 18px, 1px specular border).
- Contains circular icon buttons with glowing emerald active dot and floating glass pill badge: UNPERBA Crest at top, followed by icons for Overview, Events, Payments (badge "2"), Attendance & Disputes (active emerald capsule, badge "1"), Certificates, Feedback, and UKM Accounts.

SIGNATURE 2 — CONTINUOUS TOP TELEMETRY RIBBON (NO 4 SEPARATE KPI BOXES):
- At the top of the workspace, place ONE single sleek horizontal glass ribbon (height 58px, radius 999px) divided by crisp 1px vertical hairlines:
  [Peran: Admin Pusat & BEM UNPERBA] | [4 Event Kampus] | [8 Peserta Lunas] | [Antrean: 2 Bukti Bayar • 1 Sanggahan] | [Pendapatan Terverifikasi: Rp 170.000]

SIGNATURE 3 — SPLIT-STAGE MASTER–INSPECTOR STUDIO (56% QUEUE STREAM : 44% LIVE GLASS INSPECTOR):
- LEFT STAGE (56% width — High-Density Verification Stream, radius 24px, crisp white #FFFFFF):
  * Top bar: iOS segmented pill switcher: [Presensi Offline & Import CSV] | [Bukti Foto Online (2)] | [Sanggahan Kehadiran (1 - Active)] | [Publikasi Sertifikat].
  * Stream list showing compact selectable rows:
    1. (Selected with emerald left accent bar) "UNP-02-0007 • Dimas Arya Saputra • NIM 02407009 (Teknik Komputer)" — Pill: "Sanggahan: Terlewat di kertas presensi aula".
    2. "UNP-03-0008 • Nadia Putri Lestari • NIM 02401011 (Akuntansi)" — Pill: "Bukti Transfer QRIS • Rp 35.000 • Sisa 17j 59m".
    3. "UNP-02-0006 • Rizky Pratama Wijaya • NIM 02402018 (Manajemen)" — Pill: "Disetujui via Trigger (Hadir ✓)".

- RIGHT STAGE (44% width — Docked Floating Liquid Glass Inspector & Certificate Publisher, radius 24px, translucent white rgba(255,255,255,0.82), backdrop-blur 20px, 1px specular border):
  * Top Half (Live Dispute / Proof Inspector for selected row UNP-02-0007):
    - Displays high-contrast preview frame of the student's uploaded attendance photo proof side-by-side with student metadata ("Dimas Arya Saputra • 02407009 • Teknik Komputer") and quote box: "Nama saya terlewat belum dicentang panitia, berikut foto di Aula Utama UNPERBA."
    - Note badge: "Trigger DBMS Aktif: Menyetujui sanggahan otomatis mencatat ke tabel attendances & mengubah status menjadi Hadir."
    - Two tactile action keys: Full emerald button "✓ Setujui Sanggahan (Auto-Hadir)" and red outline button "✕ Tolak".
  * Bottom Half (Separated by perforated hairline — Certificate Publisher Console):
    - Header "Distribusi Sertifikat (v_peserta_eligible_sertifikat)".
    - Tactile button "⬇ Export CSV Peserta Eligible (Nama + NIM + Prodi)".
    - Mode toggle pill: [Gabungan 1 Link Folder G-Drive] vs [Individu Import CSV (Auto-Rollback Transaction)] + emerald "Publish Sertifikat" button.

STRICT NEGATIVE RULES (NO AI SLOP): No full-height left sidebar touching screen edges, no 4 boxy KPI cards, no decorative wave charts, ultra-crisp Plus Jakarta Sans and JetBrains Mono typography.
```

---

## 6. Checklist Aset Visual yang Perlu Disiapkan User
- [ ] **Logo Resmi UNPERBA** (format `.png` transparan resolusi tinggi atau `.svg`) — nanti disimpan di `public/images/logo-unperba.png`.
- [ ] **Hasil Desain Google Stitch** (screenshot / ekspor HTML-Tailwind dari Stitch) — nanti saya jadikan acuan langsung saat membangun komponen Next.js + Framer Motion agar 100% sesuai selera kamu.
