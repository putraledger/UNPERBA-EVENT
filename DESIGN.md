# DESIGN.md — UNPERBA Event Spatial & Editorial Design System (v2.0)

## 1. Brand & Spatial Aesthetic Direction

- **Product Name:** UNPERBA Event (Sistem Manajemen Event, Presensi, & Sertifikat Kampus)
- **Institution:** Universitas Perwira Purbalingga (UNPERBA)
- **Design Paradigm:** **Apple iOS 26 / visionOS Spatial Liquid Glass × Luma (`lu.ma`) Editorial Magazine × Linear Split-Stage Studio**
- **Theme Polarity:** **High-Craft Daylight Mode** (Warm Alabaster-Mint Canvas `#F4F7F5` with suspended translucent frosted glass islands and UNPERBA Forest-Emerald anchor `#15803D` / `#0F5132`).
- **Core Rule on Layout:** **Reject cookie-cutter SaaS templates.** Never use a traditional full-height fixed left sidebar wall, never use 4 boxy KPI cards on top of a full-width table, and never use a monotonous 3×3 grid of identical square cards. Use **detached spatial glass islands, asymmetric magazine bento grids (`7:5`), perforated Apple-Wallet boarding passes, and a Split-Stage Master–Inspector Studio**.

---

## 2. Five Unconventional Spatial Layout Signatures (Anti-Boring, Ultra-Clean)

### Signature 1 — Detached Spatial Dock & Dual-Island Header (No Traditional Sidebar!)

- **Never use a full-height fixed sidebar touching the top/bottom/left screen edges.**
- **Admin & Organizer Portal:** Uses a **Detached Floating Vertical Glass Capsule Rail** (`72px` wide, `border-radius: 9999px`, suspended `24px` from the left edge and `80px` from top/bottom, `backdrop-filter: blur(18px)`) with glowing emerald active indicator pills and tooltips, paired with a floating top **Telemetry Ribbon**.
- **Participant Portal:** Uses a **3-Island Floating Top Architecture**:
  1. *Left Island:* Compact Glass Brand & Identity Pill (`UNPERBA Event • Putra Ari Satria • 02405024`).
  2. *Center Island:* Floating iOS Morphing Capsule Dock (`Eksplorasi`, `Tiket Saya`, `Sertifikat`, `Sanggahan`).
  3. *Right Island:* Live Action Pill (e.g., glowing emerald `"2 Sertifikat Siap Klaim ↗"` or amber ticking timer `"Bayar 18:40:12"`).

### Signature 2 — Asymmetric Editorial Magazine Bento (`7 : 5` Split)

- Instead of 3 identical square cards in a row, the Event Discovery catalog uses an **Asymmetric Editorial Bento Grid**:
  - **Left 7 Columns (Hero Spotlight Pass):** Wide horizontal architectural card featuring the main upcoming campus event, an embedded glass ticket stub on its right edge, live seat meter bar, and organizer crest.
  - **Right 5 Columns (Stacked Editorial Passes):** Two stacked compact horizontal passes with distinct status pills (`Khusus Mahasiswa UNPERBA` in mint `#DCFCE7`, `Gratis`, `Sisa 1 Kuota VIP`).

### Signature 3 — Tactile Perforated Boarding-Pass Geometry (With Cutout Notches)

- Every ticket and registration card (`Tiket Saya` & `Checkout`) is crafted like a **physical Apple Wallet / High-Speed Rail Boarding Pass**:
  - **Left Zone (`68%`):** Event metadata + a **Liquid Capillary Tube 4-Step Progress Tracker** (`1. Terdaftar` ━ `2. Pembayaran` ━ `3. Kehadiran` ━ `4. Sertifikat`) where a glowing emerald liquid bar fills the translucent glass tube.
  - **Perforation Divider:** A vertical dashed line with **top and bottom semicircular cutout notches (`22px` diameter)** that reveal the `#F4F7F5` canvas underneath.
  - **Right Stub Zone (`32%`):** Monospace vertical/badge ticket code (`UNP-02-0005`), student NIM (`02405024 • Informatika`), WhatsApp Group unlock chip, and the primary action button (`Klaim Sertifikat ↗` or `Ajukan Sanggahan`).

### Signature 4 — Admin "Split-Stage Master–Inspector Studio" (Zero Modal Fatigue)

- Instead of a boring full-width table that opens popups on every click, the Admin workspace is a **Split-Stage Studio (`58% Stream : 42% Live Glass Inspector`)**:
  - **Top Telemetry Ribbon:** One continuous, slim horizontal glass bar divided by vertical hairlines (`4 Event Kampus` | `8 Peserta Lunas` | `2 Antrean Bayar • 1 Sanggahan` | `Pendapatan Terverifikasi: Rp 170.000`).
  - **Left Stage (`58%`):** Sleek verification queue list with floating iOS segmented pill tabs (`Presensi Offline & CSV` | `Bukti Foto Online` | `Sanggahan Kehadiran`).
  - **Right Stage (`42%` — Docked Floating Glass Inspector):** Displays the selected student's uploaded payment receipt or attendance dispute photo side-by-side with their NIM `02405024`, dispute reason, tactile `Setujui (Otomatis Hadir)` / `Tolak` keys, and the **Certificate CSV & G-Drive Publisher** in one unified view.

### Signature 5 — Z-Axis Overlapping Auth Canvas + Live Student ID Card Preview

- On Login/Register, instead of a flat 50/50 split box, a deep forest-emerald architectural poster card (`#093821`) sits slightly offset to the left, while the **translucent frosted white Liquid Glass form card overlaps its right edge with real Z-axis elevation**.
- Inside the emerald panel sits a **Live Glass UNPERBA Digital Student Pass Preview** that displays `"Putra Ari Satria • NIM 02405024 • S1 Informatika"` with a verified holographic mint rim as the student fills out the form.

---

## 3. Color Palette & Surface Tokens

### 3.1 Canvas & 3-Tier Liquid Glass Surfaces

| Token | Value | Usage |
| :--- | :--- | :--- |
| `canvas.base` | `#F4F7F5` | Primary page background (warm alabaster with a 2% sage undertone) |
| `canvas.mesh.emerald` | `rgba(34, 197, 94, 0.12)` | Soft top-left ambient radial wash (static) |
| `canvas.mesh.gold` | `rgba(245, 166, 35, 0.08)` | Subtle bottom-right ambient radial wash (static) |
| `glass.tier1.floating` | `rgba(255, 255, 255, 0.74)` + `blur(18px) saturate(180%)` | Floating dock islands, detached admin capsule rail, overlapping auth card, sticky inspector |
| `glass.tier1.dark` | `rgba(255, 255, 255, 0.10)` + `blur(16px)` | Live Student ID Pass preview & feature capsules on dark emerald surfaces |
| `glass.tier2.frosted` | `rgba(255, 255, 255, 0.90)` | Editorial bento event cards, perforated boarding-pass tickets, telemetry ribbon |
| `surface.tier3.data` | `#FFFFFF` | Master verification stream rows, crisp input fields |
| `surface.track` | `#F1F5F9` | Recessed capsule track for iOS segmented controls |

### 3.2 Brand Emerald & Semantic Status Tokens

- **Primary Brand Emerald:** `#15803D` (Hover `#166534`, Deep Pine `#0F5132`, Hero Anchor `#093821`, Highlight `#86EFAC`)
- **Verified / Hadir / Paid / Khusus UNPERBA:** BG `#DCFCE7`, Text `#0F5132`, Border `#BBF7D0`
- **Pending / Timer 24 Jam / Sisa Kuota 1:** BG `#FEF3C7`, Text `#B45309`, Border `#FDE68A`
- **Rejected / Absent / Sanggahan / Expired:** BG `#FEE2E2`, Text `#B91C1C`, Border `#FECACA`
- **Text Hierarchy:** Primary `#0F172A`, Secondary `#334155`, Muted `#64748B`
- **Liquid Glass Specular Border:** `1px solid rgba(255, 255, 255, 0.85)` + `inset 0 1px 0 rgba(255, 255, 255, 0.98)`

---

## 4. Typography & Numeric Discipline

- **UI & Editorial Headings (`--font-sans`):** **`Plus Jakarta Sans`** (`400, 500, 600, 700`)
- **Monospace Technical Data (`--font-mono`):** **`JetBrains Mono`** (`tabular-nums`) — strictly applied to 8-digit NIM (`02405024`), Ticket Code (`UNP-02-0005`), Rupiah Currency (`Rp 35.000`), Quota ratios (`78/80`), and 24-Hour Countdown (`23:54:12`).

---

## 5. Strict Anti-AI-Slop & Anti-Template Guardrails

1. **NO Fixed Left Sidebar Wall:** Always use a detached floating capsule rail or floating top/bottom spatial islands with visible `#F4F7F5` canvas all around them.
2. **NO 4-Box KPI Row + Full-Width Table Cliché:** Use the single continuous **Telemetry Ribbon** + **Split-Stage Master–Inspector Studio (`58% : 42%`)**.
3. **NO Uniform 3×3 Square Card Grids:** Use the **Asymmetric Editorial Magazine Bento (`7 : 5`)** and **Perforated Boarding-Pass Cards**.
4. **NO Neon Cyberpunk Gradients, NO Fake Spline Charts, NO 3D Cartoons, NO Stripe Credit Card Inputs, NO English Lorem Ipsum.**
