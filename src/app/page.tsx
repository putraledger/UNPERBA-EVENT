"use client";

import React, { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Compass,
  Ticket,
  Certificate as Award,
  ShieldWarning as ShieldAlert,
  UserCircle as UserCircle2,
  MagnifyingGlass as Search,
  CalendarBlank as Calendar,
  MapPin,
  CheckCircle as CheckCircle2,
  ArrowUpRight,
  ArrowLeft,
  LockKey as Lock,
  Copy,
  Check,
  QrCode,
  Clock,
  SignOut as LogOut,
  X,
  MagnifyingGlassPlus as ZoomIn,
} from "@phosphor-icons/react";
import AuthStudio from "@/components/AuthStudio";
import BoardingPassStudio, {
  TicketRegistration,
} from "@/components/BoardingPassStudio";
import AdminInspectorStudio from "@/components/AdminInspectorStudio";
import ConfirmDialog from "@/components/ConfirmDialog";
import ImageLightbox from "@/components/ImageLightbox";
import LiveCountdown from "@/components/LiveCountdown";
import ThemeToggle from "@/components/ThemeToggle";
import LiquidGlass from "@/components/LiquidGlass";

interface TicketCategory {
  id: number;
  event_id: number;
  name: string;
  price: number;
  quota: number;
  remaining_quota: number;
}

interface PaymentMethod {
  id: number;
  event_id: number;
  method_type: "transfer" | "qris";
  provider_name: string;
  account_number: string | null;
  account_name: string | null;
  qris_image: string | null;
}

interface CampusEvent {
  id: number;
  created_by: number;
  title: string;
  description: string;
  benefits: string;
  banner_image: string | null;
  type: "online" | "offline";
  target: "umum" | "khusus_unperba";
  start_date: string;
  end_date: string;
  registration_deadline: string;
  location: string;
  wa_link: string;
  status: "draft" | "published" | "ongoing" | "completed" | "cancelled";
  cert_type: "individual" | "batch";
  cert_batch_link: string | null;
  cert_publish_status: "hidden" | "published";
  organizer_name: string;
  ticket_categories: TicketCategory[];
  payment_methods: PaymentMethod[];
}

interface UserProfile {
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
}

type ParticipantView = "eksplorasi" | "detail" | "tiket-saya" | "sertifikat";

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export default function UnperbaEventApp() {
  const [activeView, setActiveView] = useState<ParticipantView>("eksplorasi");
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authChecked, setAuthChecked] = useState(false);

  const [studyPrograms, setStudyPrograms] = useState<
    Array<{ id: number; code: string; name: string; faculty: string }>
  >([]);

  const [events, setEvents] = useState<CampusEvent[]>([]);
  const [registrations, setRegistrations] = useState<TicketRegistration[]>([]);
  const [selectedEvent, setSelectedEvent] = useState<CampusEvent | null>(null);

  // Filters on Eksplorasi
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<
    | "all"
    | "khusus_unperba"
    | "umum"
    | "gratis"
    | "berbayar"
    | "offline"
    | "online"
  >("all");

  // Detail & Checkout state
  const [selectedCategoryId, setSelectedCategoryId] = useState<number>(0);
  const [certNameInput, setCertNameInput] = useState<string>("");
  const [checkoutPayTab, setCheckoutPayTab] = useState<"transfer" | "qris">(
    "transfer"
  );
  const [copiedRek, setCopiedRek] = useState<string | null>(null);
  const [registering, setRegistering] = useState(false);

  // Confirmation Dialogs & Lightbox
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [registerConfirmOpen, setRegisterConfirmOpen] = useState(false);
  const [lightboxImg, setLightboxImg] = useState<{
    src: string;
    title: string;
  } | null>(null);

  // Edit Profile Modal
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [profName, setProfName] = useState("");
  const [profWa, setProfWa] = useState("");
  const [profInst, setProfInst] = useState("");
  const [profProdiId, setProfProdiId] = useState<number>(5);

  // Floating Glass Toast
  const [toast, setToast] = useState<{
    message: string;
    type: "success" | "error";
  } | null>(null);

  const showToast = useCallback(
    (message: string, type: "success" | "error" = "success") => {
      setToast({ message, type });
      setTimeout(() => {
        setToast((prev) => (prev?.message === message ? null : prev));
      }, 5500);
    },
    []
  );

  const loadAllData = useCallback(async () => {
    try {
      const [authRes, evRes, regRes] = await Promise.all([
        fetch("/api/auth"),
        fetch("/api/events"),
        fetch("/api/registrations"),
      ]);
      const authData = await authRes.json();
      const evData = await evRes.json();
      const regData = await regRes.json();

      if (authData.user) {
        setUser(authData.user);
        setCertNameInput(authData.user.name);
        setProfName(authData.user.name);
        setProfWa(authData.user.phone_wa);
        setProfInst(authData.user.institution);
        setProfProdiId(authData.user.study_program_id || 5);
      } else {
        setUser(null);
      }
      if (authData.studyPrograms) setStudyPrograms(authData.studyPrograms);

      if (evData.events) {
        setEvents(evData.events);
        setSelectedEvent((prev) => {
          const match = prev
            ? evData.events.find((e: CampusEvent) => e.id === prev.id)
            : null;
          return match || evData.events[2] || evData.events[0] || null;
        });
      }
      if (regData.registrations) {
        setRegistrations(regData.registrations);
      }
    } finally {
      setAuthChecked(true);
    }
  }, []);

  useEffect(() => {
    loadAllData();
  }, [loadAllData]);

  useEffect(() => {
    if (selectedEvent && selectedEvent.ticket_categories?.length > 0) {
      setSelectedCategoryId(selectedEvent.ticket_categories[0].id);
    }
  }, [selectedEvent]);

  async function executeLogout() {
    await fetch("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "logout" }),
    });
    setLogoutConfirmOpen(false);
    setUser(null);
    setRegistrations([]);
    showToast("Anda telah keluar dari sesi akun.", "success");
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "update_profile",
        name: profName,
        phone_wa: profWa,
        institution: profInst,
        study_program_id: profProdiId,
      }),
    });
    if (res.ok) {
      setProfileModalOpen(false);
      await loadAllData();
      showToast("Profil peserta berhasil diperbarui.", "success");
    }
  }

  async function executeRegisterTicket() {
    if (!user || !selectedEvent || !selectedCategoryId) return;

    setRegistering(true);
    try {
      const res = await fetch("/api/registrations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ticket_category_id: selectedCategoryId,
          certificate_name: certNameInput || user.name,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal mendaftar event.");
      }
      setRegisterConfirmOpen(false);
      showToast(data.message, "success");
      await loadAllData();
      setActiveView("tiket-saya");
    } catch (err: unknown) {
      setRegisterConfirmOpen(false);
      showToast(
        err instanceof Error ? err.message : "Gagal mendaftar event.",
        "error"
      );
    } finally {
      setRegistering(false);
    }
  }

  if (!authChecked) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="liquid-glass-island px-6 py-3.5 rounded-full flex items-center gap-3 text-xs font-bold text-unperba-deep">
          <span className="w-2.5 h-2.5 rounded-full bg-unperba-emerald animate-ping" />
          <span>Memuat Portal UNPERBA Event...</span>
        </div>
      </div>
    );
  }

  // ========================================================================
  // 1. BELUM LOGIN -> HALAMAN LOGIN / REGISTER BERSIH
  // ========================================================================
  if (!user) {
    return (
      <>
        <AnimatePresence>
          {toast && (
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="fixed top-5 right-5 z-50 max-w-md rounded-2xl p-4 liquid-glass-island flex items-center gap-3 text-xs font-bold text-slate-900"
            >
              <CheckCircle2 className="w-4 h-4 text-unperba-emerald shrink-0" />
              <span>{toast.message}</span>
            </motion.div>
          )}
        </AnimatePresence>
        <AuthStudio
          studyPrograms={studyPrograms}
          onAuthenticated={async () => {
            await loadAllData();
            setActiveView("eksplorasi");
          }}
        />
      </>
    );
  }

  // ========================================================================
  // 2. ADMIN PUSAT / PANITIA UKM -> KHUSUS PORTAL PENYELENGGARA
  // ========================================================================
  if (user.role === "super_admin" || user.role === "organizer") {
    return (
      <div className="min-h-screen flex flex-col justify-between relative">
        <AnimatePresence>
          {toast && (
            <motion.div
              initial={{ opacity: 0, y: -20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -20, scale: 0.95 }}
              className={`fixed top-5 right-5 z-50 max-w-md rounded-2xl p-4 liquid-glass-island flex items-start gap-3 ${
                toast.type === "error" ? "text-red-900" : "text-slate-900"
              }`}
            >
              {toast.type === "error" ? (
                <ShieldAlert className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              ) : (
                <CheckCircle2 className="w-5 h-5 text-unperba-emerald shrink-0 mt-0.5" />
              )}
              <div className="flex-1 text-xs font-semibold leading-relaxed">
                {toast.message}
              </div>
              <button
                onClick={() => setToast(null)}
                className="p-1 rounded-lg hover:bg-slate-200/50 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Progressive Top Scroll Veil (Admin) */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed top-0 inset-x-0 h-20 z-30 progressive-top-veil"
        />

        {/* Sticky Floating Glass Top Bar Khusus Penyelenggara */}
        <header className="sticky top-3 z-40 w-full max-w-[1440px] mx-auto px-4 sm:px-8 pt-2">
          <div className="flex items-center justify-between gap-3">
            <LiquidGlass
              material="clear"
              refract
              interactive
              bezelWidth={14}
              strength={14}
              radius={999}
              className="rounded-full px-4 py-2"
              contentClassName="flex items-center gap-3"
            >
              <img
                src="/images/logo-unperba.png"
                alt="Logo UNPERBA"
                className="w-7 h-7 object-contain"
              />
              <span className="font-extrabold text-sm tracking-tight text-slate-900">
                UNPERBA <span className="text-unperba-emerald">Event</span>
              </span>
              <span className="text-slate-300">|</span>
              <span className="px-2.5 py-0.5 rounded-full bg-unperba-mint text-unperba-deep border border-unperba-border text-[11px] font-bold">
                {user.role === "super_admin"
                  ? "Portal Admin Pusat"
                  : user.organization_name || user.name}
              </span>
            </LiquidGlass>

            <div className="flex items-center gap-2.5">
              <ThemeToggle />
              <LiquidGlass
                material="clear"
                refract
                interactive
                bezelWidth={14}
                strength={14}
                radius={999}
                className="rounded-full p-1.5 pl-2.5"
                contentClassName="flex items-center gap-3"
              >
                <div className="w-8 h-8 rounded-full bg-unperba-deep text-white font-bold text-xs flex items-center justify-center shrink-0">
                  {getInitials(user.name)}
                </div>
                <div className="hidden sm:block text-left pr-1">
                  <div className="text-xs font-bold text-slate-900 leading-none">
                    {user.name}
                  </div>
                  <div className="font-mono text-[10px] text-slate-500 mt-0.5">
                    {user.email}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setLogoutConfirmOpen(true)}
                  className="px-3.5 py-1.5 rounded-full bg-white/80 hover:bg-red-50 text-slate-700 hover:text-red-700 border border-slate-200/80 text-xs font-bold flex items-center gap-1.5 transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Keluar</span>
                </button>
              </LiquidGlass>
            </div>
          </div>
        </header>

        <main className="flex-1 pt-4">
          <AdminInspectorStudio
            currentUserId={user.id}
            currentUserRole={user.role}
            currentUserName={user.organization_name || user.name}
            events={events as unknown as Array<Record<string, unknown>>}
            studyPrograms={studyPrograms}
            onRefreshAll={loadAllData}
            onNotify={showToast}
          />
        </main>

        {/* Confirm Logout Dialog (Admin) */}
        <ConfirmDialog
          open={logoutConfirmOpen}
          variant="danger"
          title="Keluar dari Portal Penyelenggara?"
          description="Sesi akun Anda akan diakhiri dan Anda akan dikembalikan ke halaman Login."
          confirmLabel="Ya, Keluar"
          onConfirm={executeLogout}
          onCancel={() => setLogoutConfirmOpen(false)}
        />
      </div>
    );
  }

  // ========================================================================
  // 3. PESERTA -> PORTAL PESERTA (3-TAB BERSIH + BANNER EVENT + LIVE TIMER)
  // ========================================================================
  const filteredEvents = events.filter((ev) => {
    if (ev.status === "draft") return false;
    const q = searchQuery.toLowerCase().trim();
    if (
      q &&
      !ev.title.toLowerCase().includes(q) &&
      !ev.organizer_name.toLowerCase().includes(q) &&
      !ev.location.toLowerCase().includes(q)
    ) {
      return false;
    }
    if (activeFilter === "khusus_unperba")
      return ev.target === "khusus_unperba";
    if (activeFilter === "umum") return ev.target === "umum";
    if (activeFilter === "offline") return ev.type === "offline";
    if (activeFilter === "online") return ev.type === "online";
    if (activeFilter === "gratis")
      return ev.ticket_categories.some((tc) => Number(tc.price) === 0);
    if (activeFilter === "berbayar")
      return ev.ticket_categories.some((tc) => Number(tc.price) > 0);
    return true;
  });

  const spotlightEvent =
    filteredEvents.find((e) => e.id === 3) ||
    filteredEvents.find((e) => e.status === "published") ||
    filteredEvents[0];

  const stackedEvents = filteredEvents
    .filter((e) => e.id !== spotlightEvent?.id)
    .slice(0, 2);

  const readyCertCount = registrations.filter(
    (r) =>
      r.event_status === "completed" &&
      r.cert_publish_status === "published" &&
      r.payment_status === "paid" &&
      r.attendance_status === "present"
  ).length;

  const urgentUnpaid = registrations.find(
    (r) =>
      (r.payment_status === "unpaid" || r.payment_status === "rejected") &&
      r.payment_deadline
  );

  // Clean 3-Tab Symmetric Navigation (Detail is opened by clicking an event card)
  const participantTabs: Array<{
    id: "eksplorasi" | "tiket-saya" | "sertifikat";
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }> = [
    { id: "eksplorasi", label: "Eksplorasi Event", icon: Compass },
    {
      id: "tiket-saya",
      label: "Tiket Saya",
      icon: Ticket,
      badge: registrations.length,
    },
    {
      id: "sertifikat",
      label: "Sertifikat Saya",
      icon: Award,
      badge: readyCertCount,
    },
  ];

  const selectedCategoryObj = selectedEvent?.ticket_categories.find(
    (tc) => tc.id === selectedCategoryId
  );

  return (
    <div className="min-h-screen flex flex-col justify-between relative">
      {/* Floating Glass Notification Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            className={`fixed top-5 right-5 z-50 max-w-md rounded-2xl p-4 liquid-glass-island flex items-start gap-3 ${
              toast.type === "error" ? "text-red-900" : "text-slate-900"
            }`}
          >
            {toast.type === "error" ? (
              <ShieldAlert className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            ) : (
              <CheckCircle2 className="w-5 h-5 text-unperba-emerald shrink-0 mt-0.5" />
            )}
            <div className="flex-1 text-xs font-semibold leading-relaxed">
              {toast.message}
            </div>
            <button
              onClick={() => setToast(null)}
              className="p-1 rounded-lg hover:bg-slate-200/50 text-slate-400"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Progressive Top Scroll Veil (Apple iOS 26 / Glass-HQ Scroll Edge) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed top-0 inset-x-0 h-20 z-30 progressive-top-veil"
      />

      {/* STICKY 3-ISLAND TRUE OPTICAL LIQUID GLASS HEADER */}
      <header className="sticky top-2.5 sm:top-3 z-40 w-full max-w-[1440px] mx-auto px-3 sm:px-8 pt-1">
        <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3">
          {/* LEFT ISLAND: UNPERBA Logo + Emerald Initial Avatar Pill */}
          <LiquidGlass
            material="clear"
            refract
            interactive
            bezelWidth={16}
            strength={16}
            radius={999}
            className="w-full sm:w-auto rounded-full px-3 py-1.5"
            contentClassName="flex items-center justify-between sm:justify-start gap-2.5 sm:gap-3"
          >
            <button
              type="button"
              onClick={() => setActiveView("eksplorasi")}
              className="flex items-center gap-2 text-left pl-1 shrink-0"
            >
              <img
                src="/images/logo-unperba.png"
                alt="Logo UNPERBA"
                className="w-6 h-6 sm:w-7 sm:h-7 object-contain"
              />
              <span className="font-extrabold text-xs sm:text-sm tracking-tight text-slate-900 whitespace-nowrap">
                UNPERBA <span className="text-unperba-emerald">Event</span>
              </span>
            </button>

            <div className="hidden sm:block w-px h-4 bg-slate-300/80" />

            <button
              type="button"
              onClick={() => setProfileModalOpen(true)}
              title="Kelola Profil Peserta"
              className="flex items-center gap-1.5 sm:gap-2 pr-2.5 pl-1 py-0.5 rounded-full bg-white/75 hover:bg-white border border-slate-200/80 transition-colors min-w-0"
            >
              <span className="w-6 h-6 rounded-full bg-unperba-deep text-white font-bold text-[10px] flex items-center justify-center shrink-0">
                {getInitials(user.name)}
              </span>
              <span className="text-xs font-bold text-slate-800 max-w-[115px] sm:max-w-none truncate">
                {user.name}
              </span>
              {user.nim ? (
                <span className="hidden sm:inline font-tabular text-[11px] text-unperba-emerald font-bold shrink-0">
                  {user.nim}
                </span>
              ) : (
                <span className="hidden sm:inline text-[10px] font-semibold text-slate-500 shrink-0">
                  Umum
                </span>
              )}
            </button>
          </LiquidGlass>

          {/* CENTER ISLAND: 3-TAB SYMMETRIC MORPHING DOCK (Fast Single-Pass Edge Refraction) */}
          <LiquidGlass
            as="nav"
            material="clear"
            refract
            interactive
            bezelWidth={16}
            strength={16}
            radius={999}
            className="hidden lg:block rounded-full p-1.5"
            contentClassName="flex items-center gap-1"
          >
            {participantTabs.map((tab) => {
              const Icon = tab.icon;
              const active =
                activeView === tab.id ||
                (activeView === "detail" && tab.id === "eksplorasi");
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveView(tab.id)}
                  className={`relative px-4 py-1.5 rounded-full text-xs font-bold flex items-center gap-2 transition-colors ${
                    active
                      ? "text-unperba-deep"
                      : "text-slate-700 hover:text-slate-950"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="participantDockPill"
                      transition={{
                        type: "spring",
                        stiffness: 420,
                        damping: 32,
                      }}
                      className="absolute inset-0 rounded-full bg-white/95 border border-slate-200/80 shadow-sm"
                    />
                  )}
                  <Icon className="w-3.5 h-3.5 relative z-10 text-unperba-emerald" />
                  <span className="relative z-10">{tab.label}</span>
                  {tab.badge !== undefined && tab.badge > 0 && (
                    <span className="relative z-10 font-tabular text-[10px] px-1.5 py-0.2 rounded-full bg-unperba-mint text-unperba-deep border border-unperba-border font-extrabold">
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </LiquidGlass>

          {/* RIGHT ISLAND: Theme Toggle + Live Real-Time Countdown + Ready Cert CTA + Profile + Logout */}
          <div className="w-full sm:w-auto flex items-center justify-between sm:justify-end gap-2">
            <ThemeToggle />
            <LiquidGlass
              material="clear"
              refract
              interactive
              bezelWidth={16}
              strength={16}
              radius={999}
              className="rounded-full p-1 sm:p-1.5"
              contentClassName="flex items-center gap-1.5 sm:gap-2"
            >
            {urgentUnpaid && (
              <button
                type="button"
                onClick={() => setActiveView("tiket-saya")}
                className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-50/90 border border-amber-200 text-amber-900 text-xs font-semibold whitespace-nowrap shrink-0"
              >
                <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping" />
                <span>Bayar:</span>
                <LiveCountdown
                  deadline={urgentUnpaid.payment_deadline}
                  className="font-bold text-amber-800"
                />
              </button>
            )}

            <button
              type="button"
              onClick={() => setActiveView("sertifikat")}
              className="flex items-center gap-1 sm:gap-1.5 px-3 sm:px-3.5 py-1.5 rounded-full specular-emerald-btn text-white text-[11px] sm:text-xs font-bold whitespace-nowrap shrink-0"
            >
              <span className="sm:hidden">{readyCertCount} Sertifikat</span>
              <span className="hidden sm:inline">
                {readyCertCount} Sertifikat Siap
              </span>
              <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => setProfileModalOpen(true)}
              title="Edit Profil"
              className="w-8 h-8 rounded-full bg-white/75 hover:bg-white text-slate-700 border border-white flex items-center justify-center transition-colors shrink-0"
            >
              <UserCircle2 className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setLogoutConfirmOpen(true)}
              title="Keluar"
              className="w-8 h-8 sm:w-auto sm:h-auto sm:px-3 sm:py-1.5 rounded-full bg-white/75 hover:bg-red-50 text-slate-700 hover:text-red-700 border border-white text-xs font-bold flex items-center justify-center gap-1 transition-colors shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Keluar</span>
            </button>
            </LiquidGlass>
          </div>
        </div>
      </header>

      {/* Mobile Floating Bottom Glass Dock (True Fixed Bottom iOS 26 Tab Bar) */}
      <nav className="lg:hidden fixed bottom-3 left-3 right-3 z-50 liquid-glass-island rounded-full p-1.5 grid grid-cols-3 gap-1">
        {participantTabs.map((tab) => {
          const Icon = tab.icon;
          const active =
            activeView === tab.id ||
            (activeView === "detail" && tab.id === "eksplorasi");
          const mobileLabel =
            tab.id === "eksplorasi"
              ? "Eksplorasi"
              : tab.id === "tiket-saya"
              ? "Tiket Saya"
              : "Sertifikat";
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveView(tab.id)}
              className={`px-2.5 py-2 rounded-full text-[11px] font-bold flex items-center justify-center gap-1.5 whitespace-nowrap transition-all ${
                active
                  ? "bg-white text-unperba-deep shadow-sm"
                  : "text-slate-700"
              }`}
            >
              <Icon className="w-4 h-4 text-unperba-emerald shrink-0" />
              <span>{mobileLabel}</span>
            </button>
          );
        })}
      </nav>

      {/* ================================================================== */}
      {/* PARTICIPANT MAIN CONTENT                                           */}
      {/* ================================================================== */}
      <main className="flex-1 pt-5">
        {/* VIEW 1: EKSPLORASI EVENT */}
        {activeView === "eksplorasi" && (
          <motion.div
            key="view-eksplorasi"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-[1440px] mx-auto px-4 sm:px-8 pb-24 space-y-6"
          >
              <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pt-1">
                <div>
                  <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                    <span className="px-2.5 py-0.5 rounded-full bg-unperba-mint text-unperba-deep border border-unperba-border text-[10px] font-extrabold uppercase tracking-wider">
                      Universitas Perwira Purbalingga
                    </span>
                    <span className="text-xs text-slate-400">•</span>
                    <span className="text-xs text-slate-600 font-medium">
                      {user.user_type === "mahasiswa_unperba"
                        ? `${user.name} (${user.nim} • S1 ${user.study_program_name})`
                        : `${user.name} (${user.institution})`}
                    </span>
                  </div>
                  <h1 className="text-2xl sm:text-3xl lg:text-[34px] font-extrabold text-slate-900 tracking-tight leading-tight">
                    Agenda Seminar, Workshop & Kegiatan Kampus
                  </h1>
                </div>

                <div className="liquid-glass-island rounded-2xl px-5 py-2.5 flex items-center gap-5 self-start lg:self-auto">
                  <div>
                    <div className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">
                      Kegiatan Aktif
                    </div>
                    <div className="font-tabular text-base font-extrabold text-slate-900">
                      {events.length}{" "}
                      <span className="text-xs font-normal text-slate-500">
                        Event
                      </span>
                    </div>
                  </div>
                  <div className="w-px h-7 bg-slate-300/70" />
                  <div>
                    <div className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">
                      Akses Akun
                    </div>
                    <div className="flex items-center gap-1.5 text-xs font-bold text-unperba-emerald">
                      <span className="w-1.5 h-1.5 rounded-full bg-unperba-emerald" />
                      <span>
                        {user.user_type === "mahasiswa_unperba"
                          ? "Mahasiswa UNPERBA"
                          : "Peserta Umum"}
                      </span>
                    </div>
                  </div>
                  <div className="w-px h-7 bg-slate-300/70" />
                  <div>
                    <div className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">
                      Tiket Saya
                    </div>
                    <div className="font-tabular text-base font-extrabold text-unperba-emerald">
                      {registrations.length}
                    </div>
                  </div>
                </div>
              </section>

              {/* Floating Search & Filter Capsule */}
              <LiquidGlass
                as="section"
                material="prism"
                interactive
                radius={18}
                className="rounded-2xl p-2.5"
                contentClassName="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3"
              >
                <div className="flex-1 flex items-center gap-3 px-3.5 py-2 rounded-xl glass-input">
                  <Search className="w-4 h-4 text-unperba-emerald shrink-0" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari seminar, workshop himpunan, atau lokasi kegiatan..."
                    className="w-full bg-transparent text-xs text-slate-900 placeholder-slate-500 focus:outline-none font-semibold"
                  />
                </div>

                <div className="flex items-center gap-1.5 flex-wrap">
                  {(
                    [
                      { id: "all", label: "Semua" },
                      {
                        id: "khusus_unperba",
                        label: "Khusus Mahasiswa UNPERBA",
                      },
                      { id: "umum", label: "Terbuka Umum" },
                      { id: "gratis", label: "Gratis" },
                      { id: "berbayar", label: "Berbayar" },
                      { id: "offline", label: "Luring (Kampus)" },
                      { id: "online", label: "Daring" },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setActiveFilter(f.id)}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                        activeFilter === f.id
                          ? "bg-unperba-deep text-white shadow-sm"
                          : "bg-white/90 hover:bg-white text-slate-700 border border-slate-300/80"
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </LiquidGlass>

              {/* ASYMMETRIC 7:5 EDITORIAL MAGAZINE BENTO WITH REAL EVENT COVER BANNERS */}
              {spotlightEvent && (
                <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                  {/* LEFT 7 COLUMNS: FEATURED SPOTLIGHT HORIZONTAL PASS (Prism Liquid Glass) */}
                  <div className="lg:col-span-7 flex">
                    <LiquidGlass
                      material="prism"
                      interactive
                      radius={26}
                      className="rounded-[26px] w-full overflow-hidden relative group"
                      contentClassName="flex flex-col md:flex-row h-full"
                    >
                      <div className="md:w-[66%] flex flex-col justify-between">
                        {/* Cover Banner Visual (16:9 Editorial Header) */}
                        <div className="relative h-44 w-full overflow-hidden bg-unperba-pine">
                          <img
                            src={
                              spotlightEvent.banner_image ||
                              "/uploads/banners/event-techfest-2026.svg"
                            }
                            alt={spotlightEvent.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/65 via-transparent to-transparent" />
                          <div className="absolute top-3.5 left-4 right-4 flex items-center justify-between gap-2">
                            <span className="px-2.5 py-1 rounded-full bg-slate-950/65 backdrop-blur-md text-unperba-highlight border border-white/20 text-[10px] font-extrabold uppercase tracking-wider">
                              Sorotan Utama • {spotlightEvent.organizer_name}
                            </span>
                            <span className="px-2.5 py-1 rounded-full bg-white/85 backdrop-blur-md text-unperba-deep text-[10px] font-bold">
                              {spotlightEvent.target === "khusus_unperba"
                                ? "Khusus UNPERBA"
                                : "Umum & UNPERBA"}
                            </span>
                          </div>
                        </div>

                        <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                          <div>
                            <h2 className="text-xl sm:text-2xl font-black text-slate-900 leading-snug tracking-tight mb-2">
                              {spotlightEvent.title}
                            </h2>
                            <p className="text-xs text-slate-600 leading-relaxed line-clamp-2 mb-4">
                              {spotlightEvent.description}
                            </p>

                            <div className="p-3 rounded-2xl bg-white/70 border border-white mb-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                              <div className="flex items-center gap-2">
                                <Calendar className="w-4 h-4 text-unperba-emerald shrink-0" />
                                <span className="font-bold text-slate-800 truncate">
                                  {new Date(
                                    spotlightEvent.start_date
                                  ).toLocaleDateString("id-ID", {
                                    day: "numeric",
                                    month: "short",
                                    year: "numeric",
                                  })}
                                </span>
                              </div>
                              <div className="flex items-center gap-2">
                                <MapPin className="w-4 h-4 text-unperba-emerald shrink-0" />
                                <span className="font-bold text-slate-800 truncate">
                                  {spotlightEvent.location}
                                </span>
                              </div>
                            </div>

                            <div className="flex flex-wrap gap-1.5">
                              {spotlightEvent.benefits
                                .split("\n")
                                .slice(0, 3)
                                .map((b, i) => (
                                  <span
                                    key={i}
                                    className="px-2.5 py-1 rounded-xl bg-white/80 border border-white text-slate-700 text-[10px] font-semibold flex items-center gap-1"
                                  >
                                    <CheckCircle2 className="w-3 h-3 text-unperba-emerald" />
                                    <span>{b}</span>
                                  </span>
                                ))}
                            </div>
                          </div>

                          <div className="pt-3 border-t border-slate-300/60 flex items-center justify-between text-[11px] text-slate-600">
                            <span>
                              Pembayaran:{" "}
                              <strong className="text-slate-900">
                                {spotlightEvent.payment_methods
                                  .map((m) => m.provider_name)
                                  .join(", ") || "Gratis"}
                              </strong>
                            </span>
                            <span className="text-unperba-emerald font-bold">
                              Kuota Real-Time
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Perforated Vertical Tear-Line & Cutout Notches */}
                      <div className="relative hidden md:flex flex-col items-center justify-center w-0">
                        <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 w-7 h-7 ticket-notch rounded-full shadow-inner border border-slate-300/70 z-20" />
                        <div className="w-px h-full border-r-2 border-dashed border-slate-300" />
                        <div className="absolute -bottom-3.5 left-1/2 -translate-x-1/2 w-7 h-7 ticket-notch rounded-full shadow-inner border border-slate-300/70 z-20" />
                      </div>

                      {/* Attached Ticket Stub */}
                      <div className="md:w-[34%] bg-white/40 p-6 flex flex-col justify-between gap-4">
                        <div className="space-y-3">
                          <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-unperba-deep bg-white/90 px-2.5 py-1 rounded-full border border-white inline-block">
                            {spotlightEvent.type === "offline"
                              ? "ACARA LURING"
                              : "ACARA DARING"}
                          </span>

                          {spotlightEvent.ticket_categories.map((tc) => (
                            <div
                              key={tc.id}
                              className="p-2.5 rounded-xl bg-white/85 border border-white space-y-1"
                            >
                              <div className="text-[11px] font-bold text-slate-800 leading-tight">
                                {tc.name}
                              </div>
                              <div className="flex items-center justify-between">
                                <span className="font-tabular text-xs font-extrabold text-unperba-emerald">
                                  {Number(tc.price) === 0
                                    ? "GRATIS"
                                    : `Rp ${Number(tc.price).toLocaleString(
                                        "id-ID"
                                      )}`}
                                </span>
                                <span
                                  className={`font-tabular text-[10px] px-1.5 py-0.5 rounded font-bold ${
                                    tc.remaining_quota <= 2
                                      ? "bg-amber-100 text-amber-800"
                                      : "bg-slate-100 text-slate-600"
                                  }`}
                                >
                                  Sisa {tc.remaining_quota}/{tc.quota}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setSelectedEvent(spotlightEvent);
                            setActiveView("detail");
                          }}
                          className="w-full py-3 px-4 rounded-xl specular-emerald-btn text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <span>Lihat Detail & Daftar →</span>
                        </button>
                      </div>
                    </LiquidGlass>
                  </div>

                  {/* RIGHT 5 COLUMNS: 2 STACKED PASSES WITH THUMBNAIL BANNERS */}
                  <div className="lg:col-span-5 flex flex-col justify-between gap-5">
                    {stackedEvents.map((ev) => {
                      const minPrice = Math.min(
                        ...ev.ticket_categories.map((t) => Number(t.price))
                      );
                      const totalRem = ev.ticket_categories.reduce(
                        (a, t) => a + Number(t.remaining_quota),
                        0
                      );
                      const isLockedForUmum =
                        ev.target === "khusus_unperba" &&
                        user.user_type !== "mahasiswa_unperba";

                      return (
                        <div
                          key={ev.id}
                          className="flex-1 liquid-glass-card rounded-[22px] overflow-hidden flex flex-col justify-between group"
                        >
                          <div className="relative h-28 w-full overflow-hidden bg-unperba-pine">
                            <img
                              src={
                                ev.banner_image ||
                                "/uploads/banners/event-pkm-unperba.svg"
                              }
                              alt={ev.title}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent" />
                            <div className="absolute top-2.5 left-3 right-3 flex items-center justify-between gap-2">
                              <span
                                className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold backdrop-blur-md ${
                                  ev.target === "khusus_unperba"
                                    ? "bg-unperba-mint/95 text-unperba-deep"
                                    : "bg-white/90 text-slate-800"
                                }`}
                              >
                                {ev.target === "khusus_unperba"
                                  ? "Khusus Mahasiswa UNPERBA"
                                  : "Terbuka Umum"}
                              </span>
                              <span className="px-2 py-0.5 rounded-full bg-slate-950/60 backdrop-blur-md text-white font-mono text-[10px] font-bold uppercase">
                                {ev.type} • {ev.status}
                              </span>
                            </div>
                          </div>

                          <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                            <div>
                              <h3 className="text-base font-extrabold text-slate-900 leading-snug line-clamp-2">
                                {ev.title}
                              </h3>
                              <p className="text-[11px] text-slate-600 mt-1 truncate">
                                {ev.organizer_name} • {ev.location}
                              </p>
                            </div>

                            <div className="pt-2.5 border-t border-slate-300/60 flex items-center justify-between gap-2">
                              <div>
                                <span className="font-tabular text-sm font-extrabold text-unperba-deep">
                                  {minPrice === 0
                                    ? "GRATIS"
                                    : `Rp ${minPrice.toLocaleString("id-ID")}`}
                                </span>
                                <span className="font-tabular text-[11px] text-slate-500 ml-2">
                                  • Sisa {totalRem} kuota
                                </span>
                              </div>

                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedEvent(ev);
                                  setActiveView("detail");
                                }}
                                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
                                  isLockedForUmum
                                    ? "bg-amber-50 text-amber-800 border border-amber-200"
                                    : "specular-emerald-btn text-white"
                                }`}
                              >
                                {isLockedForUmum && (
                                  <Lock className="w-3 h-3" />
                                )}
                                <span>
                                  {ev.status === "completed"
                                    ? "Detail Event"
                                    : isLockedForUmum
                                    ? "Khusus UNPERBA"
                                    : "Pilih Tiket →"}
                                </span>
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Full Catalog Grid with Cover Thumbnails */}
              <section className="space-y-3 pt-2">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-600 font-mono">
                  Daftar Seluruh Kegiatan Kampus ({filteredEvents.length})
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {filteredEvents.map((ev) => {
                    const minPrice = Math.min(
                      ...ev.ticket_categories.map((t) => Number(t.price))
                    );
                    return (
                      <div
                        key={ev.id}
                        onClick={() => {
                          setSelectedEvent(ev);
                          setActiveView("detail");
                        }}
                        className="liquid-glass-card rounded-2xl p-3.5 cursor-pointer hover:border-unperba-emerald transition-all flex items-center gap-4 group"
                      >
                        <div className="w-28 h-20 rounded-xl overflow-hidden bg-unperba-pine shrink-0">
                          <img
                            src={
                              ev.banner_image ||
                              "/uploads/banners/event-dbms-hmif.svg"
                            }
                            alt={ev.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        </div>
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 rounded bg-unperba-mint text-unperba-deep font-mono text-[10px] font-bold uppercase">
                              {ev.type}
                            </span>
                            <span className="text-[11px] font-bold text-slate-500 truncate">
                              {ev.organizer_name}
                            </span>
                          </div>
                          <h4 className="text-sm sm:text-base font-extrabold text-slate-900 truncate">
                            {ev.title}
                          </h4>
                          <div className="text-xs text-slate-600 truncate">
                            {ev.location}
                          </div>
                        </div>
                        <div className="text-right shrink-0 pl-2">
                          <div className="font-tabular text-sm font-extrabold text-unperba-emerald">
                            {minPrice === 0
                              ? "GRATIS"
                              : `Rp ${minPrice.toLocaleString("id-ID")}`}
                          </div>
                          <span className="text-[11px] font-bold text-slate-700">
                            Detail →
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            </motion.div>
          )}

          {/* VIEW 2: DETAIL EVENT & PERFORATED TICKET CHECKOUT */}
          {activeView === "detail" && selectedEvent && (
            <motion.div
              key="view-detail"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="w-full max-w-[1440px] mx-auto px-4 sm:px-8 pb-24"
            >
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
                <section className="lg:col-span-7 flex flex-col gap-5">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveView("eksplorasi")}
                      className="liquid-glass-island px-3.5 py-1.5 rounded-full inline-flex items-center gap-2 text-xs font-bold text-slate-800 hover:text-unperba-deep"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>Kembali ke Eksplorasi</span>
                      <span className="text-slate-300">•</span>
                      <span className="text-unperba-emerald">
                        {selectedEvent.organizer_name}
                      </span>
                    </button>

                    <div className="liquid-glass-island font-mono text-[11px] text-slate-700 px-3 py-1 rounded-full">
                      STATUS:{" "}
                      <strong className="uppercase text-slate-950">
                        {selectedEvent.status}
                      </strong>
                    </div>
                  </div>

                  <div className="liquid-glass-card rounded-[26px] overflow-hidden">
                    {/* Event Detail Cover Banner */}
                    <div className="relative h-52 sm:h-60 w-full bg-unperba-pine">
                      <img
                        src={
                          selectedEvent.banner_image ||
                          "/uploads/banners/event-techfest-2026.svg"
                        }
                        alt={selectedEvent.title}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-transparent" />
                      <div className="absolute bottom-4 left-6 right-6 flex flex-wrap items-center gap-2">
                        <span className="px-3 py-1 rounded-full bg-unperba-mint/95 text-unperba-deep text-xs font-bold uppercase">
                          {selectedEvent.type} • {selectedEvent.location}
                        </span>
                        <span className="px-3 py-1 rounded-full bg-white/90 text-slate-800 text-xs font-semibold">
                          {selectedEvent.target === "khusus_unperba"
                            ? "Khusus Mahasiswa Aktif UNPERBA"
                            : "Terbuka untuk Mahasiswa UNPERBA & Umum"}
                        </span>
                      </div>
                    </div>

                    <div className="p-6 sm:p-8 space-y-6">
                      <div>
                        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 leading-tight mb-3">
                          {selectedEvent.title}
                        </h1>
                        <p className="text-slate-700 text-sm leading-relaxed">
                          {selectedEvent.description}
                        </p>
                      </div>

                      <div className="bg-white/75 border border-white rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-unperba-mint text-unperba-deep flex items-center justify-center font-mono font-bold text-xs">
                            TGL
                          </div>
                          <div>
                            <div className="text-[10px] font-mono uppercase text-slate-500 font-bold">
                              JADWAL ACARA
                            </div>
                            <div className="text-xs font-bold text-slate-900">
                              {new Date(
                                selectedEvent.start_date
                              ).toLocaleDateString("id-ID", {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                              })}
                            </div>
                          </div>
                        </div>

                        <div className="sm:pl-4 pt-3 sm:pt-0 flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-800 flex items-center justify-center font-mono font-bold text-xs">
                            24J
                          </div>
                          <div>
                            <div className="text-[10px] font-mono uppercase text-slate-500 font-bold">
                              BATAS PEMBAYARAN
                            </div>
                            <div className="text-xs font-bold text-slate-900">
                              24 Jam Setelah Daftar
                            </div>
                          </div>
                        </div>

                        <div className="sm:pl-4 pt-3 sm:pt-0 flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center font-mono font-bold text-xs">
                            CERT
                          </div>
                          <div>
                            <div className="text-[10px] font-mono uppercase text-slate-500 font-bold">
                              E-SERTIFIKAT
                            </div>
                            <div className="text-xs font-bold text-slate-900 uppercase">
                              Google Drive ({selectedEvent.cert_type})
                            </div>
                          </div>
                        </div>
                      </div>

                      <div>
                        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 font-mono mb-3">
                          Benefit & Fasilitas Peserta
                        </h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {selectedEvent.benefits
                            .split("\n")
                            .filter(Boolean)
                            .map((ben, idx) => (
                              <div
                                key={idx}
                                className="p-3.5 rounded-2xl bg-white/75 border border-white flex items-start gap-3"
                              >
                                <div className="w-7 h-7 rounded-xl bg-unperba-mint text-unperba-deep font-tabular font-bold text-xs flex items-center justify-center shrink-0">
                                  0{idx + 1}
                                </div>
                                <div className="text-xs font-bold text-slate-800 pt-1">
                                  {ben}
                                </div>
                              </div>
                            ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </section>

                {/* RIGHT STAGE (5 COLS) — PERFORATED BOARDING-PASS CHECKOUT (Prism Liquid Glass) */}
                <section className="lg:col-span-5">
                  <LiquidGlass
                    material="prism"
                    refract
                    interactive
                    bezelWidth={22}
                    strength={16}
                    radius={26}
                    className="rounded-[26px] overflow-hidden"
                  >
                    <div className="p-6 space-y-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <span className="text-[10px] font-bold uppercase text-unperba-emerald">
                            Form Pendaftaran Peserta
                          </span>
                          <h3 className="text-lg font-extrabold text-slate-900">
                            Reservasi Tiket Acara
                          </h3>
                        </div>
                        <span className="px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 font-tabular text-[11px] font-bold text-amber-800 flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          <span>Batas Bayar 24 Jam</span>
                        </span>
                      </div>

                      {selectedEvent.target === "khusus_unperba" &&
                        user.user_type !== "mahasiswa_unperba" && (
                          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 flex items-start gap-2">
                            <Lock className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                            <div>
                              <strong>Event Khusus Mahasiswa UNPERBA:</strong>{" "}
                              Kegiatan internal ini hanya dapat diikuti oleh
                              akun berstatus Mahasiswa Aktif Universitas Perwira
                              Purbalingga.
                            </div>
                          </div>
                        )}

                      <div className="space-y-2">
                        <label className="text-xs font-bold text-slate-800">
                          Pilih Kategori Tiket
                        </label>
                        {selectedEvent.ticket_categories.map((tc) => {
                          const active = selectedCategoryId === tc.id;
                          return (
                            <div
                              key={tc.id}
                              onClick={() => setSelectedCategoryId(tc.id)}
                              className={`p-3.5 rounded-2xl border cursor-pointer transition-all flex items-center justify-between ${
                                active
                                  ? "bg-white border-unperba-emerald shadow-sm"
                                  : "bg-white/65 hover:bg-white/90 border-white"
                              }`}
                            >
                              <div>
                                <div className="text-xs font-extrabold text-slate-900">
                                  {tc.name}
                                </div>
                                <div className="font-tabular text-[11px] text-slate-500 mt-0.5">
                                  Sisa Kuota:{" "}
                                  <strong
                                    className={
                                      tc.remaining_quota <= 1
                                        ? "text-amber-700"
                                        : "text-unperba-emerald"
                                    }
                                  >
                                    {tc.remaining_quota} / {tc.quota}
                                  </strong>
                                </div>
                              </div>
                              <div className="font-tabular text-sm font-extrabold text-unperba-deep">
                                {Number(tc.price) === 0
                                  ? "GRATIS"
                                  : `Rp ${Number(tc.price).toLocaleString(
                                      "id-ID"
                                    )}`}
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      <div className="p-3.5 rounded-2xl glass-well space-y-2">
                        <label className="glass-label">
                          Nama Lengkap untuk Dicetak di Sertifikat
                        </label>
                        <input
                          type="text"
                          value={certNameInput}
                          onChange={(e) => setCertNameInput(e.target.value)}
                          className="w-full h-10 px-3 text-xs font-bold rounded-xl glass-input"
                          placeholder="Masukkan nama lengkap beserta gelar jika ada"
                        />
                        <div className="font-mono text-[11px] text-slate-600">
                          {user.nim
                            ? `NIM: ${user.nim} • Prodi: ${user.study_program_name}`
                            : `Instansi: ${user.institution}`}
                        </div>
                      </div>
                    </div>

                    {/* Horizontal Perforated Divider */}
                    <div className="relative h-6 flex items-center justify-center my-1">
                      <span className="absolute -left-3 w-6 h-6 ticket-notch rounded-full shadow-inner border border-slate-300/70 z-10" />
                      <div className="w-full mx-6 border-t-2 border-dashed border-slate-300" />
                      <span className="absolute -right-3 w-6 h-6 ticket-notch rounded-full shadow-inner border border-slate-300/70 z-10" />
                    </div>

                    <div className="p-6 pt-3 space-y-4">
                      {selectedEvent.payment_methods.length > 0 ? (
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-slate-800">
                              Informasi Pembayaran Manual
                            </span>
                            <div className="bg-slate-200/70 p-0.5 rounded-lg flex items-center border border-white text-[11px] font-bold">
                              <button
                                type="button"
                                onClick={() => setCheckoutPayTab("transfer")}
                                className={`px-2.5 py-1 rounded-md ${
                                  checkoutPayTab === "transfer"
                                    ? "bg-white text-unperba-deep shadow-2xs"
                                    : "text-slate-600"
                                }`}
                              >
                                Transfer
                              </button>
                              <button
                                type="button"
                                onClick={() => setCheckoutPayTab("qris")}
                                className={`px-2.5 py-1 rounded-md ${
                                  checkoutPayTab === "qris"
                                    ? "bg-white text-unperba-deep shadow-2xs"
                                    : "text-slate-600"
                                }`}
                              >
                                QRIS
                              </button>
                            </div>
                          </div>

                          {checkoutPayTab === "transfer" ? (
                            <div className="space-y-2">
                              {selectedEvent.payment_methods
                                .filter((m) => m.method_type === "transfer")
                                .map((pm) => (
                                  <div
                                    key={pm.id}
                                    className="p-3 rounded-xl bg-white/85 border border-white flex items-center justify-between"
                                  >
                                    <div>
                                      <div className="text-xs font-extrabold text-slate-900">
                                        {pm.provider_name} •{" "}
                                        <span className="font-tabular text-unperba-emerald">
                                          {pm.account_number}
                                        </span>
                                      </div>
                                      <div className="text-[11px] text-slate-500">
                                        a.n. {pm.account_name}
                                      </div>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        navigator.clipboard.writeText(
                                          pm.account_number || ""
                                        );
                                        setCopiedRek(pm.account_number || "");
                                        setTimeout(
                                          () => setCopiedRek(null),
                                          1500
                                        );
                                      }}
                                      className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-unperba-mint text-[11px] font-bold text-unperba-deep flex items-center gap-1"
                                    >
                                      {copiedRek === pm.account_number ? (
                                        <Check className="w-3 h-3" />
                                      ) : (
                                        <Copy className="w-3 h-3" />
                                      )}
                                      <span>Salin</span>
                                    </button>
                                  </div>
                                ))}
                            </div>
                          ) : (
                            <div className="p-3 rounded-xl bg-white/85 border border-white text-center">
                              <button
                                type="button"
                                onClick={() =>
                                  setLightboxImg({
                                    src:
                                      selectedEvent.payment_methods.find(
                                        (m) => m.method_type === "qris"
                                      )?.qris_image ||
                                      "/uploads/qris/qris-hmif.svg",
                                    title: `QRIS Resmi — ${selectedEvent.organizer_name}`,
                                  })
                                }
                                className="group inline-flex flex-col items-center"
                              >
                                <img
                                  src={
                                    selectedEvent.payment_methods.find(
                                      (m) => m.method_type === "qris"
                                    )?.qris_image ||
                                    "/uploads/qris/qris-hmif.svg"
                                  }
                                  alt="QRIS Panitia"
                                  className="w-40 h-40 object-contain rounded-xl"
                                />
                                <span className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-bold text-unperba-emerald">
                                  <ZoomIn className="w-3.5 h-3.5" />
                                  Klik gambar untuk perbesar QRIS
                                </span>
                              </button>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="p-3 rounded-xl bg-unperba-mint/70 border border-unperba-border text-xs font-bold text-unperba-deep">
                          Acara Gratis — Tiket & Tautan Grup WhatsApp langsung
                          aktif setelah pendaftaran dikonfirmasi.
                        </div>
                      )}

                      <button
                        type="button"
                        disabled={
                          registering || selectedEvent.status !== "published"
                        }
                        onClick={() => setRegisterConfirmOpen(true)}
                        className="w-full py-3.5 px-4 rounded-xl specular-emerald-btn text-white text-xs font-bold uppercase tracking-wide flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                      >
                        <QrCode className="w-4 h-4" />
                        <span>
                          {selectedEvent.status !== "published"
                            ? `Pendaftaran Ditutup (${selectedEvent.status})`
                            : "Daftar Event Sekarang →"}
                        </span>
                      </button>
                    </div>
                  </LiquidGlass>
                </section>
              </div>
            </motion.div>
          )}

          {/* VIEW 3 & 4: TIKET SAYA & SERTIFIKAT SAYA */}
          {(activeView === "tiket-saya" || activeView === "sertifikat") && (
            <motion.div
              key={`view-${activeView}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            >
              <BoardingPassStudio
                registrations={registrations}
                initialFilter={
                  activeView === "sertifikat" ? "ready_cert" : "all"
                }
                onRefresh={loadAllData}
                onNotify={showToast}
              />
            </motion.div>
          )}
      </main>

      {/* CONFIRM DIALOG: LOGOUT PESERTA */}
      <ConfirmDialog
        open={logoutConfirmOpen}
        variant="danger"
        title="Keluar dari Akun Anda?"
        description="Apakah Anda yakin ingin mengakhiri sesi saat ini? Anda dapat masuk kembali kapan saja menggunakan email dan kata sandi Anda."
        confirmLabel="Ya, Keluar"
        onConfirm={executeLogout}
        onCancel={() => setLogoutConfirmOpen(false)}
      />

      {/* CONFIRM DIALOG: DAFTAR EVENT */}
      <ConfirmDialog
        open={registerConfirmOpen}
        variant="confirm"
        title="Konfirmasi Pendaftaran Event?"
        description={
          Number(selectedCategoryObj?.price || 0) > 0
            ? "Kuota tiket akan dikunci untuk Anda selama 24 jam. Pastikan nama cetak sertifikat sudah benar dan segera unggah bukti pembayaran di menu Tiket Saya."
            : "Tiket gratis Anda akan langsung aktif beserta tautan Grup WhatsApp peserta. Pastikan ejaan nama sertifikat sudah sesuai."
        }
        details={
          selectedEvent && selectedCategoryObj
            ? [
                { label: "Event", value: selectedEvent.title },
                { label: "Kategori Tiket", value: selectedCategoryObj.name },
                {
                  label: "Biaya",
                  value:
                    Number(selectedCategoryObj.price) === 0
                      ? "Gratis (Rp 0)"
                      : `Rp ${Number(selectedCategoryObj.price).toLocaleString(
                          "id-ID"
                        )}`,
                },
                {
                  label: "Nama Sertifikat",
                  value: certNameInput || user.name,
                },
              ]
            : undefined
        }
        confirmLabel="Ya, Daftar Sekarang"
        loading={registering}
        onConfirm={executeRegisterTicket}
        onCancel={() => setRegisterConfirmOpen(false)}
      />

      {/* IMAGE LIGHTBOX FOR CHECKOUT QRIS */}
      <ImageLightbox
        src={lightboxImg?.src || null}
        title={lightboxImg?.title}
        onClose={() => setLightboxImg(null)}
      />

      {/* MODAL EDIT PROFIL PESERTA */}
      <AnimatePresence>
        {profileModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.form
              onSubmit={handleSaveProfile}
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-md rounded-[26px] liquid-glass-island p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <div>
                  <span className="font-mono text-[10px] font-bold uppercase text-unperba-emerald">
                    Profil Peserta
                  </span>
                  <h3 className="text-lg font-extrabold text-slate-900">
                    Perbarui Identitas Akun
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setProfileModalOpen(false)}
                  className="p-1.5 rounded-full hover:bg-slate-200/60 text-slate-500"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-3.5 rounded-2xl glass-well space-y-3">
                <div>
                  <label className="glass-label">Nama Lengkap</label>
                  <input
                    type="text"
                    required
                    value={profName}
                    onChange={(e) => setProfName(e.target.value)}
                    className="w-full h-10 px-3 text-xs font-semibold rounded-xl glass-input"
                  />
                </div>

                {user.user_type === "mahasiswa_unperba" ? (
                  <div>
                    <label className="glass-label">
                      Program Studi (NIM: {user.nim})
                    </label>
                    <select
                      value={profProdiId}
                      onChange={(e) => setProfProdiId(Number(e.target.value))}
                      className="w-full h-10 px-3 text-xs font-semibold rounded-xl glass-input"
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
                    <label className="glass-label">Asal Instansi</label>
                    <input
                      type="text"
                      required
                      value={profInst}
                      onChange={(e) => setProfInst(e.target.value)}
                      className="w-full h-10 px-3 text-xs font-semibold rounded-xl glass-input"
                    />
                  </div>
                )}

                <div>
                  <label className="glass-label">Nomor WhatsApp</label>
                  <input
                    type="text"
                    required
                    value={profWa}
                    onChange={(e) => setProfWa(e.target.value)}
                    className="w-full h-10 px-3 font-tabular text-xs font-semibold rounded-xl glass-input"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl specular-emerald-btn text-white text-xs font-bold"
                >
                  Simpan Perubahan
                </button>
                <button
                  type="button"
                  onClick={() => setProfileModalOpen(false)}
                  className="py-2.5 px-4 rounded-xl bg-white/80 text-slate-700 text-xs font-bold border border-slate-200"
                >
                  Batal
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Authentic Official Campus Footer */}
      <footer className="w-full max-w-[1440px] mx-auto py-6 px-4 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-slate-500 border-t border-slate-300/50">
        <div className="flex items-center gap-2.5">
          <img
            src="/images/logo-unperba.png"
            alt="UNPERBA"
            className="w-5 h-5 object-contain"
          />
          <span className="font-bold text-slate-800">
            © 2026 Universitas Perwira Purbalingga (UNPERBA)
          </span>
        </div>
        <div className="font-medium text-slate-500">
          Portal Resmi Kegiatan & E-Sertifikat Kampus • Jl. S. Parman No. 53,
          Purbalingga
        </div>
      </footer>
    </div>
  );
}
