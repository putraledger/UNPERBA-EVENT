"use client";

import React, { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, MagnifyingGlassPlus as ZoomIn } from "@phosphor-icons/react";

interface ImageLightboxProps {
  src: string | null;
  title?: string;
  onClose: () => void;
}

export default function ImageLightbox({
  src,
  title,
  onClose,
}: ImageLightboxProps) {
  useEffect(() => {
    if (!src) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [src, onClose]);

  return (
    <AnimatePresence>
      {src && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-[90] bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-4 sm:p-8"
        >
          <motion.div
            initial={{ scale: 0.92, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.92, opacity: 0 }}
            transition={{ type: "spring", stiffness: 360, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-3xl w-full rounded-[28px] liquid-glass-island p-3 sm:p-4 shadow-2xl"
          >
            <div className="flex items-center justify-between px-2 pb-2.5">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                <ZoomIn className="w-4 h-4 text-unperba-emerald" />
                <span>{title || "Pratinjau Dokumen"}</span>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-full bg-white/80 hover:bg-white text-slate-700 border border-slate-200 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="rounded-2xl overflow-hidden bg-slate-950/95 flex items-center justify-center max-h-[76vh]">
              <img
                src={src}
                alt={title || "Pratinjau Gambar"}
                className="max-h-[75vh] w-auto object-contain"
              />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
