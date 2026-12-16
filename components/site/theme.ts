import type { StyleId } from "@/lib/types";

export interface Theme { page: string; card: string; muted: string; border: string; heading: string; nav: string; input: string; heroOverlay: string; dark: boolean }

export const THEMES: Record<StyleId, Theme> = {
  luxe: {
    page: "bg-neutral-950 text-neutral-100", card: "bg-neutral-900", muted: "text-neutral-400", border: "border-neutral-800",
    heading: "font-serif tracking-tight", nav: "bg-neutral-950/85 border-neutral-800", input: "bg-neutral-900 border-neutral-700 text-neutral-100 placeholder:text-neutral-500",
    heroOverlay: "bg-gradient-to-t from-neutral-950 via-neutral-950/70 to-neutral-950/30", dark: true,
  },
  bold: {
    page: "bg-zinc-950 text-zinc-100", card: "bg-zinc-900", muted: "text-zinc-400", border: "border-zinc-800",
    heading: "uppercase font-black tracking-tight", nav: "bg-zinc-950/85 border-zinc-800", input: "bg-zinc-900 border-zinc-700 text-zinc-100 placeholder:text-zinc-500",
    heroOverlay: "bg-gradient-to-r from-zinc-950 via-zinc-950/80 to-zinc-950/20", dark: true,
  },
  clean: {
    page: "bg-white text-slate-900", card: "bg-slate-50", muted: "text-slate-500", border: "border-slate-200",
    heading: "font-semibold tracking-tight", nav: "bg-white/85 border-slate-200", input: "bg-white border-slate-300 text-slate-900 placeholder:text-slate-400",
    heroOverlay: "bg-gradient-to-t from-black/75 via-black/45 to-black/20", dark: false,
  },
};
