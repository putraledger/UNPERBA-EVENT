"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  CheckCircle as CheckCircle2,
  Clock,
  Warning as AlertTriangle,
  ArrowSquareOut as ExternalLink,
  UploadSimple as Upload,
  ChatTeardropText as MessageSquare,
  Certificate as Award,
  PaperPlaneTilt as Send,
  Copy,
  Check,
  QrCode,
  ShieldWarning as ShieldAlert,
  SealCheck as FileCheck2,
  Star,
  X,
  MagnifyingGlassPlus as ZoomIn,
} from "@phosphor-icons/react";
import ConfirmDialog from "./ConfirmDialog";
import ImageLightbox from "./ImageLightbox";
import LiveCountdown from "./LiveCountdown";
import LiquidGlass from "./LiquidGlass";

export interface TicketRegistration {
  id: number;
  user_id: number;
  ticket_category_id: number;
  ticket_code: string;
  certificate_name: string;
  payment_status: "unpaid" | "pending" | "paid" | "rejected" | "expired";
  payment_deadline: string | null;
  attendance_status: "absent" | "pending" | "present";
  registered_at: string;
  category_name: string;
  ticket_price: number;
  event_id: number;
  event_title: string;
  event_description: string;
  event_type: "online" | "offline";
  event_target: "umum" | "khusus_unperba";
  start_date: string;
  end_date: string;
  location: string;
  wa_link: string;
  event_status: "draft" | "published" | "ongoing" | "completed" | "cancelled";
  cert_type: "individual" | "batch";
  cert_batch_link: string | null;
  cert_publish_status: "hidden" | "published";
  organizer_name: string;
  nim: string | null;
  study_program_name: string | null;
  institution: string;
  attendance_method: string | null;
  attendance_proof_image: string | null;
  attendance_notes: string | null;
  individual_drive_link: string | null;
  claimed_at: string | null;
  payments: Array<{
    id: number;
    amount: number;
    proof_image: string;
    status: string;
    rejection_reason: string | null;
    provider_name: string;
  }>;
  disputes: Array<{
    id: number;
    reason: string;
    proof_image: string;
    status: string;
    admin_note: string | null;
  }>;
  available_payment_methods: Array<{
    id: number;
    method_type: "transfer" | "qris";
    provider_name: string;
    account_number: string | null;
    account_name: string | null;
    qris_image: string | null;
  }>;
}

interface BoardingPassStudioProps {
  registrations: TicketRegistration[];
  initialFilter?: "all" | "ready_cert" | "action_needed";
  onRefresh: () => void;
  onNotify: (msg: string, type?: "success" | "error") => void;
}

export default function BoardingPassStudio({
  registrations,
  initialFilter = "all",
  onRefresh,
  onNotify,
}: BoardingPassStudioProps) {
  const [filter, setFilter] = useState<"all" | "ready_cert" | "action_needed">(
    initialFilter
  );

  useEffect(() => {
    setFilter(initialFilter);
  }, [initialFilter]);

  const [activePayRegId, setActivePayRegId] = useState<number | null>(null);
  const [selectedPmId, setSelectedPmId] = useState<number>(0);
  const [payFile, setPayFile] = useState<File | null>(null);
  const [copiedAcc, setCopiedAcc] = useState<string | null>(null);

  const [disputeReason, setDisputeReason] = useState<Record<number, string>>(
    {}
  );
  const [disputeFile, setDisputeFile] = useState<Record<number, File | null>>(
    {}
  );
  const [onlineFile, setOnlineFile] = useState<Record<number, File | null>>({});

  // Confirm Dialog state for Dispute submission
  const [confirmDisputeReg, setConfirmDisputeReg] =
    useState<TicketRegistration | null>(null);

  // Lightbox for QRIS zoom
  const [lightboxImg, setLightboxImg] = useState<{
    src: string;
    title: string;
  } | null>(null);

  // Claimed certificate modal
  const [claimedCertModal, setClaimedCertModal] = useState<{
    reg: TicketRegistration;
    driveLink: string;
  } | null>(null);

  // Feedback modal
  const [feedbackReg, setFeedbackReg] = useState<TicketRegistration | null>(
    null
  );
  const [fbCategory, setFbCategory] = useState<
    "sertifikat" | "acara" | "pembayaran" | "lainnya"
  >("sertifikat");
  const [fbRating, setFbRating] = useState<number>(5);
  const [fbMessage, setFbMessage] = useState<string>("");

  const [submittingId, setSubmittingId] = useState<number | null>(null);

  const isEligibleForCert = (r: TicketRegistration) =>
    r.event_status === "completed" &&
    r.cert_publish_status === "published" &&
    r.payment_status === "paid" &&
    r.attendance_status === "present";

  const needsAction = (r: TicketRegistration) =>
    r.payment_status === "unpaid" ||
    r.payment_status === "rejected" ||
    (r.payment_status === "paid" && r.attendance_status !== "present");

  const filtered = registrations.filter((r) => {
    if (filter === "ready_cert") return isEligibleForCert(r);
    if (filter === "action_needed") return needsAction(r);
    return true;
  });

  const readyCertCount = registrations.filter(isEligibleForCert).length;
  const actionCount = registrations.filter(needsAction).length;

  async function handleUploadPayment(reg: TicketRegistration) {
    const pmId = selectedPmId || reg.available_payment_methods[0]?.id || 1;
    setSubmittingId(reg.id);
    try {
      const formData = new FormData();
      formData.append("registration_id", String(reg.id));
      formData.append("payment_method_id", String(pmId));
      if (payFile) {
        formData.append("proof_image", payFile);
      }

      const res = await fetch("/api/payments", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      onNotify(data.message, "success");
      setActivePayRegId(null);
      setPayFile(null);
      onRefresh();
    } catch (err: unknown) {
      onNotify(
        err instanceof Error ? err.message : "Gagal mengunggah bukti bayar.",
        "error"
      );
    } finally {
      setSubmittingId(null);
    }
  }

  async function handleUploadOnlineProof(reg: TicketRegistration) {
    setSubmittingId(reg.id);
    try {
      const formData = new FormData();
      formData.append("action", "online_proof");
      formData.append("registration_id", String(reg.id));
      if (onlineFile[reg.id]) {
        formData.append("proof_image", onlineFile[reg.id]!);
      }

      const res = await fetch("/api/attendances", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      onNotify(data.message, "success");
      onRefresh();
    } catch (err: unknown) {
      onNotify(
        err instanceof Error ? err.message : "Gagal mengunggah bukti hadir.",
        "error"
      );
    } finally {
      setSubmittingId(null);
    }
  }

  async function executeSubmitDispute(reg: TicketRegistration) {
    const reasonText = (disputeReason[reg.id] || "").trim();
    if (!reasonText) {
      onNotify("Mohon isi alasan kronologi kehadiran Anda terlebih dahulu.", "error");
      setConfirmDisputeReg(null);
      return;
    }
    setSubmittingId(reg.id);
    try {
      const formData = new FormData();
      formData.append("action", "dispute");
      formData.append("registration_id", String(reg.id));
      formData.append("reason", reasonText);
      if (disputeFile[reg.id]) {
        formData.append("proof_image", disputeFile[reg.id]!);
      }

      const res = await fetch("/api/attendances", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      onNotify(data.message, "success");
      setConfirmDisputeReg(null);
      onRefresh();
    } catch (err: unknown) {
      onNotify(
        err instanceof Error ? err.message : "Gagal mengirim sanggahan.",
        "error"
      );
    } finally {
      setSubmittingId(null);
    }
  }

  async function handleClaimCertificate(reg: TicketRegistration) {
    setSubmittingId(reg.id);
    try {
      const res = await fetch("/api/certificates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ registration_id: reg.id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      onNotify(data.message, "success");
      setClaimedCertModal({ reg, driveLink: data.drive_link });
      onRefresh();
    } catch (err: unknown) {
      onNotify(
        err instanceof Error ? err.message : "Gagal mengklaim sertifikat.",
        "error"
      );
    } finally {
      setSubmittingId(null);
    }
  }

  async function handleSubmitFeedback(e: React.FormEvent) {
    e.preventDefault();
    if (!feedbackReg) return;
    setSubmittingId(feedbackReg.id);
    try {
      const res = await fetch("/api/certificates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "feedback",
          event_id: feedbackReg.event_id,
          category: fbCategory,
          rating: fbRating,
          message: fbMessage,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      onNotify(data.message, "success");
      setFeedbackReg(null);
      setFbMessage("");
    } catch (err: unknown) {
      onNotify(
        err instanceof Error ? err.message : "Gagal mengirim evaluasi.",
        "error"
      );
    } finally {
      setSubmittingId(null);
    }
  }

  return (
    <div className="w-full max-w-[1160px] mx-auto px-4 sm:px-8 pt-2 pb-24">
      {/* Header & Summary Capsule */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              {initialFilter === "ready_cert"
                ? "Portofolio & Klaim E-Sertifikat"
                : "Tiket & Kegiatan Saya"}
            </h1>
            <span className="font-tabular text-xs px-3 py-0.5 rounded-full bg-unperba-mint text-unperba-deep font-bold border border-unperba-border">
              {registrations.length} Tiket
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 max-w-2xl">
            Pantau status pembayaran, tautan Grup WhatsApp peserta, pencatatan
            kehadiran, pengajuan sanggahan, dan klaim e-sertifikat resmi Anda.
          </p>
        </div>

        <LiquidGlass
          material="prism"
          interactive
          radius={18}
          className="px-4 py-2.5 rounded-2xl self-start md:self-auto"
          contentClassName="flex items-center gap-3"
        >
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-unperba-emerald" />
            <span className="text-xs font-bold text-slate-800">
              {readyCertCount} Sertifikat Siap
            </span>
          </div>
          <span className="text-slate-300">|</span>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
            <span className="text-xs font-bold text-slate-800">
              {actionCount} Perlu Tindakan
            </span>
          </div>
        </LiquidGlass>
      </div>

      {/* iOS Segmented Filter Capsule (Prism Liquid Glass) */}
      <LiquidGlass
        material="clear"
        refract
        interactive
        bezelWidth={14}
        strength={14}
        radius={999}
        className="p-1.5 rounded-full w-fit mb-6"
        contentClassName="flex items-center gap-1 flex-wrap"
      >
        {(
          [
            {
              id: "all",
              label: `Semua Tiket (${registrations.length})`,
              dot: "bg-slate-700",
            },
            {
              id: "ready_cert",
              label: `Siap Klaim Sertifikat (${readyCertCount})`,
              dot: "bg-unperba-emerald",
            },
            {
              id: "action_needed",
              label: `Perlu Tindakan (${actionCount})`,
              dot: "bg-amber-500",
            },
          ] as const
        ).map((tab) => {
          const active = filter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-4 py-1.5 rounded-full text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
                active
                  ? "bg-white text-unperba-deep shadow-sm border border-slate-200/80"
                  : "text-slate-600 hover:text-slate-900 border border-transparent"
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${tab.dot}`} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </LiquidGlass>

      {/* Boarding Passes Stack */}
      <div className="space-y-6">
        {filtered.length === 0 && (
          <div className="liquid-glass-card rounded-3xl p-12 text-center space-y-2">
            <Award className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-sm font-extrabold text-slate-800">
              Belum ada tiket pada kategori ini
            </p>
            <p className="text-xs text-slate-500">
              Jelajahi seminar atau workshop kampus yang tersedia untuk mulai
              mendaftar.
            </p>
          </div>
        )}

        {filtered.map((reg) => {
          const eligible = isEligibleForCert(reg);
          const latestDispute = reg.disputes[0];
          const latestPayment = reg.payments[0];

          let fillWidth = "25%";
          let fillGradient =
            "from-unperba-deep via-unperba-emerald to-amber-500";
          if (reg.payment_status === "paid") {
            fillWidth = "55%";
            fillGradient =
              "from-unperba-deep via-unperba-emerald to-unperba-emerald";
          }
          if (
            reg.payment_status === "paid" &&
            reg.attendance_status === "absent" &&
            reg.event_status === "completed"
          ) {
            fillWidth = "68%";
            fillGradient = "from-unperba-deep via-unperba-emerald to-red-600";
          }
          if (
            reg.payment_status === "paid" &&
            reg.attendance_status === "present"
          ) {
            fillWidth = eligible ? "100%" : "82%";
            fillGradient =
              "from-unperba-pine via-unperba-emerald to-emerald-400";
          }

          return (
            <motion.div
              key={reg.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <LiquidGlass
                as="article"
                material="prism"
                interactive
                radius={26}
                className="relative rounded-[26px] overflow-hidden transition-all duration-300"
                contentClassName="flex flex-col lg:flex-row"
              >
              {/* LEFT MAIN ZONE (66%) */}
              <div className="lg:w-[66%] p-6 sm:p-7 flex flex-col justify-between space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-3 py-1 rounded-full bg-unperba-mint text-unperba-deep border border-unperba-border text-[11px] font-bold">
                      {reg.organizer_name} •{" "}
                      {reg.event_target === "khusus_unperba"
                        ? "Khusus Mahasiswa UNPERBA"
                        : "Terbuka Umum"}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-white/80 text-slate-700 border border-white font-mono text-[11px] font-semibold uppercase">
                      {reg.event_type} • {reg.category_name}
                    </span>
                  </div>
                  <div className="text-xs font-mono text-slate-500">
                    Status:{" "}
                    <strong className="uppercase text-slate-800">
                      {reg.event_status}
                    </strong>
                  </div>
                </div>

                <div>
                  <h2 className="text-xl sm:text-[22px] font-extrabold text-slate-900 tracking-tight leading-snug">
                    {reg.event_title}
                  </h2>
                  <p className="text-xs text-slate-600 mt-1">
                    Lokasi / Media: {reg.location}
                  </p>
                </div>

                {/* LIQUID CAPILLARY 4-STEP TUBE TRACKER */}
                <div className="py-1">
                  <div className="h-3.5 w-full rounded-full bg-slate-200/90 p-0.5 relative overflow-hidden shadow-inner border border-slate-300/70">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: fillWidth }}
                      transition={{
                        type: "spring",
                        stiffness: 180,
                        damping: 26,
                      }}
                      className={`h-full rounded-full bg-gradient-to-r ${fillGradient} liquid-progress-active shadow-[0_0_14px_rgba(21,128,61,0.5)]`}
                    />
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3">
                    <div className="flex flex-col">
                      <span className="text-xs font-bold text-unperba-emerald flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        <span>1. Terdaftar</span>
                      </span>
                      <span className="font-tabular text-[11px] text-slate-500">
                        {reg.ticket_code}
                      </span>
                    </div>

                    <div className="flex flex-col">
                      <span
                        className={`text-xs font-bold flex items-center gap-1 ${
                          reg.payment_status === "paid"
                            ? "text-unperba-emerald"
                            : reg.payment_status === "pending"
                            ? "text-amber-700"
                            : "text-red-600"
                        }`}
                      >
                        {reg.payment_status === "paid" ? (
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        ) : (
                          <Clock className="w-3.5 h-3.5 shrink-0" />
                        )}
                        <span>
                          2.{" "}
                          {reg.payment_status === "paid"
                            ? "Lunas"
                            : reg.payment_status === "pending"
                            ? "Menunggu Verifikasi"
                            : reg.payment_status === "rejected"
                            ? "Bukti Ditolak"
                            : reg.payment_status === "expired"
                            ? "Kedaluwarsa"
                            : "Belum Bayar"}
                        </span>
                      </span>
                      <span className="font-tabular text-[11px] text-slate-600 font-semibold">
                        {Number(reg.ticket_price) === 0
                          ? "Gratis"
                          : `Rp ${Number(reg.ticket_price).toLocaleString(
                              "id-ID"
                            )}`}
                      </span>
                    </div>

                    <div className="flex flex-col">
                      <span
                        className={`text-xs font-bold flex items-center gap-1 ${
                          reg.attendance_status === "present"
                            ? "text-unperba-emerald"
                            : reg.attendance_status === "pending"
                            ? "text-amber-700"
                            : "text-red-600"
                        }`}
                      >
                        {reg.attendance_status === "present" ? (
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        ) : (
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        )}
                        <span>
                          3.{" "}
                          {reg.attendance_status === "present"
                            ? "Hadir"
                            : reg.attendance_status === "pending"
                            ? "Verifikasi Bukti"
                            : "Belum Tercatat"}
                        </span>
                      </span>
                      <span className="font-mono text-[10px] text-slate-500">
                        {reg.attendance_method === "dispute_approved"
                          ? "Sanggahan Disetujui ✓"
                          : reg.attendance_method === "online_upload"
                          ? "Bukti Foto Daring"
                          : reg.attendance_method === "offline_admin"
                          ? "Daftar Hadir Fisik"
                          : latestDispute
                          ? `Sanggahan: ${latestDispute.status}`
                          : "Menunggu Presensi"}
                      </span>
                    </div>

                    <div className="flex flex-col">
                      <span
                        className={`text-xs font-bold flex items-center gap-1 ${
                          eligible
                            ? "text-unperba-deep bg-unperba-mint px-2 py-0.5 rounded-full w-fit border border-unperba-border"
                            : "text-slate-400"
                        }`}
                      >
                        <Award className="w-3.5 h-3.5 shrink-0" />
                        <span>4. {eligible ? "Siap Klaim ★" : "Terkunci"}</span>
                      </span>
                      <span className="font-mono text-[10px] text-slate-500 mt-0.5">
                        {eligible
                          ? reg.cert_type === "batch"
                            ? "Folder Bersama"
                            : "File Individu"
                          : "Syarat: Selesai & Hadir"}
                      </span>
                    </div>
                  </div>
                </div>

                {reg.payment_status === "rejected" &&
                  latestPayment?.rejection_reason && (
                    <div className="p-3 rounded-xl bg-red-50/90 border border-red-200 text-xs text-red-800 flex items-start gap-2">
                      <ShieldAlert className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                      <div>
                        <strong>Bukti Pembayaran Ditolak:</strong>{" "}
                        {latestPayment.rejection_reason}. Silakan unggah ulang
                        bukti pembayaran yang valid (batas waktu diperpanjang 12
                        jam).
                      </div>
                    </div>
                  )}

                <div className="flex flex-wrap items-center justify-between gap-2 glass-well px-4 py-2.5 rounded-xl">
                  <div className="flex items-center gap-2 flex-wrap font-mono text-xs text-slate-700">
                    <span>
                      Nama Sertifikat:{" "}
                      <strong className="text-slate-900">
                        {reg.certificate_name}
                      </strong>
                    </span>
                    {reg.nim && (
                      <>
                        <span className="text-slate-400">•</span>
                        <span>
                          NIM:{" "}
                          <strong className="text-unperba-emerald">
                            {reg.nim}
                          </strong>
                        </span>
                      </>
                    )}
                    {reg.study_program_name && (
                      <>
                        <span className="text-slate-400">•</span>
                        <span>Prodi: {reg.study_program_name}</span>
                      </>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setFeedbackReg(reg)}
                    className="text-xs font-bold text-unperba-emerald hover:text-unperba-deep flex items-center gap-1"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>Beri Evaluasi / Lapor Kendala ↗</span>
                  </button>
                </div>
              </div>

              {/* PERFORATED TEAR-LINE & CUTOUT NOTCHES */}
              <div className="relative hidden lg:flex flex-col items-center justify-center w-0">
                <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 w-7 h-7 ticket-notch rounded-full shadow-inner border border-slate-300/70 z-20" />
                <div className="w-px h-full border-r-2 border-dashed border-slate-300" />
                <div className="absolute -bottom-3.5 left-1/2 -translate-x-1/2 w-7 h-7 ticket-notch rounded-full shadow-inner border border-slate-300/70 z-20" />
              </div>
              <div className="relative flex lg:hidden items-center justify-center h-0 my-1">
                <div className="absolute -left-3.5 top-1/2 -translate-y-1/2 w-7 h-7 ticket-notch rounded-full shadow-inner border border-slate-300/70 z-20" />
                <div className="w-full h-px border-b-2 border-dashed border-slate-300" />
                <div className="absolute -right-3.5 top-1/2 -translate-y-1/2 w-7 h-7 ticket-notch rounded-full shadow-inner border border-slate-300/70 z-20" />
              </div>

              {/* RIGHT DETACHABLE TICKET STUB (34%) */}
              <div className="lg:w-[34%] bg-white/40 p-6 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-tabular text-base font-extrabold text-slate-900 tracking-tight">
                      {reg.ticket_code}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full font-mono text-[11px] font-bold ${
                        reg.payment_status === "paid"
                          ? "bg-unperba-mint text-unperba-deep border border-unperba-border"
                          : reg.payment_status === "pending"
                          ? "bg-amber-100 text-amber-800 border border-amber-300"
                          : "bg-red-100 text-red-700 border border-red-200"
                      }`}
                    >
                      {reg.payment_status === "paid"
                        ? "LUNAS"
                        : reg.payment_status === "pending"
                        ? "VERIFIKASI"
                        : reg.payment_status === "rejected"
                        ? "DITOLAK"
                        : reg.payment_status === "expired"
                        ? "KEDALUWARSA"
                        : "BELUM BAYAR"}
                    </span>
                  </div>

                  {reg.payment_status === "paid" ? (
                    <a
                      href={reg.wa_link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100/80 border border-emerald-200 text-unperba-deep text-xs font-bold flex items-center justify-between transition-colors"
                    >
                      <span>Gabung Grup WhatsApp Peserta</span>
                      <ExternalLink className="w-3.5 h-3.5 text-unperba-emerald" />
                    </a>
                  ) : (
                    <div className="px-3.5 py-2 rounded-xl bg-amber-50/90 border border-amber-200 text-amber-900 text-[11px] font-medium">
                      Tautan Grup WhatsApp akan terbuka setelah pembayaran
                      diverifikasi.
                    </div>
                  )}

                  {/* KONDISI A: UNPAID / REJECTED -> PEMBAYARAN MANUAL + LIVE COUNTDOWN */}
                  {(reg.payment_status === "unpaid" ||
                    reg.payment_status === "rejected") && (
                    <div className="p-3.5 rounded-2xl glass-well space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-slate-800">
                          Pembayaran Manual
                        </span>
                        {reg.payment_deadline && (
                          <span className="text-[10px] px-2 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300/60 font-bold flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            <LiveCountdown deadline={reg.payment_deadline} />
                          </span>
                        )}
                      </div>

                      {activePayRegId === reg.id ? (
                        <div className="space-y-2.5">
                          <div>
                            <label className="glass-label">
                              Pilih Metode Pembayaran
                            </label>
                            <select
                              value={
                                selectedPmId ||
                                reg.available_payment_methods[0]?.id ||
                                0
                              }
                              onChange={(e) =>
                                setSelectedPmId(Number(e.target.value))
                              }
                              className="w-full h-9 px-2.5 text-xs font-semibold rounded-xl glass-input"
                            >
                              {reg.available_payment_methods.map((pm) => (
                                <option key={pm.id} value={pm.id}>
                                  {pm.method_type === "qris"
                                    ? `[QRIS] ${pm.provider_name}`
                                    : `[Transfer] ${pm.provider_name} - ${pm.account_number}`}
                                </option>
                              ))}
                            </select>
                          </div>

                          {(() => {
                            const pm =
                              reg.available_payment_methods.find(
                                (m) => m.id === selectedPmId
                              ) || reg.available_payment_methods[0];
                            if (!pm) return null;
                            return pm.method_type === "transfer" ? (
                              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                                <div className="text-[11px]">
                                  <div className="font-bold text-slate-800">
                                    {pm.provider_name} •{" "}
                                    <span className="font-tabular">
                                      {pm.account_number}
                                    </span>
                                  </div>
                                  <div className="text-slate-500">
                                    a.n. {pm.account_name}
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => {
                                    navigator.clipboard.writeText(
                                      pm.account_number || ""
                                    );
                                    setCopiedAcc(pm.account_number || "");
                                    setTimeout(() => setCopiedAcc(null), 1500);
                                  }}
                                  className="px-2 py-1 rounded-lg bg-white border border-slate-200 text-[10px] font-bold text-unperba-emerald flex items-center gap-1"
                                >
                                  {copiedAcc === pm.account_number ? (
                                    <Check className="w-3 h-3" />
                                  ) : (
                                    <Copy className="w-3 h-3" />
                                  )}
                                  <span>Salin</span>
                                </button>
                              </div>
                            ) : (
                              <div className="p-2 rounded-xl bg-slate-50 border border-slate-200 text-center">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setLightboxImg({
                                      src:
                                        pm.qris_image ||
                                        "/uploads/qris/qris-hmif.svg",
                                      title: pm.provider_name,
                                    })
                                  }
                                  className="group relative inline-block"
                                >
                                  <img
                                    src={
                                      pm.qris_image ||
                                      "/uploads/qris/qris-hmif.svg"
                                    }
                                    alt="QRIS"
                                    className="w-32 h-32 mx-auto object-contain rounded-lg"
                                  />
                                  <span className="mt-1 inline-flex items-center gap-1 text-[10px] font-bold text-unperba-emerald">
                                    <ZoomIn className="w-3 h-3" />
                                    Klik untuk perbesar QRIS
                                  </span>
                                </button>
                              </div>
                            );
                          })()}

                          <label className="block">
                            <span className="text-[10px] font-bold text-slate-600">
                              Unggah Foto Bukti Bayar (JPG/PNG maks 2MB):
                            </span>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) =>
                                setPayFile(e.target.files?.[0] || null)
                              }
                              className="mt-1 block w-full text-[11px] text-slate-600 file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-[11px] file:font-bold file:bg-unperba-mint file:text-unperba-deep"
                            />
                          </label>

                          <button
                            type="button"
                            disabled={submittingId === reg.id}
                            onClick={() => handleUploadPayment(reg)}
                            className="w-full py-2 rounded-xl specular-emerald-btn text-white text-xs font-bold flex items-center justify-center gap-1.5"
                          >
                            <Upload className="w-3.5 h-3.5" />
                            <span>
                              {submittingId === reg.id
                                ? "Mengunggah..."
                                : "Kirim Bukti Pembayaran"}
                            </span>
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setActivePayRegId(reg.id);
                            setSelectedPmId(
                              reg.available_payment_methods[0]?.id || 0
                            );
                          }}
                          className="w-full py-2.5 rounded-xl specular-emerald-btn text-white text-xs font-bold flex items-center justify-center gap-1.5"
                        >
                          <QrCode className="w-3.5 h-3.5" />
                          <span>Bayar & Unggah Bukti</span>
                        </button>
                      )}
                    </div>
                  )}

                  {/* KONDISI B: EVENT ONLINE -> UNGGAH BUKTI KEHADIRAN */}
                  {reg.payment_status === "paid" &&
                    reg.event_type === "online" &&
                    reg.attendance_status !== "present" && (
                      <div className="p-3 rounded-2xl bg-white/85 border border-white space-y-2">
                        <div className="text-[11px] font-bold text-slate-800">
                          Presensi Event Daring (Screenshot Acara)
                        </div>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) =>
                            setOnlineFile({
                              ...onlineFile,
                              [reg.id]: e.target.files?.[0] || null,
                            })
                          }
                          className="block w-full text-[10px] text-slate-600 file:mr-2 file:py-1 file:px-2 file:rounded-lg file:border-0 file:text-[10px] file:font-bold file:bg-unperba-mint file:text-unperba-deep"
                        />
                        <button
                          type="button"
                          disabled={submittingId === reg.id}
                          onClick={() => handleUploadOnlineProof(reg)}
                          className="w-full py-2 rounded-xl specular-emerald-btn text-white text-xs font-bold flex items-center justify-center gap-1.5"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>Kirim Bukti Kehadiran Online</span>
                        </button>
                      </div>
                    )}

                  {/* KONDISI C: EVENT OFFLINE ABSENT -> FORM SANGGAHAN + CONFIRM DIALOG */}
                  {reg.payment_status === "paid" &&
                    reg.event_type === "offline" &&
                    reg.attendance_status === "absent" && (
                      <div className="p-3 rounded-2xl bg-red-50/80 border border-red-200/80 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-bold text-red-900">
                            Ajukan Sanggahan Kehadiran
                          </span>
                          <span className="text-[10px] font-mono text-red-700 font-semibold">
                            {latestDispute
                              ? latestDispute.status.toUpperCase()
                              : "BELUM HADIR"}
                          </span>
                        </div>

                        {latestDispute && latestDispute.status === "pending" ? (
                          <p className="text-[11px] text-amber-900 bg-amber-50 p-2 rounded-lg border border-amber-200">
                            Sanggahan sedang ditinjau panitia:{" "}
                            <em>“{latestDispute.reason}”</em>
                          </p>
                        ) : (
                          <>
                            <textarea
                              rows={2}
                              value={disputeReason[reg.id] ?? ""}
                              onChange={(e) =>
                                setDisputeReason({
                                  ...disputeReason,
                                  [reg.id]: e.target.value,
                                })
                              }
                              className="w-full p-2 rounded-xl bg-white border border-red-200 text-[11px] text-slate-800 focus:outline-none"
                              placeholder="Jelaskan kronologi kehadiran fisik Anda (misal tanda tangan di meja registrasi)..."
                            />
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) =>
                                setDisputeFile({
                                  ...disputeFile,
                                  [reg.id]: e.target.files?.[0] || null,
                                })
                              }
                              className="block w-full text-[10px] text-slate-600 file:mr-2 file:py-1 file:px-2 file:rounded-lg file:border-0 file:text-[10px] file:font-bold file:bg-red-100 file:text-red-800"
                            />
                            <button
                              type="button"
                              disabled={submittingId === reg.id}
                              onClick={() => setConfirmDisputeReg(reg)}
                              className="w-full py-2 rounded-xl bg-gradient-to-r from-amber-600 to-red-600 hover:brightness-105 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm"
                            >
                              <Send className="w-3.5 h-3.5" />
                              <span>Kirim Sanggahan Kehadiran →</span>
                            </button>
                          </>
                        )}
                      </div>
                    )}
                </div>

                {/* TOMBOL KLAIM E-SERTIFIKAT */}
                <div>
                  {eligible ? (
                    <button
                      type="button"
                      disabled={submittingId === reg.id}
                      onClick={() => handleClaimCertificate(reg)}
                      className="w-full py-3 px-4 rounded-xl specular-emerald-btn text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Award className="w-4 h-4" />
                      <span>
                        {submittingId === reg.id
                          ? "Memverifikasi kelayakan..."
                          : "Klaim E-Sertifikat (Google Drive) ↗"}
                      </span>
                    </button>
                  ) : (
                    <div className="w-full py-2.5 px-3 rounded-xl bg-white/60 border border-white text-slate-500 text-[11px] font-semibold text-center">
                      Klaim sertifikat aktif setelah acara selesai & kehadiran
                      terverifikasi
                    </div>
                  )}
                </div>
              </div>
              </LiquidGlass>
            </motion.div>
          );
        })}
      </div>

      {/* CONFIRM DIALOG: AJUKAN SANGGAHAN KEHADIRAN */}
      <ConfirmDialog
        open={Boolean(confirmDisputeReg)}
        variant="warning"
        title="Kirim Sanggahan Kehadiran?"
        description="Pastikan kronologi kehadiran dan foto bukti Anda sudah jelas. Anda tidak dapat mengirim sanggahan baru selama pengajuan ini masih diperiksa oleh panitia."
        details={
          confirmDisputeReg
            ? [
                { label: "Kode Tiket", value: confirmDisputeReg.ticket_code },
                { label: "Acara", value: confirmDisputeReg.event_title },
              ]
            : undefined
        }
        confirmLabel="Ya, Kirim Sanggahan"
        loading={submittingId === confirmDisputeReg?.id}
        onConfirm={() =>
          confirmDisputeReg && executeSubmitDispute(confirmDisputeReg)
        }
        onCancel={() => setConfirmDisputeReg(null)}
      />

      {/* IMAGE LIGHTBOX FOR QRIS ZOOM */}
      <ImageLightbox
        src={lightboxImg?.src || null}
        title={lightboxImg?.title}
        onClose={() => setLightboxImg(null)}
      />

      {/* MODAL HASIL KLAIM SERTIFIKAT */}
      <AnimatePresence>
        {claimedCertModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.94, opacity: 0, y: 10 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.94, opacity: 0, y: 10 }}
              className="w-full max-w-lg rounded-[26px] liquid-glass-island p-6 sm:p-7 shadow-2xl space-y-4"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-2xl bg-unperba-emerald text-white flex items-center justify-center shadow-md">
                    <FileCheck2 className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="font-mono text-[10px] font-bold uppercase text-unperba-emerald">
                      E-Sertifikat Terverifikasi
                    </span>
                    <h3 className="text-lg font-extrabold text-slate-900">
                      Sertifikat Anda Siap Diunduh
                    </h3>
                  </div>
                </div>
                <button
                  onClick={() => setClaimedCertModal(null)}
                  className="p-1.5 rounded-full hover:bg-slate-200/60 text-slate-500"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-4 rounded-2xl bg-unperba-mint/60 border border-unperba-border space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-600">Nama Tercetak:</span>
                  <strong className="text-slate-900">
                    {claimedCertModal.reg.certificate_name}
                  </strong>
                </div>
                {claimedCertModal.reg.nim && (
                  <div className="flex justify-between">
                    <span className="text-slate-600">NIM & Prodi:</span>
                    <strong className="font-tabular text-unperba-deep">
                      {claimedCertModal.reg.nim} •{" "}
                      {claimedCertModal.reg.study_program_name}
                    </strong>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-slate-600">Kode Tiket:</span>
                  <strong className="font-tabular text-slate-900">
                    {claimedCertModal.reg.ticket_code}
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Distribusi:</span>
                  <strong className="uppercase text-unperba-emerald">
                    {claimedCertModal.reg.cert_type === "batch"
                      ? "Folder Google Drive Bersama"
                      : "Tautan Google Drive Individu"}
                  </strong>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-white border border-slate-200 font-mono text-xs text-slate-700 break-all">
                {claimedCertModal.driveLink}
              </div>

              <div className="flex items-center gap-3 pt-1">
                <a
                  href={claimedCertModal.driveLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 py-3 px-4 rounded-xl specular-emerald-btn text-white text-xs font-bold flex items-center justify-center gap-2"
                >
                  <span>Buka Google Drive Sertifikat</span>
                  <ExternalLink className="w-4 h-4" />
                </a>
                <button
                  onClick={() => setClaimedCertModal(null)}
                  className="py-3 px-4 rounded-xl bg-white/80 hover:bg-white text-slate-700 text-xs font-bold border border-slate-200"
                >
                  Tutup
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* MODAL EVALUASI & KENDALA SERTIFIKAT */}
      <AnimatePresence>
        {feedbackReg && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.form
              onSubmit={handleSubmitFeedback}
              initial={{ scale: 0.94, opacity: 0, y: 10 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.94, opacity: 0, y: 10 }}
              className="w-full max-w-md rounded-[26px] liquid-glass-island p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-start justify-between">
                <div>
                  <span className="font-mono text-[10px] font-bold uppercase text-unperba-emerald">
                    Evaluasi & Masukan Peserta
                  </span>
                  <h3 className="text-lg font-extrabold text-slate-900">
                    Kirim Feedback atau Kendala
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setFeedbackReg(null)}
                  className="p-1.5 rounded-full hover:bg-slate-200/60 text-slate-500"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-3.5 rounded-2xl glass-well space-y-3">
                <div>
                  <label className="glass-label">Kategori Pesan</label>
                  <select
                    value={fbCategory}
                    onChange={(e) =>
                      setFbCategory(
                        e.target.value as
                          | "sertifikat"
                          | "acara"
                          | "pembayaran"
                          | "lainnya"
                      )
                    }
                    className="w-full h-10 px-3 text-xs font-semibold rounded-xl glass-input"
                  >
                    <option value="sertifikat">
                      Kendala / Revisi Ejaan Nama Sertifikat
                    </option>
                    <option value="acara">Evaluasi Pelaksanaan Acara</option>
                    <option value="pembayaran">Kendala Verifikasi Bayar</option>
                    <option value="lainnya">Saran Lainnya</option>
                  </select>
                </div>

                <div>
                  <label className="glass-label">Rating Kepuasan Acara</label>
                  <div className="flex items-center gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setFbRating(star)}
                        className={`p-2 rounded-xl border transition-all ${
                          fbRating >= star
                            ? "bg-amber-50 border-amber-400 text-amber-500 shadow-2xs"
                            : "bg-white border-slate-300 text-slate-300"
                        }`}
                      >
                        <Star
                          className="w-4 h-4"
                          weight={fbRating >= star ? "fill" : "duotone"}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="glass-label">
                    Pesan Evaluasi / Detail Kendala
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={fbMessage}
                    onChange={(e) => setFbMessage(e.target.value)}
                    className="w-full p-3 rounded-xl text-xs glass-input"
                    placeholder="Tuliskan saran acara atau perbaikan ejaan nama/NIM pada sertifikat..."
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="submit"
                  disabled={submittingId === feedbackReg.id}
                  className="flex-1 py-2.5 px-4 rounded-xl specular-emerald-btn text-white text-xs font-bold"
                >
                  Kirim ke Panitia
                </button>
                <button
                  type="button"
                  onClick={() => setFeedbackReg(null)}
                  className="py-2.5 px-4 rounded-xl bg-white/80 text-slate-700 text-xs font-bold border border-slate-200"
                >
                  Batal
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
