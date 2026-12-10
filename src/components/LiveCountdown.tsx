"use client";

import React, { useEffect, useState } from "react";

interface LiveCountdownProps {
  deadline: string | null;
  className?: string;
}

function formatRemaining(deadline: string | null): string {
  if (!deadline) return "--:--:--";
  const target = new Date(deadline).getTime();
  const now = Date.now();
  const diff = target - now;
  if (Number.isNaN(target) || diff <= 0) return "Kedaluwarsa";

  const totalSec = Math.floor(diff / 1000);
  const hours = Math.floor(totalSec / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
}

export default function LiveCountdown({
  deadline,
  className = "",
}: LiveCountdownProps) {
  const [text, setText] = useState<string>(() => formatRemaining(deadline));

  useEffect(() => {
    setText(formatRemaining(deadline));
    const timer = setInterval(() => {
      setText(formatRemaining(deadline));
    }, 1000);
    return () => clearInterval(timer);
  }, [deadline]);

  return <span className={`font-tabular ${className}`}>{text}</span>;
}
