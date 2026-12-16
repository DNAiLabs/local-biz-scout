"use client";
import { useEffect, useState } from "react";
import type { StyleId } from "@/lib/types";
import { THEMES } from "./theme";
import { PunchCardVisual } from "./Sections";

type Card = { punches: number; pending: number; needed: number; reward: string; message?: string };

export default function CheckinCard({ slug, style, needed, reward, initialCode, sample }: { slug: string; style: StyleId; needed: number; reward: string; initialCode?: string; sample?: boolean }) {
  const th = THEMES[style];
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState(initialCode || "");
  const [card, setCard] = useState<Card | null>(null);
  const [err, setErr] = useState("");
  const [demo, setDemo] = useState(false);
  const [busy, setBusy] = useState(false);
  const key = `lbs-phone:${slug}`;

  useEffect(() => { const p = localStorage.getItem(key); if (p) setPhone(p); }, [key]);

  async function go(action: "checkin" | "status") {
    setBusy(true); setErr("");
    try {
      const r = await fetch(`/api/public/sites/${slug}/loyalty`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, phone, code: action === "checkin" ? code : undefined }) });
      const j = await r.json();
      if (j.demo) { setDemo(true); return; }
      if (!r.ok) { setErr(j.error || "Something went wrong"); return; }
      localStorage.setItem(key, phone);
      setCard(j);
    } catch { setErr("Network error"); } finally { setBusy(false); }
  }

  const input = `w-full rounded-md border px-3 py-3 text-lg outline-none focus:ring-2 focus:ring-[var(--accent)] ${th.input}`;
  const showCard = card || (demo || sample ? { punches: Math.min(7, needed - 1), pending: 0, needed, reward } : null);
  return (
    <div className={`mx-auto max-w-md rounded-3xl border ${th.border} ${th.card} p-6`}>
      {showCard && (
        <div className="mb-6">
          <div className="mb-3 flex items-baseline justify-between">
            <p className="text-4xl font-bold">{showCard.punches}<span className={`text-xl ${th.muted}`}>/{showCard.needed}</span></p>
            <p className={`text-sm ${th.muted}`}>{Math.max(showCard.needed - showCard.punches, 0)} to a {showCard.reward.toLowerCase()}</p>
          </div>
          <PunchCardVisual punches={showCard.punches} needed={showCard.needed} sample={!card} />
          {card?.pending ? <p className="mt-3 text-sm text-amber-500">{card.pending} check-in waiting for the shop to confirm.</p> : null}
          {card?.message && <p className="mt-3 font-semibold">{card.message}</p>}
          {(demo || (!card && sample)) && <p className="mt-3 rounded-md bg-amber-500/15 p-2 text-xs text-amber-500">Sample card. Real punch cards start when the shop signs up.</p>}
        </div>
      )}
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); go("checkin"); }}>
        <label className="block text-sm font-medium">Your phone number
          <input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" autoComplete="tel" placeholder="(818) 555-0123" className={`mt-1 ${input}`} required />
        </label>
        <label className="block text-sm font-medium">Counter code <span className={th.muted}>(ask at the front, or scan the QR)</span>
          <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="e.g. 4821" className={`mt-1 ${input} tracking-[0.3em]`} />
        </label>
        <button disabled={busy} className="w-full rounded-md bg-[var(--accent)] py-3 text-base font-semibold text-white disabled:opacity-60">{busy ? "…" : code ? "Check in (+1 punch)" : "Check in (shop confirms)"}</button>
        <button type="button" disabled={busy || !phone} onClick={() => go("status")} className={`w-full text-sm underline-offset-4 hover:underline ${th.muted}`}>Just show my card</button>
        {err && <p className="text-sm text-red-400">{err}</p>}
      </form>
      <p className={`mt-4 text-xs ${th.muted}`}>We only save your phone number to keep track of punches. One punch per visit.</p>
    </div>
  );
}
