"use client";

import React, { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Warning as AlertTriangle,
  ShieldWarning as ShieldAlert,
  CheckCircle as CheckCircle2,
  X,
} from "@phosphor-icons/react";

export interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  details?: Array<{ label: string; value: string }>;
  variant?: "confirm" | "warning" | "danger";
  confirmLabel?: string;
  cancelLabel?: string;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmDialog({
  open,
  title,
  description,
  details,
  variant = "confirm",
  confirmLabel = "Ya, Lanjutkan",
  cancelLabel = "Batal",
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !loading) onCancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, loading, onCancel]);

  const iconConfig = {
    confirm: {
      Icon: CheckCircle2,
      bg: "bg-unperba-mint text-unperba-deep border-unperba-border",
      btn: "specular-emerald-btn text-white",
    },
    warning: {
      Icon: AlertTriangle,
      bg: "bg-amber-100 text-amber-800 border-amber-200",
      btn: "bg-amber-600 hover:bg-amber-700 text-white shadow-md",
    },
    danger: {
      Icon: ShieldAlert,
      bg: "bg-red-100 text-red-700 border-red-200",
      btn: "bg-red-600 hover:bg-red-700 text-white shadow-md",
    },
  }[variant];

  const Icon = iconConfig.Icon;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[80] bg-slate-950/45 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => !loading && onCancel()}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            transition={{ type: "spring", stiffness: 420, damping: 30 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-[26px] liquid-glass-island p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div
                  className={`w-11 h-11 rounded-2xl border flex items-center justify-center shrink-0 ${iconConfig.bg}`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 leading-snug">
                    {title}
                  </h3>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    {description}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={loading}
                onClick={onCancel}
                className="p-1.5 rounded-full hover:bg-slate-200/70 text-slate-500 transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {details && details.length > 0 && (
              <div className="p-3.5 rounded-2xl bg-white/80 border border-white space-y-1.5 text-xs">
                {details.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between gap-3"
                  >
                    <span className="text-slate-500">{item.label}</span>
                    <span className="font-bold text-slate-900 text-right">
                      {item.value}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div className="flex items-center gap-2.5 pt-2">
              <button
                type="button"
                disabled={loading}
                onClick={onCancel}
                className="flex-1 py-2.5 px-4 rounded-xl bg-white/80 hover:bg-white border border-slate-200/80 text-slate-700 text-xs font-bold transition-colors disabled:opacity-50"
              >
                {cancelLabel}
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={onConfirm}
                className={`flex-1 py-2.5 px-4 rounded-xl text-xs font-bold transition-all disabled:opacity-50 ${iconConfig.btn}`}
              >
                {loading ? "Memproses..." : confirmLabel}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
