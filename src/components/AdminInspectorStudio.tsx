"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ShieldCheck,
  Wallet,
  UserCheck,
  Certificate as Award,
  CalendarPlus,
  ChartBar as BarChart3,
  CheckCircle as CheckCircle2,
  XCircle,
  DownloadSimple as Download,
  ArrowsClockwise as RefreshCw,
  FileXls as FileSpreadsheet,
  Clock,
  ArrowSquareOut as ExternalLink,
  Plus,
  MagnifyingGlassPlus as ZoomIn,
  Info,
  PencilSimple as Pencil,
  Trash as Trash2,
  X,
  CalendarBlank as Calendar,
  MapPin,
  Ticket,
  CreditCard,
  Buildings as Building2,
  FloppyDisk as Save,
} from "@phosphor-icons/react";
import ConfirmDialog from "./ConfirmDialog";
import ImageLightbox from "./ImageLightbox";
import LiquidGlass from "./LiquidGlass";

interface AdminInspectorStudioProps {
  currentUserId: number;
  currentUserRole: string;
  currentUserName: string;
  events: Array<Record<string, unknown>>;
  studyPrograms: Array<{
    id: number;
    code: string;
    name: string;
    faculty: string;
  }>;
  onRefreshAll: () => void;
  onNotify: (msg: string, type?: "success" | "error") => void;
}

type AdminTab =
  | "disputes"
  | "payments"
  | "attendance"
  | "certificates"
  | "events"
  | "reports_ukm";

interface PendingConfirmState {
  title: string;
  description: string;
  details?: Array<{ label: string; value: string }>;
  variant: "confirm" | "warning" | "danger";
  confirmLabel: string;
  onExecute: () => Promise<void>;
}

interface TicketFormItem {
  id?: number;
  name: string;
  price: number;
  quota: number;
}

function toDatetimeLocalString(val?: unknown, fallbackDaysFromNow = 7): string {
  if (val && typeof val === "string") {
    const d = new Date(val);
    if (!isNaN(d.getTime())) {
      const tzOffset = d.getTimezoneOffset() * 60000;
      return new Date(d.getTime() - tzOffset).toISOString().slice(0, 16);
    }
  }
  const d = new Date(Date.now() + fallbackDaysFromNow * 86400000);
  const tzOffset = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - tzOffset).toISOString().slice(0, 16);
}

export default function AdminInspectorStudio({
  currentUserId,
  currentUserRole,
  currentUserName,
  events,
  studyPrograms,
  onRefreshAll,
  onNotify,
}: AdminInspectorStudioProps) {
  const isSuperAdmin = currentUserRole === "super_admin";

  // Automatically scope events list to own events if organizer
  const scopedEvents = isSuperAdmin
    ? events
    : events.filter((ev) => Number(ev.created_by) === currentUserId);

  const [activeTab, setActiveTab] = useState<AdminTab>("disputes");
  const [adminData, setAdminData] = useState<{
    views: {
      v_laporan_pendapatan: Array<Record<string, unknown>>;
      v_peserta_belum_bayar: Array<Record<string, unknown>>;
      v_peserta_eligible_sertifikat: Array<Record<string, unknown>>;
      v_feedback_sertifikat: Array<Record<string, unknown>>;
    };
    allFeedbacks: Array<Record<string, unknown>>;
    paymentsQueue: Array<Record<string, unknown>>;
    disputesQueue: Array<Record<string, unknown>>;
    attendanceRoster: Array<Record<string, unknown>>;
    organizers: Array<Record<string, unknown>>;
  } | null>(null);

  const [loading, setLoading] = useState(false);

  const [selectedDisputeId, setSelectedDisputeId] = useState<number | null>(
    null
  );
  const [selectedPaymentId, setSelectedPaymentId] = useState<number | null>(
    null
  );
  const [selectedRosterId, setSelectedRosterId] = useState<number | null>(null);

  // Confirm Dialog & Image Lightbox
  const [pendingConfirm, setPendingConfirm] =
    useState<PendingConfirmState | null>(null);
  const [lightboxImg, setLightboxImg] = useState<{
    src: string;
    title: string;
  } | null>(null);

  const [disputeNote, setDisputeNote] = useState(
    "Bukti kehadiran valid berdasarkan verifikasi daftar hadir fisik."
  );
  const [rejectReason, setRejectReason] = useState("");

  // Certificate Publisher Console
  const [certEventId, setCertEventId] = useState<number>(
    Number(scopedEvents[0]?.id || 2)
  );
  const [certMode, setCertMode] = useState<"batch" | "individual">("batch");
  const [batchLink, setBatchLink] = useState("");
  const [indCsvRows, setIndCsvRows] = useState("");

  // Offline Attendance CSV
  const [offlineCsvEventId, setOfflineCsvEventId] = useState<number>(
    Number(scopedEvents[0]?.id || 2)
  );
  const [offlineCsvText, setOfflineCsvText] = useState("");

  // ============================================================================
  // FULL CRUD EVENT FORM STATE (Create & Update)
  // ============================================================================
  const [editingEventId, setEditingEventId] = useState<number | null>(null);
  const [evTitle, setEvTitle] = useState("");
  const [evDesc, setEvDesc] = useState("");
  const [evBenefits, setEvBenefits] = useState(
    "E-Sertifikat Resmi Ber-NIM\nModul Materi PDF\nKonsumsi & Seminar Kit"
  );
  const [evType, setEvType] = useState<"offline" | "online">("offline");
  const [evTarget, setEvTarget] = useState<"umum" | "khusus_unperba">(
    "khusus_unperba"
  );
  const [evLocation, setEvLocation] = useState(
    "Aula Utama Kampus UNPERBA, Jl. S. Parman No. 53 Purbalingga"
  );
  const [evStartDate, setEvStartDate] = useState<string>(() =>
    toDatetimeLocalString(undefined, 7)
  );
  const [evEndDate, setEvEndDate] = useState<string>(() =>
    toDatetimeLocalString(undefined, 8)
  );
  const [evWaLink, setEvWaLink] = useState("");
  const [evTickets, setEvTickets] = useState<TicketFormItem[]>([
    { name: "Tiket Mahasiswa UNPERBA", price: 20000, quota: 100 },
  ]);
  const [evPmId, setEvPmId] = useState<number | undefined>(undefined);
  const [evPmType, setEvPmType] = useState<"transfer" | "qris">("transfer");
  const [evPmProvider, setEvPmProvider] = useState("Bank Jateng");
  const [evPmAccNo, setEvPmAccNo] = useState("");
  const [evPmAccName, setEvPmAccName] = useState("");

  // ============================================================================
  // FULL CRUD UKM / ORGANIZER ACCOUNT STATE (Create & Update)
  // ============================================================================
  const [editingOrgId, setEditingOrgId] = useState<number | null>(null);
  const [orgName, setOrgName] = useState("");
  const [orgUnit, setOrgUnit] = useState("");
  const [orgEmail, setOrgEmail] = useState("");
  const [orgWa, setOrgWa] = useState("");
  const [orgProdiId, setOrgProdiId] = useState<number>(5);
  const [orgPassword, setOrgPassword] = useState("");

  const [activeReportTab, setActiveReportTab] = useState<
    | "v_laporan_pendapatan"
    | "v_peserta_belum_bayar"
    | "v_peserta_eligible_sertifikat"
    | "v_feedback_sertifikat"
  >("v_laporan_pendapatan");

  function resetEventForm() {
    setEditingEventId(null);
    setEvTitle("");
    setEvDesc("");
    setEvBenefits(
      "E-Sertifikat Resmi Ber-NIM\nModul Materi PDF\nKonsumsi & Seminar Kit"
    );
    setEvType("offline");
    setEvTarget("khusus_unperba");
    setEvLocation(
      "Aula Utama Kampus UNPERBA, Jl. S. Parman No. 53 Purbalingga"
    );
    setEvStartDate(toDatetimeLocalString(undefined, 7));
    setEvEndDate(toDatetimeLocalString(undefined, 8));
    setEvWaLink("");
    setEvTickets([
      { name: "Tiket Mahasiswa UNPERBA", price: 20000, quota: 100 },
    ]);
    setEvPmId(undefined);
    setEvPmType("transfer");
    setEvPmProvider("Bank Jateng");
    setEvPmAccNo("");
    setEvPmAccName("");
  }

  function startEditEvent(ev: Record<string, unknown>) {
    setEditingEventId(Number(ev.id));
    setEvTitle(String(ev.title || ""));
    setEvDesc(String(ev.description || ""));
    setEvBenefits(String(ev.benefits || ""));
    setEvType((ev.type as "offline" | "online") || "offline");
    setEvTarget((ev.target as "umum" | "khusus_unperba") || "umum");
    setEvLocation(String(ev.location || ""));
    setEvStartDate(toDatetimeLocalString(ev.start_date, 7));
    setEvEndDate(toDatetimeLocalString(ev.end_date, 8));
    setEvWaLink(String(ev.wa_link || ""));

    const tcs = Array.isArray(ev.ticket_categories)
      ? (ev.ticket_categories as Array<Record<string, unknown>>)
      : [];
    if (tcs.length > 0) {
      setEvTickets(
        tcs.map((tc) => ({
          id: Number(tc.id),
          name: String(tc.name || "Tiket Reguler"),
          price: Number(tc.price || 0),
          quota: Number(tc.quota || 50),
        }))
      );
    } else {
      setEvTickets([{ name: "Tiket Reguler", price: 0, quota: 100 }]);
    }

    const pms = Array.isArray(ev.payment_methods)
      ? (ev.payment_methods as Array<Record<string, unknown>>)
      : [];
    if (pms.length > 0) {
      const firstPm = pms[0];
      setEvPmId(Number(firstPm.id));
      setEvPmType((firstPm.method_type as "transfer" | "qris") || "transfer");
      setEvPmProvider(String(firstPm.provider_name || "Bank Jateng"));
      setEvPmAccNo(String(firstPm.account_number || ""));
      setEvPmAccName(String(firstPm.account_name || ""));
    } else {
      setEvPmId(undefined);
      setEvPmType("transfer");
      setEvPmProvider("Bank Jateng");
      setEvPmAccNo("");
      setEvPmAccName("");
    }
  }

  function resetOrgForm() {
    setEditingOrgId(null);
    setOrgName("");
    setOrgUnit("");
    setOrgEmail("");
    setOrgWa("");
    setOrgProdiId(5);
    setOrgPassword("");
  }

  function startEditOrg(org: Record<string, unknown>) {
    setEditingOrgId(Number(org.id));
    setOrgName(String(org.name || ""));
    setOrgUnit(String(org.organization_name || org.name || ""));
    setOrgEmail(String(org.email || ""));
    setOrgWa(String(org.phone_wa || ""));
    setOrgProdiId(Number(org.study_program_id || 5));
    setOrgPassword("");
  }

  async function fetchAdminData() {
    setLoading(true);
    try {
      const res = await fetch("/api/admin");
      const data = await res.json();
      setAdminData(data);

      if (data.disputesQueue?.length > 0 && !selectedDisputeId) {
        setSelectedDisputeId(Number(data.disputesQueue[0].id));
      }
      if (data.paymentsQueue?.length > 0 && !selectedPaymentId) {
        setSelectedPaymentId(Number(data.paymentsQueue[0].id));
      }
      if (data.attendanceRoster?.length > 0 && !selectedRosterId) {
        setSelectedRosterId(Number(data.attendanceRoster[0].registration_id));
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchAdminData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function runAdminAction(payload: Record<string, unknown>) {
    setLoading(true);
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      onNotify(data.message || "Perubahan berhasil disimpan.", "success");
      await fetchAdminData();
      onRefreshAll();
    } catch (err: unknown) {
      onNotify(
        err instanceof Error ? err.message : "Gagal memproses permintaan.",
        "error"
      );
    } finally {
      setLoading(false);
      setPendingConfirm(null);
    }
  }

  const hasPaidTicket = evTickets.some((t) => Number(t.price) > 0);

  async function handleSaveEvent(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const startSql = evStartDate.replace("T", " ") + ":00";
      const endSql = evEndDate.replace("T", " ") + ":00";

      const payload = {
        event_id: editingEventId || undefined,
        title: evTitle,
        description: evDesc,
        benefits: evBenefits,
        type: evType,
        target: evTarget,
        start_date: startSql,
        end_date: endSql,
        registration_deadline: startSql,
        location: evLocation,
        wa_link: evWaLink || "https://chat.whatsapp.com/UNPERBAEvent2026",
        status: editingEventId ? undefined : "published",
        cert_type: "individual",
        ticket_categories: evTickets,
        payment_methods: hasPaidTicket
          ? [
            {
              id: evPmId,
              method_type: evPmType,
              provider_name: evPmProvider,
              account_number: evPmAccNo,
              account_name: evPmAccName,
            },
          ]
          : [],
      };

      const res = await fetch("/api/events", {
        method: editingEventId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      onNotify(
        data.message ||
        (editingEventId
          ? "Perubahan data event berhasil disimpan."
          : "Event baru berhasil diterbitkan ke katalog peserta."),
        "success"
      );
      resetEventForm();
      await fetchAdminData();
      onRefreshAll();
    } catch (err: unknown) {
      onNotify(
        err instanceof Error ? err.message : "Gagal menyimpan event.",
        "error"
      );
    } finally {
      setLoading(false);
    }
  }

  async function executeDeleteEvent(eventId: number) {
    setLoading(true);
    try {
      const res = await fetch(`/api/events?event_id=${eventId}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      onNotify(data.message || "Event berhasil dihapus.", "success");
      if (editingEventId === eventId) {
        resetEventForm();
      }
      await fetchAdminData();
      onRefreshAll();
    } catch (err: unknown) {
      onNotify(
        err instanceof Error ? err.message : "Gagal menghapus event.",
        "error"
      );
    } finally {
      setLoading(false);
      setPendingConfirm(null);
    }
  }

  async function executeUpdateEventStatus(eventId: number, status: string) {
    setLoading(true);
    try {
      const res = await fetch("/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_status",
          event_id: eventId,
          status,
        }),
      });
      if (res.ok) {
        onNotify(
          `Status pelaksanaan acara berhasil diubah menjadi '${status.toUpperCase()}'.`,
          "success"
        );
        await fetchAdminData();
        onRefreshAll();
      }
    } finally {
      setLoading(false);
      setPendingConfirm(null);
    }
  }

  async function handleSaveOrganizer() {
    await runAdminAction({
      action: editingOrgId ? "update_organizer" : "create_organizer",
      organizer_id: editingOrgId || undefined,
      name: orgName,
      organization_name: orgUnit,
      email: orgEmail,
      phone_wa: orgWa,
      study_program_id: orgProdiId,
      password: orgPassword || undefined,
    });
    resetOrgForm();
  }

  const pendingPaymentsCount =
    adminData?.paymentsQueue.filter((p) => p.status === "pending").length || 0;
  const pendingDisputesCount =
    adminData?.disputesQueue.filter((d) => d.status === "pending").length || 0;

  const totalRevenue =
    adminData?.views.v_laporan_pendapatan.reduce(
      (acc, r) => acc + Number(r.total_verified_revenue || 0),
      0
    ) || 0;

  const totalPaid =
    adminData?.views.v_laporan_pendapatan.reduce(
      (acc, r) => acc + Number(r.total_paid_participants || 0),
      0
    ) || 0;

  const selectedDispute =
    adminData?.disputesQueue.find((d) => Number(d.id) === selectedDisputeId) ||
    adminData?.disputesQueue[0];

  const selectedPayment =
    adminData?.paymentsQueue.find((p) => Number(p.id) === selectedPaymentId) ||
    adminData?.paymentsQueue[0];

  const navItems: Array<{
    id: AdminTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }> = [
      {
        id: "disputes",
        label: "Sanggahan Kehadiran",
        icon: ShieldCheck,
        badge: pendingDisputesCount,
      },
      {
        id: "payments",
        label: "Verifikasi Pembayaran",
        icon: Wallet,
        badge: pendingPaymentsCount,
      },
      {
        id: "attendance",
        label: "Presensi & Daftar Hadir",
        icon: UserCheck,
      },
      {
        id: "certificates",
        label: "Distribusi Sertifikat",
        icon: Award,
      },
      {
        id: "events",
        label: "Kelola Event & Tiket",
        icon: CalendarPlus,
      },
      {
        id: "reports_ukm",
        label: isSuperAdmin ? "Laporan & Akun UKM" : "Laporan & Evaluasi",
        icon: BarChart3,
      },
    ];

  const reportTabs = [
    { id: "v_laporan_pendapatan" as const, label: "Rekap Pendapatan" },
    { id: "v_peserta_belum_bayar" as const, label: "Belum Lunas" },
    {
      id: "v_peserta_eligible_sertifikat" as const,
      label: "Peserta Eligible Sertifikat",
    },
    { id: "v_feedback_sertifikat" as const, label: "Keluhan Sertifikat" },
  ];

  return (
    <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-8 pt-2 pb-24">
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* SIGNATURE 1: DETACHED FLOATING VERTICAL CAPSULE RAIL (True Optical Liquid Glass) */}
        <LiquidGlass
          as="aside"
          material="clear"
          refract
          interactive
          bezelWidth={16}
          strength={16}
          radius={999}
          className="w-full lg:w-[70px] lg:min-h-[540px] rounded-full p-2 lg:py-5 shrink-0 lg:sticky lg:top-24 z-30"
          contentClassName="flex lg:flex-col items-center justify-between lg:min-h-[500px] w-full"
        >
          <div className="hidden lg:flex flex-col items-center">
            <div className="w-11 h-11 rounded-full bg-unperba-pine p-1.5 shadow-md border border-unperba-highlight/40 flex items-center justify-center">
              <img
                src="/images/logo-unperba.png"
                alt="UNPERBA"
                className="w-full h-full object-contain"
              />
            </div>
          </div>

          <nav className="flex lg:flex-col items-center justify-around lg:justify-center gap-2 w-full">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  title={item.label}
                  className={`group relative w-11 h-11 rounded-full flex items-center justify-center transition-all ${active
                      ? "bg-unperba-emerald text-white shadow-capsule-active scale-105"
                      : "text-slate-600 hover:bg-unperba-mint/70 hover:text-unperba-deep"
                    }`}
                >
                  <Icon className="w-5 h-5" />
                  {item.badge !== undefined && item.badge > 0 && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-red-600 text-white font-tabular text-[10px] font-bold flex items-center justify-center shadow-sm">
                      {item.badge}
                    </span>
                  )}
                  <span className="hidden lg:group-hover:flex absolute left-14 px-3 py-1 rounded-xl bg-slate-900 text-white text-[11px] font-semibold whitespace-nowrap shadow-lg z-50">
                    {item.label}
                  </span>
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={fetchAdminData}
            title="Segarkan Data"
            className="hidden lg:flex w-10 h-10 rounded-full bg-white/90 hover:bg-unperba-mint text-unperba-deep items-center justify-center border border-slate-300/80 transition-transform active:rotate-180"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </button>
        </LiquidGlass>

        {/* MAIN WORKBENCH */}
        <div className="flex-1 flex flex-col gap-5 min-w-0 w-full">
          {/* SIGNATURE 2: CONTINUOUS TOP TELEMETRY RIBBON (Prism Liquid Glass) */}
          <LiquidGlass
            as="section"
            material="prism"
            interactive
            radius={999}
            className="w-full rounded-3xl lg:rounded-full px-5 py-3"
            contentClassName="flex flex-wrap items-center justify-between gap-4"
          >
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-unperba-mint/90 border border-unperba-border">
                <span className="w-2 h-2 rounded-full bg-unperba-emerald" />
                <span className="text-xs font-bold text-unperba-deep">
                  {isSuperAdmin ? "Admin Pusat UNPERBA" : currentUserName}
                </span>
              </div>

              <div className="hidden sm:block w-px h-6 bg-slate-300/70" />

              <span className="text-xs font-bold text-slate-800">
                {scopedEvents.length} Event Dikelola
              </span>

              <div className="hidden sm:block w-px h-6 bg-slate-300/70" />

              <span className="text-xs font-bold text-slate-800">
                {totalPaid} Peserta Lunas
              </span>

              <div className="hidden sm:block w-px h-6 bg-slate-300/70" />

              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 font-tabular text-xs font-bold border border-amber-300/60">
                  {pendingPaymentsCount} Bukti Bayar
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-red-100 text-red-700 font-tabular text-xs font-bold border border-red-300/60">
                  {pendingDisputesCount} Sanggahan
                </span>
              </div>

              <div className="hidden xl:block w-px h-6 bg-slate-300/70" />

              <div className="px-3 py-1 rounded-full bg-white/90 border border-slate-300/80 font-tabular text-xs font-extrabold text-unperba-deep shadow-2xs">
                Total Pendapatan: Rp {totalRevenue.toLocaleString("id-ID")}
              </div>
            </div>

            <button
              type="button"
              onClick={() => runAdminAction({ action: "run_auto_expire" })}
              className="px-3.5 py-1.5 rounded-full bg-white/95 hover:bg-amber-50 border border-slate-300/80 hover:border-amber-300 text-slate-700 hover:text-amber-900 text-[11px] font-bold flex items-center gap-1.5 transition-colors shadow-2xs"
            >
              <Clock className="w-3.5 h-3.5 text-amber-600" />
              <span>Segarkan Tiket Kedaluwarsa (&gt;24 Jam)</span>
            </button>
          </LiquidGlass>

          {/* SIGNATURE 3: SPLIT-STAGE MASTER–INSPECTOR STUDIO (7 : 5) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* LEFT STAGE (7 COLS): VERIFICATION STREAM */}
            <div className="lg:col-span-7 rounded-[26px] liquid-glass-card p-6 space-y-5">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-unperba-emerald">
                  Pusat Verifikasi & Operasional Acara
                </span>
                <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">
                  {activeTab === "disputes" &&
                    "Antrean Sanggahan Kehadiran Peserta"}
                  {activeTab === "payments" &&
                    "Verifikasi Bukti Pembayaran Manual"}
                  {activeTab === "attendance" &&
                    "Kelola Presensi Fisik & Bukti Hadir Daring"}
                  {activeTab === "certificates" &&
                    "Daftar Peserta Berhak E-Sertifikat"}
                  {activeTab === "events" &&
                    "Daftar Event, Tiket & Metode Pembayaran"}
                  {activeTab === "reports_ukm" &&
                    (isSuperAdmin
                      ? "Laporan Keuangan, Evaluasi & Akun UKM"
                      : "Laporan Keuangan & Evaluasi Acara")}
                </h2>
              </div>

              {/* Segmented Tab Pills with Fluid Morphing */}
              <div className="p-1.5 rounded-2xl glass-well flex flex-wrap items-center gap-1">
                {navItems.map((tab) => {
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`relative px-3 py-1.5 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 ${active
                          ? "text-unperba-deep"
                          : "text-slate-600 hover:text-slate-900"
                        }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="adminTabPill"
                          transition={{
                            type: "spring",
                            stiffness: 420,
                            damping: 32,
                          }}
                          className="absolute inset-0 rounded-xl bg-white shadow-xs border border-slate-300/70"
                        />
                      )}
                      <span className="relative z-10">{tab.label}</span>
                      {tab.badge !== undefined && tab.badge > 0 && (
                        <span className="relative z-10 px-1.5 py-0.2 rounded-full bg-red-100 text-red-700 font-tabular text-[10px] border border-red-200">
                          {tab.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

                {/* TAB 1: DISPUTES STREAM */}
                {activeTab === "disputes" && (
                  <motion.div
                    key="tab-disputes"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.18 }}
                    className="space-y-3"
                  >
                    {adminData?.disputesQueue.length === 0 && (
                      <div className="p-8 rounded-2xl glass-well text-center text-xs text-slate-500">
                        Belum ada pengajuan sanggahan kehadiran pada event Anda.
                      </div>
                    )}
                    {adminData?.disputesQueue.map((d) => {
                      const selected =
                        Number(d.id) === Number(selectedDispute?.id);
                      return (
                        <article
                          key={String(d.id)}
                          onClick={() => setSelectedDisputeId(Number(d.id))}
                          className={`p-4 rounded-2xl border cursor-pointer transition-all ${selected
                              ? "bg-white border-unperba-emerald ring-3 ring-unperba-emerald/15 shadow-sm"
                              : "bg-white/85 hover:bg-white border-slate-300/80"
                            }`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-1.5">
                            <div className="flex items-center gap-2">
                              <span className="px-2 py-0.5 rounded-md bg-unperba-mint/80 border border-unperba-border font-tabular text-xs font-bold text-unperba-deep">
                                {String(d.ticket_code)}
                              </span>
                              <span className="text-xs font-bold text-slate-800 truncate">
                                {String(d.event_title)}
                              </span>
                            </div>
                            <span
                              className={`px-2.5 py-0.5 rounded-full font-mono text-[10px] font-bold uppercase ${d.status === "pending"
                                  ? "bg-amber-100 text-amber-800 border border-amber-300/60"
                                  : d.status === "approved"
                                    ? "bg-unperba-mint text-unperba-deep border border-unperba-border"
                                    : "bg-red-100 text-red-700 border border-red-300/60"
                                }`}
                            >
                              {d.status === "approved"
                                ? "Disetujui (Hadir ✓)"
                                : d.status === "pending"
                                  ? "Menunggu Review"
                                  : "Ditolak"}
                            </span>
                          </div>

                          <div className="flex items-baseline justify-between">
                            <div className="text-sm font-extrabold text-slate-900">
                              {String(d.participant_name)}{" "}
                              {Boolean(d.nim) && (
                                <span className="font-tabular text-xs font-semibold text-unperba-emerald ml-1">
                                  • NIM {String(d.nim)} (
                                  {String(d.study_program_name)})
                                </span>
                              )}
                            </div>
                            {selected && (
                              <span className="text-[10px] font-bold text-unperba-emerald">
                                Sedang Diperiksa →
                              </span>
                            )}
                          </div>

                          <p className="text-xs text-slate-600 italic mt-2 bg-slate-100/80 p-2.5 rounded-xl border border-slate-200">
                            “{String(d.reason)}”
                          </p>
                        </article>
                      );
                    })}
                  </motion.div>
                )}

                {/* TAB 2: PAYMENTS STREAM */}
                {activeTab === "payments" && (
                  <motion.div
                    key="tab-payments"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.2 }}
                    className="space-y-3"
                  >
                    {adminData?.paymentsQueue.length === 0 && (
                      <div className="p-8 rounded-2xl glass-well text-center text-xs text-slate-500">
                        Belum ada bukti pembayaran yang masuk.
                      </div>
                    )}
                    {adminData?.paymentsQueue.map((p) => {
                      const selected =
                        Number(p.id) === Number(selectedPayment?.id);
                      return (
                        <article
                          key={String(p.id)}
                          onClick={() => setSelectedPaymentId(Number(p.id))}
                          className={`p-4 rounded-2xl border cursor-pointer transition-all ${selected
                              ? "bg-white border-unperba-emerald ring-3 ring-unperba-emerald/15 shadow-sm"
                              : "bg-white/85 hover:bg-white border-slate-300/80"
                            }`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-1.5">
                            <div className="flex items-center gap-2">
                              <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 font-tabular text-xs font-bold text-slate-900">
                                {String(p.ticket_code)}
                              </span>
                              <span className="text-xs font-bold text-slate-700">
                                {String(p.provider_name)} (
                                {String(p.method_type).toUpperCase()})
                              </span>
                            </div>
                            <span
                              className={`px-2.5 py-0.5 rounded-full font-mono text-[10px] font-bold uppercase ${p.status === "pending"
                                  ? "bg-amber-100 text-amber-800 border border-amber-300/60"
                                  : p.status === "verified"
                                    ? "bg-unperba-mint text-unperba-deep border border-unperba-border"
                                    : "bg-red-100 text-red-700 border border-red-300/60"
                                }`}
                            >
                              {p.status === "pending"
                                ? "Menunggu Cek"
                                : p.status === "verified"
                                  ? "Terverifikasi"
                                  : "Ditolak"}
                            </span>
                          </div>

                          <div className="flex items-center justify-between">
                            <div>
                              <div className="text-sm font-extrabold text-slate-900">
                                {String(p.participant_name)}{" "}
                                {Boolean(p.nim) && (
                                  <span className="font-tabular text-xs text-unperba-emerald">
                                    • NIM {String(p.nim)}
                                  </span>
                                )}
                              </div>
                              <div className="text-xs text-slate-500">
                                {String(p.event_title)}
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="font-tabular text-sm font-extrabold text-unperba-deep">
                                Rp {Number(p.amount).toLocaleString("id-ID")}
                              </div>
                              <div className="text-[10px] text-slate-500">
                                Klik untuk periksa →
                              </div>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </motion.div>
                )}

                {/* TAB 3: ATTENDANCE ROSTER */}
                {activeTab === "attendance" && (
                  <motion.div
                    key="tab-attendance"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.2 }}
                    className="space-y-3"
                  >
                    {adminData?.attendanceRoster.map((r) => {
                      const selected =
                        Number(r.registration_id) === Number(selectedRosterId);
                      return (
                        <article
                          key={String(r.registration_id)}
                          onClick={() =>
                            setSelectedRosterId(Number(r.registration_id))
                          }
                          className={`p-3.5 rounded-2xl border cursor-pointer transition-all flex items-center justify-between gap-3 ${selected
                              ? "bg-white border-unperba-emerald ring-2 ring-unperba-emerald/15 shadow-xs"
                              : "bg-white/85 hover:bg-white border-slate-300/80"
                            }`}
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-tabular text-xs font-bold px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-slate-900">
                                {String(r.ticket_code)}
                              </span>
                              <span className="text-xs font-extrabold text-slate-900 truncate">
                                {String(r.certificate_name)}
                              </span>
                              {Boolean(r.nim) && (
                                <span className="font-tabular text-xs text-unperba-emerald font-semibold">
                                  ({String(r.nim)})
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-500 truncate mt-0.5">
                              {String(r.event_title)} •{" "}
                              {r.attendance_method === "dispute_approved"
                                ? "Sanggahan Disetujui"
                                : r.attendance_method === "online_upload"
                                  ? "Bukti Foto Daring"
                                  : r.attendance_method === "offline_admin"
                                    ? "Presensi Fisik"
                                    : "Belum Hadir"}
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {Boolean(r.attendance_proof_image) && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setLightboxImg({
                                    src: String(r.attendance_proof_image),
                                    title: `Bukti Hadir — ${String(
                                      r.certificate_name
                                    )}`,
                                  });
                                }}
                                className="px-2.5 py-1 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-300/80 text-slate-700 text-[11px] font-bold flex items-center gap-1"
                              >
                                <ZoomIn className="w-3 h-3" />
                                <span>Foto</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                const nextPresent =
                                  r.attendance_status !== "present";
                                runAdminAction({
                                  action: "verify_attendance",
                                  registration_id: r.registration_id,
                                  method:
                                    r.attendance_method || "offline_admin",
                                  status: nextPresent ? "verified" : "rejected",
                                  notes: nextPresent
                                    ? "Diverifikasi hadir oleh panitia"
                                    : "Status hadir dibatalkan panitia",
                                });
                              }}
                              className={`px-3 py-1 rounded-xl text-xs font-bold transition-colors ${r.attendance_status === "present"
                                  ? "bg-unperba-mint text-unperba-deep border border-unperba-border hover:bg-red-100 hover:text-red-700"
                                  : "specular-emerald-btn text-white"
                                }`}
                            >
                              {r.attendance_status === "present"
                                ? "✓ Hadir"
                                : "Tandai Hadir"}
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </motion.div>
                )}

                {/* TAB 4: CERTIFICATES ELIGIBLE */}
                {activeTab === "certificates" && (
                  <motion.div
                    key="tab-certificates"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.2 }}
                    className="space-y-3"
                  >
                    <div className="p-3.5 rounded-2xl bg-unperba-mint/70 border border-unperba-border flex items-center justify-between gap-3">
                      <div className="text-xs text-unperba-deep">
                        <strong>Rekap Peserta Berhak Sertifikat:</strong>{" "}
                        Otomatis hanya memuat peserta yang sudah melunasi
                        pembayaran dan terverifikasi hadir lengkap dengan NIM &
                        Program Studi.
                      </div>
                      <a
                        href="/api/admin/export-csv"
                        className="px-3.5 py-2 rounded-xl specular-emerald-btn text-white text-xs font-bold flex items-center gap-1.5 shrink-0"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Unduh CSV</span>
                      </a>
                    </div>

                    {adminData?.views.v_peserta_eligible_sertifikat.map(
                      (row) => (
                        <div
                          key={String(row.registration_id)}
                          className="p-3.5 rounded-2xl bg-white/90 border border-slate-300/80 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-tabular text-xs font-bold px-2 py-0.5 rounded bg-unperba-mint border border-unperba-border text-unperba-deep">
                                {String(row.ticket_code)}
                              </span>
                              <span className="text-sm font-extrabold text-slate-900">
                                {String(row.certificate_name)}
                              </span>
                              {Boolean(row.nim) && (
                                <span className="font-tabular text-xs font-bold text-unperba-emerald">
                                  • NIM {String(row.nim)} (
                                  {String(row.study_program_name)})
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-500 mt-0.5 truncate">
                              {String(row.event_title)}
                            </div>
                            <div className="font-mono text-[10px] text-unperba-emerald truncate mt-0.5">
                              Tautan G-Drive:{" "}
                              {String(
                                row.certificate_drive_link || "Belum Diinput"
                              )}
                            </div>
                          </div>
                          {Boolean(row.certificate_drive_link) && (
                            <a
                              href={String(row.certificate_drive_link)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-2 rounded-xl bg-slate-100 hover:bg-unperba-mint border border-slate-300/80 text-unperba-deep shrink-0"
                            >
                              <ExternalLink className="w-4 h-4" />
                            </a>
                          )}
                        </div>
                      )
                    )}
                  </motion.div>
                )}

                {/* TAB 5: MANAGE EVENTS (FULL CRUD: READ, EDIT, DELETE & LIFECYCLE) */}
                {activeTab === "events" && (
                  <motion.div
                    key="tab-events"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.2 }}
                    className="space-y-3.5"
                  >
                    {scopedEvents.map((ev) => {
                      const isBeingEdited = editingEventId === Number(ev.id);
                      const tcs = Array.isArray(ev.ticket_categories)
                        ? (ev.ticket_categories as Array<
                          Record<string, unknown>
                        >)
                        : [];
                      const pms = Array.isArray(ev.payment_methods)
                        ? (ev.payment_methods as Array<Record<string, unknown>>)
                        : [];

                      return (
                        <div
                          key={String(ev.id)}
                          className={`p-4 rounded-2xl border transition-all space-y-3 ${isBeingEdited
                              ? "bg-white border-unperba-emerald ring-4 ring-unperba-emerald/15 shadow-md"
                              : "bg-white/90 border-slate-300/85 hover:border-slate-400"
                            }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-unperba-mint text-unperba-deep border border-unperba-border">
                                  {String(ev.organizer_name)}
                                </span>
                                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                                  {ev.target === "khusus_unperba"
                                    ? "Khusus Mahasiswa UNPERBA"
                                    : "Terbuka Umum"}
                                </span>
                                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200 uppercase">
                                  {String(ev.type)}
                                </span>
                              </div>
                              <h4 className="text-sm font-extrabold text-slate-900 mt-1.5">
                                {String(ev.title)}
                              </h4>
                              <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 mt-1">
                                <span className="flex items-center gap-1">
                                  <MapPin className="w-3 h-3 text-unperba-emerald" />
                                  {String(ev.location)}
                                </span>
                              </div>
                            </div>

                            {/* CRUD Action Buttons: Edit & Delete */}
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => startEditEvent(ev)}
                                className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition-all ${isBeingEdited
                                    ? "bg-unperba-emerald text-white border-unperba-emerald"
                                    : "bg-white hover:bg-unperba-mint/70 text-slate-800 border-slate-300"
                                  }`}
                              >
                                <Pencil className="w-3.5 h-3.5" />
                                <span>
                                  {isBeingEdited ? "Sedang Diedit" : "Edit"}
                                </span>
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  setPendingConfirm({
                                    title: "Hapus Event Ini Secara Permanen?",
                                    description:
                                      "Tindakan ini akan menghapus event beserta kategori tiket, metode pembayaran, dan data terkaitnya dari sistem.",
                                    details: [
                                      {
                                        label: "Nama Event",
                                        value: String(ev.title),
                                      },
                                      {
                                        label: "Penyelenggara",
                                        value: String(ev.organizer_name),
                                      },
                                    ],
                                    variant: "danger",
                                    confirmLabel: "Ya, Hapus Event",
                                    onExecute: () =>
                                      executeDeleteEvent(Number(ev.id)),
                                  })
                                }
                                className="p-1.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 transition-colors"
                                title="Hapus Event"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          {/* Ticket Categories & Payment Methods Summary Bar */}
                          <div className="p-2.5 rounded-xl glass-well flex flex-wrap items-center justify-between gap-2 text-[11px]">
                            <div className="flex flex-wrap items-center gap-2">
                              {tcs.map((tc) => (
                                <span
                                  key={String(tc.id)}
                                  className="px-2.5 py-1 rounded-lg bg-white border border-slate-300/80 font-semibold text-slate-800"
                                >
                                  {String(tc.name)}:{" "}
                                  <strong className="font-tabular text-unperba-deep">
                                    {Number(tc.price) === 0
                                      ? "GRATIS"
                                      : `Rp ${Number(tc.price).toLocaleString(
                                        "id-ID"
                                      )}`}
                                  </strong>{" "}
                                  <span className="text-slate-500 font-tabular">
                                    (Sisa {String(tc.remaining_quota)}/
                                    {String(tc.quota)})
                                  </span>
                                </span>
                              ))}
                            </div>
                            {pms.length > 0 && (
                              <span className="text-slate-600 font-medium">
                                Bayar:{" "}
                                <strong>
                                  {pms
                                    .map((pm) => String(pm.provider_name))
                                    .join(", ")}
                                </strong>
                              </span>
                            )}
                          </div>

                          {/* Status Lifecycle Switcher */}
                          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-200/80">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-[11px] font-bold text-slate-600 mr-1">
                                Status Pelaksanaan:
                              </span>
                              {(
                                [
                                  "draft",
                                  "published",
                                  "ongoing",
                                  "completed",
                                ] as const
                              ).map((st) => (
                                <button
                                  key={st}
                                  type="button"
                                  onClick={() => {
                                    if (st === "completed") {
                                      setPendingConfirm({
                                        title: "Tandai Acara Telah Selesai?",
                                        description:
                                          "Mengubah status menjadi 'Completed' akan menutup pendaftaran dan membuka tahap publikasi sertifikat untuk acara ini.",
                                        details: [
                                          {
                                            label: "Acara",
                                            value: String(ev.title),
                                          },
                                        ],
                                        variant: "warning",
                                        confirmLabel: "Ya, Tandai Selesai",
                                        onExecute: () =>
                                          executeUpdateEventStatus(
                                            Number(ev.id),
                                            st
                                          ),
                                      });
                                    } else {
                                      executeUpdateEventStatus(
                                        Number(ev.id),
                                        st
                                      );
                                    }
                                  }}
                                  className={`px-2.5 py-1 rounded-lg font-mono text-[10px] font-bold uppercase transition-colors ${ev.status === st
                                      ? "bg-unperba-emerald text-white shadow-2xs"
                                      : "bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300/70"
                                    }`}
                                >
                                  {st}
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </motion.div>
                )}

                {/* TAB 6: REPORTS & EVALUATIONS (HUMAN-FRIENDLY VIEW TABLES) */}
                {activeTab === "reports_ukm" && (
                  <motion.div
                    key="tab-reports"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.2 }}
                    className="space-y-4"
                  >
                    <div className="flex flex-wrap gap-1.5">
                      {reportTabs.map((rt) => (
                        <button
                          key={rt.id}
                          type="button"
                          onClick={() => setActiveReportTab(rt.id)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${activeReportTab === rt.id
                              ? "bg-unperba-deep text-white shadow-xs"
                              : "bg-white/90 text-slate-700 hover:bg-white border border-slate-300/80"
                            }`}
                        >
                          {rt.label}
                        </button>
                      ))}
                    </div>

                    <div className="overflow-x-auto rounded-2xl border border-slate-300/80 bg-white/95 shadow-xs">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-900 text-white text-[11px]">
                          <tr>
                            {Object.keys(
                              adminData?.views[activeReportTab]?.[0] || {
                                keterangan: "Belum ada data",
                              }
                            ).map((col) => (
                              <th
                                key={col}
                                className="px-3 py-2.5 capitalize whitespace-nowrap"
                              >
                                {col.replace(/_/g, " ")}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200/80">
                          {adminData?.views[activeReportTab]?.map(
                            (row, idx) => (
                              <tr key={idx} className="hover:bg-slate-50">
                                {Object.values(row).map((val, cIdx) => (
                                  <td
                                    key={cIdx}
                                    className="px-3 py-2 text-[11px] text-slate-700 max-w-[220px] truncate"
                                  >
                                    {val === null ? "-" : String(val)}
                                  </td>
                                ))}
                              </tr>
                            )
                          )}
                        </tbody>
                      </table>
                    </div>
                  </motion.div>
                )}
            </div>

            {/* RIGHT STAGE (5 COLS): DOCKED PRISM LIQUID GLASS INSPECTOR */}
            <LiquidGlass
              material="prism"
              refract
              interactive
              bezelWidth={22}
              strength={16}
              radius={26}
              className="lg:col-span-5 rounded-[26px] p-6 lg:sticky lg:top-24"
              contentClassName="space-y-6"
            >
              {/* INSPECTOR: DISPUTE */}
              {activeTab === "disputes" && selectedDispute && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-[10px] font-bold uppercase text-unperba-emerald">
                        Pemeriksaan Sanggahan
                      </span>
                      <h3 className="text-lg font-extrabold text-slate-900">
                        Tiket #{String(selectedDispute.ticket_code)}
                      </h3>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 border border-amber-300/70 font-mono text-[11px] font-bold uppercase">
                      {String(selectedDispute.status)}
                    </span>
                  </div>

                  {/* Clickable Evidence Image with Lightbox Zoom */}
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxImg({
                        src:
                          String(selectedDispute.proof_image) ||
                          "/uploads/disputes/bukti-selfie-dimas.svg",
                        title: `Bukti Sanggahan — ${String(
                          selectedDispute.participant_name
                        )} (${String(selectedDispute.ticket_code)})`,
                      })
                    }
                    className="group relative w-full rounded-2xl overflow-hidden border border-slate-300 bg-slate-950 h-44 block shadow-sm"
                  >
                    <img
                      src={
                        String(selectedDispute.proof_image) ||
                        "/uploads/disputes/bukti-selfie-dimas.svg"
                      }
                      alt="Bukti Sanggahan"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <span className="absolute bottom-2 right-2 px-2.5 py-1 rounded-full bg-slate-950/75 text-white text-[10px] font-bold flex items-center gap-1 backdrop-blur-md">
                      <ZoomIn className="w-3 h-3" />
                      Perbesar Bukti
                    </span>
                  </button>

                  <div className="p-3.5 rounded-2xl glass-well space-y-1.5 text-xs">
                    <div className="font-extrabold text-slate-900 text-sm">
                      {String(selectedDispute.participant_name)}
                    </div>
                    {Boolean(selectedDispute.nim) && (
                      <div className="font-tabular font-bold text-unperba-emerald">
                        NIM: {String(selectedDispute.nim)} •{" "}
                        {String(selectedDispute.study_program_name)}
                      </div>
                    )}
                    <p className="text-slate-700 italic pt-1">
                      “{String(selectedDispute.reason)}”
                    </p>
                  </div>

                  <div className="p-3 rounded-xl bg-unperba-mint/70 border border-unperba-border flex items-start gap-2.5 text-[11px] text-unperba-deep">
                    <Info className="w-4 h-4 shrink-0 mt-0.5 text-unperba-emerald" />
                    <div>
                      Menyetujui sanggahan akan secara otomatis mengubah status
                      kehadiran peserta menjadi <strong>Hadir</strong> dan
                      membuka akses klaim e-sertifikat.
                    </div>
                  </div>

                  <div>
                    <label className="glass-label">
                      Catatan Keputusan Panitia untuk Peserta
                    </label>
                    <input
                      type="text"
                      value={disputeNote}
                      onChange={(e) => setDisputeNote(e.target.value)}
                      className="w-full h-10 px-3 text-xs rounded-xl glass-input"
                      placeholder="Catatan keputusan untuk peserta..."
                    />
                  </div>

                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() =>
                        setPendingConfirm({
                          title: "Setujui Sanggahan Kehadiran?",
                          description:
                            "Status kehadiran peserta akan otomatis diperbarui menjadi Hadir dan peserta berhak mengklaim sertifikat setelah dipublikasikan.",
                          details: [
                            {
                              label: "Peserta",
                              value: String(selectedDispute.participant_name),
                            },
                            {
                              label: "Kode Tiket",
                              value: String(selectedDispute.ticket_code),
                            },
                          ],
                          variant: "confirm",
                          confirmLabel: "Ya, Setujui Hadir",
                          onExecute: () =>
                            runAdminAction({
                              action: "review_dispute",
                              dispute_id: selectedDispute.id,
                              status: "approved",
                              admin_note: disputeNote,
                            }),
                        })
                      }
                      className="flex-1 py-3 px-4 rounded-xl specular-emerald-btn text-white text-xs font-bold flex items-center justify-center gap-1.5"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Setujui Sanggahan</span>
                    </button>
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() =>
                        setPendingConfirm({
                          title: "Tolak Sanggahan Kehadiran?",
                          description:
                            "Status kehadiran peserta akan tetap Tidak Hadir dan catatan penolakan akan terlihat oleh peserta.",
                          variant: "danger",
                          confirmLabel: "Ya, Tolak",
                          onExecute: () =>
                            runAdminAction({
                              action: "review_dispute",
                              dispute_id: selectedDispute.id,
                              status: "rejected",
                              admin_note: disputeNote,
                            }),
                        })
                      }
                      className="py-3 px-4 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-bold flex items-center gap-1"
                    >
                      <XCircle className="w-4 h-4" />
                      <span>Tolak</span>
                    </button>
                  </div>
                </div>
              )}

              {/* INSPECTOR: PAYMENT PROOF */}
              {activeTab === "payments" && selectedPayment && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-[10px] font-bold uppercase text-unperba-emerald">
                        Verifikasi Pembayaran Manual
                      </span>
                      <h3 className="text-lg font-extrabold text-slate-900">
                        Bukti Transfer #{String(selectedPayment.ticket_code)}
                      </h3>
                    </div>
                    <span className="font-tabular text-sm font-extrabold text-unperba-deep">
                      Rp {Number(selectedPayment.amount).toLocaleString("id-ID")}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setLightboxImg({
                        src:
                          String(selectedPayment.proof_image) ||
                          "/uploads/payments/proof-reg-8.svg",
                        title: `Bukti Pembayaran — ${String(
                          selectedPayment.participant_name
                        )} (Rp ${Number(selectedPayment.amount).toLocaleString(
                          "id-ID"
                        )})`,
                      })
                    }
                    className="group relative w-full rounded-2xl overflow-hidden border border-slate-300 bg-slate-950 h-44 block shadow-sm"
                  >
                    <img
                      src={
                        String(selectedPayment.proof_image) ||
                        "/uploads/payments/proof-reg-8.svg"
                      }
                      alt="Bukti Transfer"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <span className="absolute bottom-2 right-2 px-2.5 py-1 rounded-full bg-slate-950/75 text-white text-[10px] font-bold flex items-center gap-1 backdrop-blur-md">
                      <ZoomIn className="w-3 h-3" />
                      Perbesar Bukti Transfer
                    </span>
                  </button>

                  <div className="p-3.5 rounded-2xl glass-well text-xs space-y-1">
                    <div className="font-bold text-slate-900">
                      {String(selectedPayment.participant_name)}{" "}
                      {Boolean(selectedPayment.nim) &&
                        `• NIM ${String(selectedPayment.nim)}`}
                    </div>
                    <div className="text-slate-600">
                      Metode: {String(selectedPayment.provider_name)} (
                      {String(selectedPayment.method_type).toUpperCase()})
                    </div>
                  </div>

                  <div>
                    <label className="glass-label">
                      Alasan Penolakan (Wajib diisi apabila bukti ditolak)
                    </label>
                    <input
                      type="text"
                      value={rejectReason}
                      onChange={(e) => setRejectReason(e.target.value)}
                      className="w-full h-10 px-3 text-xs rounded-xl glass-input"
                      placeholder="Contoh: Nominal tidak sesuai / foto bukti buram..."
                    />
                  </div>

                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() =>
                        setPendingConfirm({
                          title: "Konfirmasi Pembayaran Lunas?",
                          description:
                            "Pastikan dana sudah benar-benar masuk ke rekening atau QRIS panitia. Setelah disetujui, tiket peserta aktif dan tautan Grup WhatsApp langsung terbuka.",
                          details: [
                            {
                              label: "Peserta",
                              value: String(selectedPayment.participant_name),
                            },
                            {
                              label: "Nominal",
                              value: `Rp ${Number(
                                selectedPayment.amount
                              ).toLocaleString("id-ID")}`,
                            },
                            {
                              label: "Metode",
                              value: String(selectedPayment.provider_name),
                            },
                          ],
                          variant: "confirm",
                          confirmLabel: "Ya, Verifikasi Lunas",
                          onExecute: () =>
                            runAdminAction({
                              action: "verify_payment",
                              payment_id: selectedPayment.id,
                              decision: "verified",
                            }),
                        })
                      }
                      className="flex-1 py-3 px-4 rounded-xl specular-emerald-btn text-white text-xs font-bold flex items-center justify-center gap-1.5"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Verifikasi Lunas</span>
                    </button>
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => {
                        if (!rejectReason.trim()) {
                          onNotify(
                            "Mohon isi alasan penolakan bukti pembayaran terlebih dahulu.",
                            "error"
                          );
                          return;
                        }
                        setPendingConfirm({
                          title: "Tolak Bukti Pembayaran?",
                          description:
                            "Peserta akan menerima alasan penolakan dan memperoleh perpanjangan waktu 12 jam untuk mengunggah ulang bukti pembayaran yang benar.",
                          details: [
                            { label: "Alasan", value: rejectReason.trim() },
                          ],
                          variant: "warning",
                          confirmLabel: "Ya, Tolak Bukti",
                          onExecute: () =>
                            runAdminAction({
                              action: "verify_payment",
                              payment_id: selectedPayment.id,
                              decision: "rejected",
                              reason: rejectReason.trim(),
                            }),
                        });
                      }}
                      className="py-3 px-4 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-bold flex items-center gap-1"
                    >
                      <XCircle className="w-4 h-4" />
                      <span>Tolak</span>
                    </button>
                  </div>
                </div>
              )}

              {/* INSPECTOR: IMPORT OFFLINE ATTENDANCE CSV */}
              {activeTab === "attendance" && (
                <div className="space-y-3.5">
                  <div>
                    <span className="text-[10px] font-bold uppercase text-unperba-emerald">
                      Import Daftar Hadir Fisik (CSV)
                    </span>
                    <h3 className="text-base font-extrabold text-slate-900">
                      Unggah Batch Kode Tiket Peserta Hadir
                    </h3>
                  </div>

                  <div className="p-3.5 rounded-2xl glass-well space-y-3">
                    <div>
                      <label className="glass-label">
                        Pilih Acara / Kegiatan
                      </label>
                      <select
                        value={offlineCsvEventId}
                        onChange={(e) =>
                          setOfflineCsvEventId(Number(e.target.value))
                        }
                        className="w-full h-10 px-3 text-xs font-semibold rounded-xl glass-input"
                      >
                        {scopedEvents.map((ev) => (
                          <option key={String(ev.id)} value={Number(ev.id)}>
                            {String(ev.title)}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="glass-label">
                        Daftar Kode Tiket Peserta Hadir (1 Baris per Kode Tiket)
                      </label>
                      <textarea
                        rows={4}
                        value={offlineCsvText}
                        onChange={(e) => setOfflineCsvText(e.target.value)}
                        className="w-full p-3 rounded-xl font-mono text-xs glass-input"
                        placeholder={
                          "UNP-02-0005\nUNP-02-0006\n(Satu kode tiket per baris)"
                        }
                      />
                    </div>

                    <button
                      type="button"
                      disabled={loading}
                      onClick={() =>
                        runAdminAction({
                          action: "import_offline_csv",
                          event_id: offlineCsvEventId,
                          csv_text: offlineCsvText,
                        })
                      }
                      className="w-full py-2.5 px-4 rounded-xl specular-emerald-btn text-white text-xs font-bold"
                    >
                      Import Daftar Hadir (CSV)
                    </button>
                  </div>
                </div>
              )}

              {/* INSPECTOR: CREATE & EDIT EVENT (FULL CRUD WITH CLEAR LABELS & GLASS WELLS) */}
              {activeTab === "events" && (
                <form onSubmit={handleSaveEvent} className="space-y-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-bold uppercase text-unperba-emerald">
                        {editingEventId
                          ? `Mode Edit Event #${editingEventId}`
                          : "Publikasi Kegiatan Baru"}
                      </span>
                      <h3 className="text-base font-extrabold text-slate-900">
                        {editingEventId
                          ? "Perbarui Data Event UNPERBA"
                          : "Buat Event Kampus UNPERBA"}
                      </h3>
                    </div>
                    {editingEventId && (
                      <button
                        type="button"
                        onClick={resetEventForm}
                        className="px-2.5 py-1 rounded-xl bg-slate-200/80 hover:bg-slate-300 text-slate-700 text-[11px] font-bold flex items-center gap-1"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>Batal Edit</span>
                      </button>
                    )}
                  </div>

                  {/* SECTION 1: INFORMASI UTAMA KEGIATAN */}
                  <div className="p-3.5 rounded-2xl glass-well space-y-3">
                    <div className="flex items-center gap-1.5 text-xs font-extrabold text-unperba-deep pb-1 border-b border-emerald-900/10">
                      <Calendar className="w-3.5 h-3.5 text-unperba-emerald" />
                      <span>1. Informasi Utama Kegiatan</span>
                    </div>

                    <div>
                      <label className="glass-label">
                        Judul Event / Seminar / Workshop
                      </label>
                      <input
                        type="text"
                        required
                        value={evTitle}
                        onChange={(e) => setEvTitle(e.target.value)}
                        className="w-full h-9 px-3 text-xs font-semibold rounded-xl glass-input"
                        placeholder="Contoh: Seminar Nasional AI & Cyber Security 2026"
                      />
                    </div>

                    <div>
                      <label className="glass-label">
                        Deskripsi Lengkap Acara
                      </label>
                      <textarea
                        rows={2}
                        required
                        value={evDesc}
                        onChange={(e) => setEvDesc(e.target.value)}
                        className="w-full p-2.5 text-xs rounded-xl glass-input"
                        placeholder="Tuliskan ringkasan materi, narasumber, dan tujuan acara..."
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="glass-label">Mode Pelaksanaan</label>
                        <select
                          value={evType}
                          onChange={(e) =>
                            setEvType(e.target.value as "offline" | "online")
                          }
                          className="w-full h-9 px-2.5 text-xs font-semibold rounded-xl glass-input"
                        >
                          <option value="offline">Offline (Luring)</option>
                          <option value="online">Online (Daring)</option>
                        </select>
                      </div>
                      <div>
                        <label className="glass-label">Sasaran Peserta</label>
                        <select
                          value={evTarget}
                          onChange={(e) =>
                            setEvTarget(
                              e.target.value as "umum" | "khusus_unperba"
                            )
                          }
                          className="w-full h-9 px-2.5 text-xs font-semibold rounded-xl glass-input"
                        >
                          <option value="khusus_unperba">
                            Khusus Mahasiswa UNPERBA
                          </option>
                          <option value="umum">Terbuka Umum</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="glass-label">
                          Waktu Mulai Kegiatan
                        </label>
                        <input
                          type="datetime-local"
                          required
                          value={evStartDate}
                          onChange={(e) => setEvStartDate(e.target.value)}
                          className="w-full h-9 px-2.5 font-tabular text-xs rounded-xl glass-input"
                        />
                      </div>
                      <div>
                        <label className="glass-label">
                          Waktu Selesai Kegiatan
                        </label>
                        <input
                          type="datetime-local"
                          required
                          value={evEndDate}
                          onChange={(e) => setEvEndDate(e.target.value)}
                          className="w-full h-9 px-2.5 font-tabular text-xs rounded-xl glass-input"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="glass-label">
                        Lokasi Ruangan / Tautan Platform Daring
                      </label>
                      <input
                        type="text"
                        required
                        value={evLocation}
                        onChange={(e) => setEvLocation(e.target.value)}
                        className="w-full h-9 px-3 text-xs rounded-xl glass-input"
                        placeholder="Aula Utama Kampus UNPERBA / Zoom Meeting"
                      />
                    </div>

                    <div>
                      <label className="glass-label">
                        Tautan Grup WhatsApp Peserta (Terbuka Setelah Lunas)
                      </label>
                      <input
                        type="url"
                        required
                        value={evWaLink}
                        onChange={(e) => setEvWaLink(e.target.value)}
                        className="w-full h-9 px-3 text-xs rounded-xl glass-input"
                        placeholder="https://chat.whatsapp.com/..."
                      />
                    </div>
                  </div>

                  {/* SECTION 2: KATEGORI TIKET, HARGA & KUOTA */}
                  <div className="p-3.5 rounded-2xl glass-well space-y-2.5">
                    <div className="flex items-center justify-between pb-1 border-b border-emerald-900/10">
                      <div className="flex items-center gap-1.5 text-xs font-extrabold text-unperba-deep">
                        <Ticket className="w-3.5 h-3.5 text-unperba-emerald" />
                        <span>2. Kategori Tiket, Harga & Kuota</span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setEvTickets((prev) => [
                            ...prev,
                            { name: "Tiket Umum", price: 35000, quota: 50 },
                          ])
                        }
                        className="px-2 py-0.5 rounded-lg bg-white hover:bg-unperba-mint text-unperba-deep border border-slate-300 text-[10px] font-bold"
                      >
                        + Tambah Kategori
                      </button>
                    </div>

                    {evTickets.map((tc, idx) => (
                      <div
                        key={idx}
                        className="p-2.5 rounded-xl bg-white/80 border border-slate-300/80 space-y-2"
                      >
                        <div className="grid grid-cols-12 gap-2 items-end">
                          <div className="col-span-5">
                            <label className="glass-label">
                              Nama Kategori Tiket
                            </label>
                            <input
                              type="text"
                              required
                              value={tc.name}
                              onChange={(e) => {
                                const val = e.target.value;
                                setEvTickets((prev) =>
                                  prev.map((item, i) =>
                                    i === idx ? { ...item, name: val } : item
                                  )
                                );
                              }}
                              className="w-full h-9 px-2.5 text-xs font-semibold rounded-xl glass-input"
                              placeholder="Tiket Mahasiswa"
                            />
                          </div>
                          <div className="col-span-4">
                            <label className="glass-label">
                              Harga (Rp) • 0=Gratis
                            </label>
                            <input
                              type="number"
                              min={0}
                              required
                              value={tc.price}
                              onChange={(e) => {
                                const val = Number(e.target.value);
                                setEvTickets((prev) =>
                                  prev.map((item, i) =>
                                    i === idx ? { ...item, price: val } : item
                                  )
                                );
                              }}
                              className="w-full h-9 px-2.5 font-tabular text-xs font-bold rounded-xl glass-input"
                              placeholder="20000"
                            />
                          </div>
                          <div className="col-span-3">
                            <div className="flex items-center justify-between">
                              <label className="glass-label">Kuota</label>
                              {evTickets.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setEvTickets((prev) =>
                                      prev.filter((_, i) => i !== idx)
                                    )
                                  }
                                  className="text-[10px] text-red-600 font-bold mb-1"
                                >
                                  Hapus
                                </button>
                              )}
                            </div>
                            <input
                              type="number"
                              min={1}
                              required
                              value={tc.quota}
                              onChange={(e) => {
                                const val = Number(e.target.value);
                                setEvTickets((prev) =>
                                  prev.map((item, i) =>
                                    i === idx ? { ...item, quota: val } : item
                                  )
                                );
                              }}
                              className="w-full h-9 px-2.5 font-tabular text-xs font-bold rounded-xl glass-input"
                              placeholder="100"
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* SECTION 3: METODE PEMBAYARAN MANUAL */}
                  {hasPaidTicket && (
                    <div className="p-3.5 rounded-2xl glass-well space-y-2.5">
                      <div className="flex items-center gap-1.5 text-xs font-extrabold text-unperba-deep pb-1 border-b border-emerald-900/10">
                        <CreditCard className="w-3.5 h-3.5 text-unperba-emerald" />
                        <span>3. Metode Pembayaran Manual</span>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label className="glass-label">
                            Jenis Pembayaran
                          </label>
                          <select
                            value={evPmType}
                            onChange={(e) =>
                              setEvPmType(
                                e.target.value as "transfer" | "qris"
                              )
                            }
                            className="w-full h-9 px-2.5 text-xs font-semibold rounded-xl glass-input"
                          >
                            <option value="transfer">Transfer Rekening</option>
                            <option value="qris">QRIS Panitia</option>
                          </select>
                        </div>
                        <div>
                          <label className="glass-label">
                            Nama Bank / Penyedia QRIS
                          </label>
                          <input
                            type="text"
                            value={evPmProvider}
                            onChange={(e) => setEvPmProvider(e.target.value)}
                            className="w-full h-9 px-2.5 text-xs font-semibold rounded-xl glass-input"
                            placeholder="Bank Jateng / BRI / QRIS"
                          />
                        </div>
                      </div>

                      {evPmType === "transfer" && (
                        <div className="grid grid-cols-2 gap-2.5">
                          <div>
                            <label className="glass-label">
                              Nomor Rekening Panitia
                            </label>
                            <input
                              type="text"
                              value={evPmAccNo}
                              onChange={(e) => setEvPmAccNo(e.target.value)}
                              className="w-full h-9 px-2.5 font-tabular text-xs font-bold rounded-xl glass-input"
                              placeholder="Contoh: 3021009876"
                            />
                          </div>
                          <div>
                            <label className="glass-label">
                              Atas Nama Pemilik Rekening
                            </label>
                            <input
                              type="text"
                              value={evPmAccName}
                              onChange={(e) => setEvPmAccName(e.target.value)}
                              className="w-full h-9 px-2.5 text-xs font-semibold rounded-xl glass-input"
                              placeholder="Contoh: HMIF UNPERBA"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3 rounded-xl specular-emerald-btn text-white text-xs font-bold flex items-center justify-center gap-1.5"
                  >
                    {editingEventId ? (
                      <>
                        <Save className="w-4 h-4" />
                        <span>Simpan Perubahan Event</span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-4 h-4" />
                        <span>Simpan & Publikasikan Event Baru</span>
                      </>
                    )}
                  </button>
                </form>
              )}

              {/* INSPECTOR: MANAGE UKM ACCOUNTS (FULL CRUD FOR SUPER_ADMIN) */}
              {activeTab === "reports_ukm" && isSuperAdmin && (
                <div className="space-y-3.5">
                  <div>
                    <span className="text-[10px] font-bold uppercase text-unperba-emerald">
                      Otoritas Admin Pusat
                    </span>
                    <h3 className="text-base font-extrabold text-slate-900">
                      Kelola Akun Panitia UKM / HIMA (Full CRUD)
                    </h3>
                  </div>

                  {/* DAFTAR AKUN UKM/HIMA */}
                  <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                    {adminData?.organizers.map((org) => {
                      const isEditingThisOrg = editingOrgId === Number(org.id);
                      return (
                        <div
                          key={String(org.id)}
                          className={`p-3 rounded-xl border transition-all flex items-center justify-between gap-2 text-xs ${isEditingThisOrg
                              ? "bg-white border-unperba-emerald ring-2 ring-unperba-emerald/20"
                              : "bg-white/90 border-slate-300/80"
                            }`}
                        >
                          <div className="min-w-0">
                            <div className="font-bold text-slate-900 truncate flex items-center gap-1.5">
                              <span>
                                {String(org.organization_name || org.name)}
                              </span>
                              {org.role === "super_admin" && (
                                <span className="px-1.5 py-0.2 rounded bg-slate-900 text-white text-[9px] font-mono">
                                  PUSAT
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-600 truncate">
                              PIC: {String(org.name)} • WA:{" "}
                              {String(org.phone_wa || "-")}
                            </div>
                            <div className="font-mono text-[10px] text-slate-500">
                              {String(org.email)} • {String(org.total_events)}{" "}
                              Event
                            </div>
                          </div>

                          {org.role === "organizer" && (
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => startEditOrg(org)}
                                className="p-1.5 rounded-lg bg-slate-100 hover:bg-unperba-mint text-slate-700 hover:text-unperba-deep border border-slate-300/80"
                                title="Edit Akun UKM"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  const willDisable = Boolean(org.is_active);
                                  if (willDisable) {
                                    setPendingConfirm({
                                      title: "Nonaktifkan Akun Penyelenggara?",
                                      description:
                                        "Akun panitia UKM/HIMA yang dinonaktifkan tidak akan bisa login hingga diaktifkan kembali oleh Admin Pusat.",
                                      details: [
                                        {
                                          label: "Organisasi",
                                          value: String(
                                            org.organization_name || org.name
                                          ),
                                        },
                                      ],
                                      variant: "warning",
                                      confirmLabel: "Ya, Nonaktifkan",
                                      onExecute: () =>
                                        runAdminAction({
                                          action: "toggle_organizer",
                                          organizer_id: org.id,
                                          is_active: false,
                                        }),
                                    });
                                  } else {
                                    runAdminAction({
                                      action: "toggle_organizer",
                                      organizer_id: org.id,
                                      is_active: true,
                                    });
                                  }
                                }}
                                className={`px-2 py-1 rounded-lg font-mono text-[10px] font-bold border ${org.is_active
                                    ? "bg-unperba-mint text-unperba-deep border-unperba-border"
                                    : "bg-amber-100 text-amber-800 border-amber-300"
                                  }`}
                              >
                                {org.is_active ? "AKTIF" : "NONAKTIF"}
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  setPendingConfirm({
                                    title: "Hapus Akun Penyelenggara UKM/HIMA?",
                                    description:
                                      "Akun UKM/HIMA ini akan dihapus dari sistem. Apabila UKM ini memiliki event, kepemilikan event tersebut otomatis dialihkan ke Admin Pusat agar riwayat sertifikat peserta tetap terjaga.",
                                    details: [
                                      {
                                        label: "Organisasi",
                                        value: String(
                                          org.organization_name || org.name
                                        ),
                                      },
                                      {
                                        label: "Email",
                                        value: String(org.email),
                                      },
                                    ],
                                    variant: "danger",
                                    confirmLabel: "Ya, Hapus Akun UKM",
                                    onExecute: () =>
                                      runAdminAction({
                                        action: "delete_organizer",
                                        organizer_id: org.id,
                                      }),
                                  })
                                }
                                className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 border border-red-200"
                                title="Hapus Akun UKM"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* FORM CREATE / UPDATE UKM */}
                  <div className="p-3.5 rounded-2xl glass-well space-y-2.5">
                    <div className="flex items-center justify-between pb-1 border-b border-emerald-900/10">
                      <div className="flex items-center gap-1.5 text-xs font-extrabold text-unperba-deep">
                        <Building2 className="w-3.5 h-3.5 text-unperba-emerald" />
                        <span>
                          {editingOrgId
                            ? "Edit Data Akun UKM / HIMA"
                            : "Tambah Akun UKM / HIMA Baru"}
                        </span>
                      </div>
                      {editingOrgId && (
                        <button
                          type="button"
                          onClick={resetOrgForm}
                          className="text-[10px] font-bold text-slate-600 hover:text-slate-900 flex items-center gap-0.5"
                        >
                          <X className="w-3 h-3" />
                          <span>Batal</span>
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="glass-label">
                          Nama Organisasi (UKM / HIMA)
                        </label>
                        <input
                          type="text"
                          value={orgUnit}
                          onChange={(e) => setOrgUnit(e.target.value)}
                          className="w-full h-9 px-2.5 text-xs font-semibold rounded-xl glass-input"
                          placeholder="Contoh: HMIF UNPERBA"
                        />
                      </div>
                      <div>
                        <label className="glass-label">
                          Nama Penanggung Jawab (PIC)
                        </label>
                        <input
                          type="text"
                          value={orgName}
                          onChange={(e) => setOrgName(e.target.value)}
                          className="w-full h-9 px-2.5 text-xs font-semibold rounded-xl glass-input"
                          placeholder="Ketua Panitia / Ketua HIMA"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="glass-label">
                          Email Login Resmi UKM
                        </label>
                        <input
                          type="email"
                          value={orgEmail}
                          onChange={(e) => setOrgEmail(e.target.value)}
                          className="w-full h-9 px-2.5 text-xs font-semibold rounded-xl glass-input"
                          placeholder="ukm@unperba.ac.id"
                        />
                      </div>
                      <div>
                        <label className="glass-label">
                          Nomor WhatsApp Panitia
                        </label>
                        <input
                          type="text"
                          value={orgWa}
                          onChange={(e) => setOrgWa(e.target.value)}
                          className="w-full h-9 px-2.5 font-tabular text-xs font-semibold rounded-xl glass-input"
                          placeholder="08xxxxxxxxxx"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="glass-label">
                          Program Studi Naungan
                        </label>
                        <select
                          value={orgProdiId}
                          onChange={(e) =>
                            setOrgProdiId(Number(e.target.value))
                          }
                          className="w-full h-9 px-2 text-xs font-semibold rounded-xl glass-input"
                        >
                          {studyPrograms.map((sp) => (
                            <option key={sp.id} value={sp.id}>
                              S1 {sp.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="glass-label">
                          {editingOrgId
                            ? "Kata Sandi Baru (Opsional)"
                            : "Kata Sandi Awal"}
                        </label>
                        <input
                          type="password"
                          value={orgPassword}
                          onChange={(e) => setOrgPassword(e.target.value)}
                          className="w-full h-9 px-2.5 text-xs rounded-xl glass-input"
                          placeholder={
                            editingOrgId
                              ? "Kosongkan jika tetap"
                              : "Default: password123"
                          }
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={loading}
                      onClick={handleSaveOrganizer}
                      className="w-full py-2.5 rounded-xl specular-emerald-btn text-white text-xs font-bold flex items-center justify-center gap-1.5"
                    >
                      {editingOrgId ? (
                        <>
                          <Save className="w-3.5 h-3.5" />
                          <span>Simpan Perubahan Akun UKM</span>
                        </>
                      ) : (
                        <>
                          <Plus className="w-3.5 h-3.5" />
                          <span>Tambah Akun Penyelenggara</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}

              {/* PERFORATED TEAR-LINE DIVIDER */}
              <div className="relative my-4 flex items-center justify-center">
                <span className="absolute -left-6 w-4 h-7 ticket-notch rounded-r-full shadow-inner border-r border-slate-300/70" />
                <div className="w-full border-b-2 border-dashed border-slate-300" />
                <span className="absolute -right-6 w-4 h-7 ticket-notch rounded-l-full shadow-inner border-l border-slate-300/70" />
              </div>

              {/* BOTTOM HALF: CERTIFICATE PUBLISHER CONSOLE */}
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-bold uppercase text-unperba-emerald">
                      Distribusi E-Sertifikat
                    </span>
                    <h4 className="text-base font-extrabold text-slate-900">
                      Publikasi Tautan Google Drive
                    </h4>
                  </div>
                  <a
                    href={`/api/admin/export-csv?event_id=${certEventId}`}
                    className="px-3 py-1.5 rounded-xl bg-white hover:bg-unperba-mint text-unperba-deep border border-emerald-400 text-[11px] font-bold flex items-center gap-1 shadow-2xs shrink-0"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5 text-unperba-emerald" />
                    <span>Export CSV Eligible</span>
                  </a>
                </div>

                <div className="p-3.5 rounded-2xl glass-well space-y-3">
                  <div>
                    <label className="glass-label">
                      Pilih Acara yang Akan Dipublikasikan Sertifikatnya
                    </label>
                    <select
                      value={certEventId}
                      onChange={(e) => setCertEventId(Number(e.target.value))}
                      className="w-full h-9 px-3 text-xs font-semibold rounded-xl glass-input"
                    >
                      {scopedEvents.map((ev) => (
                        <option key={String(ev.id)} value={Number(ev.id)}>
                          {String(ev.title)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="glass-label">
                      Mode Distribusi Tautan Sertifikat
                    </label>
                    <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-200/80 border border-slate-300/80">
                      <button
                        type="button"
                        onClick={() => setCertMode("batch")}
                        className={`py-1.5 px-2.5 rounded-lg text-[11px] font-bold transition-all ${certMode === "batch"
                            ? "bg-white text-unperba-deep shadow-xs"
                            : "text-slate-600"
                          }`}
                      >
                        Gabungan (1 Folder G-Drive)
                      </button>
                      <button
                        type="button"
                        onClick={() => setCertMode("individual")}
                        className={`py-1.5 px-2.5 rounded-lg text-[11px] font-bold transition-all ${certMode === "individual"
                            ? "bg-white text-unperba-deep shadow-xs"
                            : "text-slate-600"
                          }`}
                      >
                        Individu (Per Kode Tiket)
                      </button>
                    </div>
                  </div>

                  {certMode === "batch" ? (
                    <div>
                      <label className="glass-label">
                        Tautan Folder Google Drive Sertifikat
                      </label>
                      <input
                        type="url"
                        value={batchLink}
                        onChange={(e) => setBatchLink(e.target.value)}
                        className="w-full h-9 px-3 font-mono text-xs rounded-xl glass-input"
                        placeholder="https://drive.google.com/drive/folders/..."
                      />
                    </div>
                  ) : (
                    <div>
                      <label className="glass-label">
                        Pasangan Kode Tiket & Link G-Drive (Format:
                        kode_tiket,link_gdrive)
                      </label>
                      <textarea
                        rows={3}
                        value={indCsvRows}
                        onChange={(e) => setIndCsvRows(e.target.value)}
                        className="w-full p-2.5 rounded-xl font-mono text-[11px] glass-input"
                        placeholder={
                          "UNP-02-0005,https://drive.google.com/file/d/...\nUNP-02-0006,https://drive.google.com/file/d/..."
                        }
                      />
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={loading}
                    onClick={() =>
                      setPendingConfirm({
                        title: "Publikasikan E-Sertifikat Sekarang?",
                        description:
                          "Pastikan tautan Google Drive sudah dapat diakses oleh peserta. Setelah dipublikasikan, tombol Klaim Sertifikat akan langsung aktif bagi peserta yang Lunas & Hadir.",
                        details: [
                          {
                            label: "Mode Distribusi",
                            value:
                              certMode === "batch"
                                ? "Gabungan (1 Folder)"
                                : "Individu (Per Peserta)",
                          },
                        ],
                        variant: "confirm",
                        confirmLabel: "Ya, Publikasikan Sertifikat",
                        onExecute: () =>
                          runAdminAction({
                            action: "publish_certificates",
                            event_id: certEventId,
                            cert_type: certMode,
                            cert_batch_link: batchLink,
                            csv_rows: indCsvRows,
                          }),
                      })
                    }
                    className="w-full py-2.5 px-4 rounded-xl specular-emerald-btn text-white text-xs font-bold flex items-center justify-center gap-2"
                  >
                    <Award className="w-4 h-4" />
                    <span>Publikasikan Sertifikat ke Peserta</span>
                  </button>
                </div>
              </div>
            </LiquidGlass>
          </div>
        </div>
      </div>

      {/* CONFIRMATION DIALOG FOR CRITICAL ADMIN ACTIONS */}
      <ConfirmDialog
        open={Boolean(pendingConfirm)}
        title={pendingConfirm?.title || ""}
        description={pendingConfirm?.description || ""}
        details={pendingConfirm?.details}
        variant={pendingConfirm?.variant || "confirm"}
        confirmLabel={pendingConfirm?.confirmLabel || "Konfirmasi"}
        loading={loading}
        onConfirm={() => pendingConfirm?.onExecute()}
        onCancel={() => setPendingConfirm(null)}
      />

      {/* IMAGE LIGHTBOX FOR FULLSCREEN PROOF INSPECTION */}
      <ImageLightbox
        src={lightboxImg?.src || null}
        title={lightboxImg?.title}
        onClose={() => setLightboxImg(null)}
      />
    </div>
  );
}
