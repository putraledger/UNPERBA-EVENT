"use client";

import React, { useState, useEffect } from "react";
import {
  motion,
  AnimatePresence,
  useMotionValue,
  useSpring,
  useTransform,
} from "framer-motion";
import {
  ArrowRight,
  CheckCircle as CheckCircle2,
  QrCode,
  Buildings as Building2,
  GraduationCap,
  LockKey as Lock,
  EnvelopeSimple as Mail,
  Phone,
  Eye,
  EyeSlash as EyeOff,
} from "@phosphor-icons/react";
import ThemeToggle from "./ThemeToggle";
import LiquidGlass from "./LiquidGlass";

interface StudyProgram {
  id: number;
  code: string;
  name: string;
  faculty: string;
}

interface AuthStudioProps {
  studyPrograms: StudyProgram[];
  onAuthenticated: () => void;
}

interface EmailPreviewIdentity {
  name: string;
  email: string;
  role: string;
  user_type: string;
  nim: string | null;
  study_program_name: string | null;
  faculty: string | null;
  organization_name: string | null;
  institution: string;
}

function formatNameFromEmailPrefix(rawEmail: string): string {
  const prefix = rawEmail.split("@")[0] || "";
  if (!prefix) return "";
  return prefix
    .replace(/[._-]+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim();
}

export default function AuthStudio({
  studyPrograms,
  onAuthenticated,
}: AuthStudioProps) {
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [userType, setUserType] = useState<"mahasiswa_unperba" | "umum">(
    "mahasiswa_unperba"
  );

  const [name, setName] = useState("");
  const [nim, setNim] = useState("");
  const [studyProgramId, setStudyProgramId] = useState<number>(5);
  const [institution, setInstitution] = useState("");
  const [phoneWa, setPhoneWa] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);

  const [emailPreview, setEmailPreview] =
    useState<EmailPreviewIdentity | null>(null);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Live Identity Lookup on Login Mode when typing Email
  useEffect(() => {
    if (authMode !== "login") return;
    const clean = email.trim();
    if (!clean || !clean.includes("@")) {
      setEmailPreview(null);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const res = await fetch("/api/auth", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "preview_by_email",
            email: clean,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          setEmailPreview(data.preview || null);
        }
      } catch {
        // Ignore network error during live typing
      }
    }, 220);

    return () => clearTimeout(timer);
  }, [email, authMode]);

  // Interactive 3D Perspective Tilt for the Digital Student Pass
  const tiltX = useMotionValue(0);
  const tiltY = useMotionValue(0);
  const rotateX = useSpring(useTransform(tiltY, [-0.5, 0.5], [10, -10]), {
    stiffness: 260,
    damping: 24,
  });
  const rotateY = useSpring(useTransform(tiltX, [-0.5, 0.5], [-12, 12]), {
    stiffness: 260,
    damping: 24,
  });

  function handlePassMouseMove(e: React.MouseEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    tiltX.set(nx);
    tiltY.set(ny);
  }

  function handlePassMouseLeave() {
    tiltX.set(0);
    tiltY.set(0);
  }

  const selectedProdi =
    studyPrograms.find((p) => p.id === Number(studyProgramId)) ||
    studyPrograms[4] || {
      name: "Informatika",
      faculty: "Fakultas Sains dan Teknik",
    };

  const isNimValid = /^[0-9]{8}$/.test(nim.trim());

  // Compute Live Card Values for both Login and Register modes
  const cardBadgeLabel =
    authMode === "register"
      ? userType === "mahasiswa_unperba"
        ? "KARTU PESERTA MAHASISWA"
        : "KARTU PESERTA UMUM"
      : emailPreview
      ? emailPreview.role === "super_admin"
        ? "OTORITAS ADMIN PUSAT UNPERBA"
        : emailPreview.role === "organizer"
        ? "KARTU PENYELENGGARA UKM / HIMA"
        : emailPreview.user_type === "mahasiswa_unperba"
        ? "KARTU MAHASISWA TERVERIFIKASI ✓"
        : "KARTU PESERTA UMUM TERDAFTAR ✓"
      : "KARTU AKSES PORTAL UNPERBA";

  const cardDisplayName =
    authMode === "register"
      ? name || "Nama Lengkap Anda"
      : emailPreview?.organization_name ||
        emailPreview?.name ||
        formatNameFromEmailPrefix(email) ||
        "Ketik Email Akun Anda";

  const cardDisplayNim =
    authMode === "register"
      ? userType === "mahasiswa_unperba"
        ? nim || "00000000"
        : null
      : emailPreview?.nim || null;

  const cardDisplayProdi =
    authMode === "register"
      ? userType === "mahasiswa_unperba"
        ? `S1 ${selectedProdi.name} • ${selectedProdi.faculty}`
        : institution || "Masyarakat Umum / Eksternal"
      : emailPreview
      ? emailPreview.study_program_name
        ? `S1 ${emailPreview.study_program_name} • ${
            emailPreview.faculty || "UNPERBA"
          }`
        : emailPreview.organization_name
        ? `${emailPreview.organization_name} • Universitas Perwira Purbalingga`
        : emailPreview.institution || "Universitas Perwira Purbalingga"
      : "Universitas Perwira Purbalingga";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);
    try {
      const payload =
        authMode === "login"
          ? { action: "login", email, password }
          : {
              action: "register",
              name,
              email,
              password,
              user_type: userType,
              nim: userType === "mahasiswa_unperba" ? nim : null,
              study_program_id:
                userType === "mahasiswa_unperba" ? studyProgramId : null,
              institution:
                userType === "mahasiswa_unperba"
                  ? "Universitas Perwira Purbalingga"
                  : institution,
              phone_wa: phoneWa,
            };

      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal memproses autentikasi.");
      }
      onAuthenticated();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Terjadi kesalahan.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col justify-between py-6 px-4 sm:px-8 relative overflow-hidden">
      {/* Top Minimal Architectural Strip + Theme Switcher */}
      <header className="w-full max-w-[1180px] mx-auto flex items-center justify-between gap-2 relative z-30">
        <LiquidGlass
          material="clear"
          refract
          interactive
          bezelWidth={14}
          strength={14}
          radius={999}
          className="px-4 py-2 rounded-full"
          contentClassName="flex items-center gap-3"
        >
          <img
            src="/images/logo-unperba.png"
            alt="Logo UNPERBA"
            className="w-6 h-6 object-contain"
          />
          <span className="text-xs font-extrabold tracking-tight text-slate-900">
            UNPERBA <span className="text-unperba-emerald">Event</span>
          </span>
          <span className="hidden sm:inline text-slate-300">|</span>
          <span className="hidden sm:inline text-[11px] font-medium text-slate-600">
            Portal Resmi Kegiatan & E-Sertifikat Kampus
          </span>
        </LiquidGlass>

        <div className="flex items-center gap-2.5">
          <ThemeToggle />
          <LiquidGlass
            material="clear"
            refract={false}
            interactive
            radius={999}
            className="hidden md:block px-3.5 py-1.5 rounded-full"
            contentClassName="flex items-center gap-2 text-[11px] font-semibold text-unperba-deep"
          >
            <span className="w-2 h-2 rounded-full bg-unperba-emerald" />
            <span>Universitas Perwira Purbalingga • 2026</span>
          </LiquidGlass>
        </div>
      </header>

      {/* Main Z-Axis Overlapping Spatial Stage (100% Clean Neutral Background) */}
      <main className="w-full max-w-[1180px] mx-auto my-auto py-8 relative">
        <div className="relative flex flex-col lg:flex-row items-center justify-center">
          {/* 1. LEFT EMERALD ARCHITECTURAL POSTER SLAB */}
          <motion.section
            initial={{ opacity: 0, x: -24 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 28 }}
            className="relative w-full lg:w-[540px] min-h-[540px] lg:min-h-[610px] rounded-[30px] p-7 sm:p-9 flex flex-col justify-between overflow-hidden shadow-2xl text-white select-none z-10 border border-white/20"
            style={{ background: "#093821" }}
          >
            <div
              className="absolute inset-0 opacity-10 pointer-events-none"
              style={{
                backgroundImage:
                  "linear-gradient(to right, rgba(255,255,255,0.2) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.2) 1px, transparent 1px)",
                backgroundSize: "36px 36px",
              }}
            />

            <div className="relative z-10 space-y-4">
              <div className="flex items-center space-x-3.5">
                <div className="w-[52px] h-[52px] rounded-[16px] bg-white flex items-center justify-center shadow-lg p-1.5 flex-shrink-0">
                  <img
                    src="/images/logo-unperba.png"
                    alt="Logo UNPERBA"
                    className="w-full h-full object-contain"
                  />
                </div>
                <div>
                  <p className="text-[11px] font-bold tracking-widest text-unperba-highlight uppercase font-mono leading-none">
                    UNIVERSITAS PERWIRA PURBALINGGA
                  </p>
                  <h2 className="text-xl font-extrabold text-white tracking-tight mt-1">
                    UNPERBA Event
                  </h2>
                </div>
              </div>

              <div className="lg:pr-12 pt-1">
                <h1 className="text-2xl sm:text-[26px] font-extrabold text-white leading-tight tracking-tight">
                  Satu Portal Kegiatan, Presensi &{" "}
                  <span className="text-unperba-highlight">
                    E-Sertifikat Kampus
                  </span>
                </h1>
                <p className="text-xs text-emerald-100/80 mt-2.5 leading-relaxed">
                  Temukan seminar, workshop himpunan mahasiswa, dan pelatihan
                  fakultas di lingkungan Universitas Perwira Purbalingga. Kelola
                  pendaftaran, kehadiran, dan klaim e-sertifikat secara terpadu.
                </p>
              </div>
            </div>

            {/* LIVE INTERACTIVE 3D DIGITAL CREDENTIAL PASS PREVIEW */}
            <div
              className="relative z-10 my-6 lg:my-auto lg:pr-12"
              style={{ perspective: 1000 }}
            >
              <motion.div
                layout
                onMouseMove={handlePassMouseMove}
                onMouseLeave={handlePassMouseLeave}
                style={{ rotateX, rotateY, transformStyle: "preserve-3d" }}
                whileHover={{ scale: 1.02 }}
                className="relative w-full rounded-[22px] p-5 dark-glass-card hologram-shimmer cursor-pointer"
              >
                <div className="flex items-center justify-between border-b border-white/15 pb-3">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold font-mono tracking-wider bg-unperba-highlight/20 text-unperba-highlight border border-unperba-highlight/40">
                    <span className="w-1.5 h-1.5 rounded-full bg-unperba-highlight mr-1.5 animate-pulse" />
                    {cardBadgeLabel}
                  </span>
                  <span className="text-[10px] font-mono text-emerald-200/70 uppercase">
                    E-PASS • 2026
                  </span>
                </div>

                <div className="mt-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold tracking-wider text-emerald-200/70 uppercase">
                      {emailPreview?.role === "organizer"
                        ? "UNIT ORGANISASI / PENYELENGGARA"
                        : "NAMA PEMEGANG KARTU"}
                    </p>
                    <p className="text-lg font-bold text-white tracking-tight truncate">
                      {cardDisplayName}
                    </p>
                    <p className="font-mono text-[11px] text-emerald-200/80 truncate">
                      {email || "nama@student.unperba.ac.id"}
                    </p>
                  </div>

                  {cardDisplayNim ? (
                    <div className="text-right shrink-0">
                      <p className="text-[10px] font-semibold tracking-wider text-emerald-200/70 uppercase font-mono">
                        NIM (8 DIGIT)
                      </p>
                      <div className="mt-0.5 inline-block bg-black/40 px-2.5 py-1 rounded-lg border border-unperba-highlight/45">
                        <span className="font-tabular text-base font-bold text-unperba-highlight tracking-wider">
                          {cardDisplayNim}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="w-10 h-10 rounded-xl bg-white/15 p-2 flex items-center justify-center border border-white/25 shrink-0">
                      <QrCode className="w-full h-full text-unperba-highlight" />
                    </div>
                  )}
                </div>

                <div className="mt-3.5 pt-3 border-t border-white/15 flex items-center justify-between">
                  <div>
                    <p className="text-[10px] text-emerald-200/70 uppercase">
                      {authMode === "register" && userType === "umum"
                        ? "ASAL INSTANSI"
                        : "PROGRAM STUDI / INSTITUSI"}
                    </p>
                    <p className="text-xs font-semibold text-white/95 mt-0.5">
                      {cardDisplayProdi}
                    </p>
                  </div>
                </div>

                <div className="mt-4 bg-black/30 rounded-xl px-3 py-2 flex items-center space-x-2 border border-white/10">
                  <CheckCircle2 className="w-3.5 h-3.5 text-unperba-highlight flex-shrink-0" />
                  <span className="text-[11px] text-emerald-100/90 font-medium">
                    {emailPreview
                      ? `Identitas Terdeteksi: ${emailPreview.name}`
                      : "Terintegrasi dengan Data 8 Program Studi Resmi UNPERBA"}
                  </span>
                </div>
              </motion.div>
            </div>

            <div className="relative z-10 pt-3 border-t border-white/15 flex items-center justify-between text-[11px] text-emerald-200/80 font-mono">
              <span>Biro Kemahasiswaan & Alumni</span>
              <span>Jl. S. Parman No. 53 Purbalingga</span>
            </div>
          </motion.section>

          {/* 2. RIGHT OVERLAPPING TRUE OPTICAL LIQUID GLASS CARD (SDF Meniscus Refraction + Specular Rim) */}
          <motion.div
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{
              type: "spring",
              stiffness: 300,
              damping: 28,
              delay: 0.05,
            }}
            className="relative w-full lg:w-[540px] lg:-ml-16 mt-6 lg:mt-0 z-20"
          >
            <LiquidGlass
              as="section"
              material="prism"
              refract
              interactive
              bezelWidth={24}
              strength={18}
              radius={28}
              className="w-full rounded-[28px] p-6 sm:p-8"
            >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-300/80">
              <div>
                <h3 className="text-xl font-extrabold text-slate-900 tracking-tight">
                  {authMode === "login"
                    ? "Selamat Datang Kembali"
                    : "Buat Akun Peserta"}
                </h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  {authMode === "login"
                    ? "Masuk menggunakan akun Peserta, Panitia UKM, atau Admin."
                    : "Lengkapi data identitas untuk pendaftaran acara dan e-sertifikat."}
                </p>
              </div>

              <div className="glass-well p-1 rounded-full flex items-center self-start sm:self-auto shrink-0">
                {(["login", "register"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => {
                      setAuthMode(m);
                      setErrorMsg(null);
                    }}
                    className={`relative px-4 py-1.5 rounded-full text-xs font-bold transition-colors ${
                      authMode === m
                        ? "text-unperba-deep"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {authMode === m && (
                      <motion.span
                        layoutId="authModePill"
                        transition={{
                          type: "spring",
                          stiffness: 420,
                          damping: 32,
                        }}
                        className="absolute inset-0 rounded-full bg-white shadow-sm border border-slate-300/70"
                      />
                    )}
                    <span className="relative z-10">
                      {m === "login" ? "Masuk" : "Daftar Baru"}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {errorMsg && (
              <div className="mt-4 p-3 rounded-xl bg-red-50/95 border border-red-200 text-xs font-semibold text-red-700">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <AnimatePresence initial={false}>
                {authMode === "register" && (
                  <motion.div
                    key="register-fields"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                    className="overflow-hidden"
                  >
                    <div className="space-y-4 pb-0.5">
                    <div className="flex items-center justify-between gap-1.5 glass-well p-1.5 rounded-2xl">
                      {(
                        [
                          {
                            id: "mahasiswa_unperba",
                            label: "Mahasiswa UNPERBA",
                            icon: GraduationCap,
                          },
                          {
                            id: "umum",
                            label: "Peserta Umum",
                            icon: Building2,
                          },
                        ] as const
                      ).map((item) => {
                        const Icon = item.icon;
                        const active = userType === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => setUserType(item.id)}
                            className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                              active
                                ? "bg-white text-unperba-deep shadow-sm border border-slate-300/70"
                                : "text-slate-600 hover:text-slate-900 border border-transparent"
                            }`}
                          >
                            <Icon className="w-3.5 h-3.5 text-unperba-emerald" />
                            <span>{item.label}</span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="p-3.5 rounded-2xl glass-well space-y-3.5">
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
                        <div
                          className={
                            userType === "mahasiswa_unperba"
                              ? "sm:col-span-7"
                              : "sm:col-span-12"
                          }
                        >
                          <label className="glass-label flex items-center justify-between">
                            <span>Nama Lengkap Peserta</span>
                            <span className="text-[10px] text-slate-500 font-normal">
                              Sesuai ejaan sertifikat
                            </span>
                          </label>
                          <input
                            type="text"
                            required
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            className="w-full h-11 px-3.5 text-xs font-semibold rounded-[14px] glass-input"
                            placeholder="Masukkan nama lengkap Anda"
                          />
                        </div>

                        {userType === "mahasiswa_unperba" && (
                          <div className="sm:col-span-5">
                            <label className="glass-label flex items-center justify-between">
                              <span>NIM (8 Digit)</span>
                              {nim.length > 0 && (
                                <span
                                  className={`text-[10px] font-mono font-bold ${
                                    isNimValid
                                      ? "text-unperba-emerald"
                                      : "text-amber-700"
                                  }`}
                                >
                                  {isNimValid ? "Valid ✓" : "8 Angka"}
                                </span>
                              )}
                            </label>
                            <input
                              type="text"
                              required
                              maxLength={8}
                              value={nim}
                              onChange={(e) =>
                                setNim(e.target.value.replace(/[^0-9]/g, ""))
                              }
                              className="w-full h-11 px-3.5 font-tabular text-xs font-bold rounded-[14px] glass-input tracking-wider"
                              placeholder="Contoh: 02405024"
                            />
                          </div>
                        )}
                      </div>

                      {userType === "mahasiswa_unperba" ? (
                        <div>
                          <label className="glass-label flex items-center justify-between">
                            <span>Program Studi</span>
                            <span className="text-[10px] text-slate-500 font-medium">
                              8 Program Studi UNPERBA
                            </span>
                          </label>
                          <select
                            value={studyProgramId}
                            onChange={(e) =>
                              setStudyProgramId(Number(e.target.value))
                            }
                            className="w-full h-11 px-3.5 text-xs font-semibold rounded-[14px] glass-input cursor-pointer"
                          >
                            {studyPrograms.map((sp) => (
                              <option key={sp.id} value={sp.id}>
                                S1 {sp.name} — {sp.faculty}
                              </option>
                            ))}
                          </select>
                        </div>
                      ) : (
                        <div>
                          <label className="glass-label">
                            Asal Instansi / Sekolah / Komunitas
                          </label>
                          <input
                            type="text"
                            required
                            value={institution}
                            onChange={(e) => setInstitution(e.target.value)}
                            className="w-full h-11 px-3.5 text-xs font-semibold rounded-[14px] glass-input"
                            placeholder="Masukkan asal instansi atau Umum"
                          />
                        </div>
                      )}

                      <div>
                        <label className="glass-label flex items-center gap-1.5">
                          <Phone className="w-3.5 h-3.5 text-unperba-emerald" />
                          <span>Nomor WhatsApp Aktif</span>
                        </label>
                        <input
                          type="tel"
                          required
                          value={phoneWa}
                          onChange={(e) => setPhoneWa(e.target.value)}
                          className="w-full h-11 px-3.5 font-tabular text-xs font-semibold rounded-[14px] glass-input"
                          placeholder="08xxxxxxxxxx"
                        />
                      </div>
                    </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="p-3.5 rounded-2xl glass-well space-y-3.5">
                <div>
                  <label className="glass-label flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5 text-unperba-emerald" />
                      <span>Alamat Email</span>
                    </span>
                    {authMode === "login" && emailPreview && (
                      <span className="text-[10px] font-mono font-bold text-unperba-emerald">
                        ✓ {emailPreview.name}
                      </span>
                    )}
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full h-11 px-3.5 text-xs font-semibold rounded-[14px] glass-input"
                    placeholder="nama@email.com"
                  />
                </div>

                <div>
                  <label className="glass-label flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-unperba-emerald" />
                    <span>Kata Sandi</span>
                  </label>
                  <div className="relative">
                    <input
                      type={showPass ? "text" : "password"}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full h-11 px-3.5 pr-10 text-xs font-semibold rounded-[14px] glass-input"
                      placeholder="Masukkan kata sandi"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass(!showPass)}
                      className="absolute inset-y-0 right-0 px-3.5 flex items-center text-slate-500 hover:text-slate-700"
                    >
                      {showPass ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full h-12 rounded-[14px] text-white text-xs font-bold tracking-wide uppercase specular-emerald-btn flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-50"
              >
                <span>
                  {loading
                    ? "Memverifikasi..."
                    : authMode === "login"
                    ? "Masuk ke Portal"
                    : "Daftar & Aktifkan Akun"}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <p className="text-center text-[11px] text-slate-600 pt-1">
                {authMode === "login" ? (
                  <>
                    Belum punya akun peserta?{" "}
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode("register");
                        setErrorMsg(null);
                      }}
                      className="font-bold text-unperba-emerald hover:underline"
                    >
                      Daftar di sini
                    </button>
                  </>
                ) : (
                  <>
                    Sudah memiliki akun?{" "}
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode("login");
                        setErrorMsg(null);
                      }}
                      className="font-bold text-unperba-emerald hover:underline"
                    >
                      Masuk sekarang
                    </button>
                  </>
                )}
              </p>
            </form>
            </LiquidGlass>
          </motion.div>
        </div>
      </main>

      {/* Authentic Official Campus Footer */}
      <footer className="w-full max-w-[1180px] mx-auto pt-4 flex flex-col sm:flex-row items-center justify-between gap-1.5 text-center sm:text-left text-[11px] text-slate-500">
        <span>
          © 2026 Universitas Perwira Purbalingga (UNPERBA) • Jl. S. Parman No.
          53, Purbalingga
        </span>
        <span className="font-medium text-slate-500">
          Biro Kemahasiswaan & Alumni UNPERBA
        </span>
      </footer>
    </div>
  );
}
