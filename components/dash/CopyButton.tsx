"use client";
import { useState } from "react";

export default function CopyButton({ text, label = "Copy", absolute, className }: { text: string; label?: string; absolute?: boolean; className?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className={className || "rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium hover:bg-slate-50"}
      onClick={async () => {
        const base = process.env.NEXT_PUBLIC_SITE_URL || window.location.origin;
        const value = absolute ? `${base.replace(/\/$/, "")}${text}` : text;
        try { await navigator.clipboard.writeText(value); } catch { window.prompt("Copy this:", value); }
        setDone(true); setTimeout(() => setDone(false), 1500);
      }}
    >
      {done ? "Copied ✓" : label}
    </button>
  );
}
