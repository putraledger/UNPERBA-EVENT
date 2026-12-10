"use client";

import React, { useEffect, useState } from "react";
import { Sun, MoonStars as Moon, Mountains as Mountain, Stack as Layers } from "@phosphor-icons/react";
import LiquidGlass from "./LiquidGlass";

export default function ThemeToggle() {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [backdrop, setBackdrop] = useState<"wallpaper" | "clean">("wallpaper");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const savedTheme = localStorage.getItem("unperba_theme") as
      | "light"
      | "dark"
      | null;
    const savedBackdrop = localStorage.getItem("unperba_backdrop") as
      | "wallpaper"
      | "clean"
      | null;

    const initialTheme = savedTheme === "dark" ? "dark" : "light";
    const initialBackdrop = savedBackdrop === "clean" ? "clean" : "wallpaper";

    setTheme(initialTheme);
    setBackdrop(initialBackdrop);
    document.documentElement.setAttribute("data-theme", initialTheme);
    document.documentElement.setAttribute("data-backdrop", initialBackdrop);
  }, []);

  function toggleTheme() {
    const next = theme === "light" ? "dark" : "light";
    setTheme(next);
    localStorage.setItem("unperba_theme", next);
    document.documentElement.setAttribute("data-theme", next);
  }

  function toggleBackdrop() {
    const next = backdrop === "wallpaper" ? "clean" : "wallpaper";
    setBackdrop(next);
    localStorage.setItem("unperba_backdrop", next);
    document.documentElement.setAttribute("data-backdrop", next);
  }

  if (!mounted) {
    return (
      <div className="w-40 h-8 rounded-full liquid-glass-island opacity-60" />
    );
  }

  return (
    <LiquidGlass
      material="clear"
      refract={false}
      interactive
      radius={999}
      className="p-1 rounded-full select-none"
      contentClassName="flex items-center gap-1"
    >
      {/* Backdrop Switch: Lanskap vs Polos */}
      <button
        type="button"
        onClick={toggleBackdrop}
        title={
          backdrop === "wallpaper"
            ? "Latar Lanskap aktif — klik untuk beralih ke latar Polos Minimalis"
            : "Latar Polos aktif — klik untuk beralih ke latar Lanskap Pegunungan"
        }
        className={`px-2.5 py-1 rounded-full flex items-center gap-1.5 text-[11px] font-bold transition-all cursor-pointer ${
          backdrop === "wallpaper"
            ? "bg-white/80 text-unperba-deep shadow-2xs"
            : "text-slate-700 hover:bg-white/50"
        }`}
      >
        {backdrop === "wallpaper" ? (
          <>
            <Mountain className="w-3.5 h-3.5 text-unperba-emerald" />
            <span>Lanskap</span>
          </>
        ) : (
          <>
            <Layers className="w-3.5 h-3.5 text-slate-500" />
            <span>Polos</span>
          </>
        )}
      </button>

      <span className="w-px h-3.5 bg-slate-400/35" />

      {/* Theme Switch: Terang vs Gelap */}
      <button
        type="button"
        onClick={toggleTheme}
        title={
          theme === "light"
            ? "Beralih ke Mode Gelap"
            : "Beralih ke Mode Terang"
        }
        className="px-2.5 py-1 rounded-full flex items-center gap-1.5 text-[11px] font-bold transition-all hover:bg-white/50 cursor-pointer"
      >
        {theme === "light" ? (
          <>
            <Moon className="w-3.5 h-3.5 text-unperba-emerald" />
            <span className="text-slate-800">Gelap</span>
          </>
        ) : (
          <>
            <Sun className="w-3.5 h-3.5 text-amber-400" />
            <span className="text-zinc-100">Terang</span>
          </>
        )}
      </button>
    </LiquidGlass>
  );
}
