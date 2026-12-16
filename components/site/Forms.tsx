"use client";
import { useState } from "react";
import type { PublicSite } from "@/lib/types";
import { PLAYBOOKS } from "@/lib/playbooks";
import { THEMES } from "./theme";
import type { StyleId } from "@/lib/types";

type Status = { kind: "idle" | "sending" | "ok" | "err"; msg?: string };

async function post(slug: string, body: Record<string, unknown>): Promise<Status> {
  try {
    const r = await fetch(`/api/public/sites/${slug}/submit`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    return r.ok ? { kind: "ok" } : { kind: "err", msg: j.error || "Something went wrong." };
  } catch {
    return { kind: "err", msg: "Network error." };
  }
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block text-sm"><span className="mb-1 block font-medium opacity-80">{label}</span>{children}</label>;
}

export function RequestForm({ site, style, preview, quote, memberSlug }: { site: PublicSite; style: StyleId; preview?: boolean; quote?: boolean; memberSlug?: string }) {
  const pb = PLAYBOOKS[site.industry];
  const th = THEMES[style];
  const [st, setSt] = useState<Status>({ kind: "idle" });
  const mode = quote ? "quote" : pb.bookingMode;
  const input = `w-full rounded-md border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--accent)] ${th.input}`;
  if (st.kind === "ok")
    return (
      <div className={`rounded-xl border ${th.border} ${th.card} p-6`}>
        <p className="text-lg font-semibold">Got it, thank you!</p>
        <p className={`mt-1 text-sm ${th.muted}`}>{site.businessName} will reach out to confirm. Need it sooner? Call {site.phone}.</p>
      </div>
    );
  return (
    <form
      className={`grid gap-3 rounded-xl border ${th.border} ${th.card} p-5 sm:grid-cols-2`}
      onSubmit={async (e) => {
        e.preventDefault();
        if (preview) return setSt({ kind: "err", msg: "Preview only: the form works on the live page." });
        const fd = Object.fromEntries(new FormData(e.currentTarget).entries());
        setSt({ kind: "sending" });
        setSt(await post(site.slug, { type: "request", ...fd }));
      }}
    >
      <input type="text" name="website" className="hidden" tabIndex={-1} autoComplete="off" />
      <Field label="Your name"><input required name="name" className={input} placeholder="First and last" /></Field>
      <Field label="Phone"><input required name="phone" type="tel" className={input} placeholder="(818) 555-0123" /></Field>
      {mode !== "reservation" && site.services.length > 0 && (
        <Field label={mode === "quote" ? "What do you need?" : "Service"}>
          <select name="service" className={input} defaultValue="">
            <option value="">Choose…</option>
            {site.services.map((s) => <option key={s.id}>{s.name}</option>)}
          </select>
        </Field>
      )}
      {mode === "appointment" && site.team.length > 0 && (
        <Field label={pb.teamLabel ? pb.teamLabel.replace(/s$/, "") : "With"}>
          <select name="member" className={input} defaultValue={site.team.find((t) => t.slug === memberSlug)?.name || ""}>
            <option value="">No preference</option>
            {site.team.map((t) => <option key={t.slug}>{t.name}</option>)}
          </select>
        </Field>
      )}
      {mode === "reservation" && <Field label="Party size"><input name="partySize" className={input} placeholder="2" /></Field>}
      <Field label={mode === "quote" ? "Best time to call / visit" : "Preferred day & time"}>
        <input name="preferred" className={input} placeholder={mode === "quote" ? "Weekday mornings" : "Sat around 11am"} />
      </Field>
      {mode === "quote" && <Field label="Photo link (optional)"><input name="photoUrl" className={input} placeholder="https://… photo of the problem" /></Field>}
      <div className="sm:col-span-2"><Field label={mode === "quote" ? "Describe the job" : "Anything else?"}><textarea name="message" rows={3} className={input} /></Field></div>
      <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
        <button disabled={st.kind === "sending"} className="rounded-md bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60">
          {st.kind === "sending" ? "Sending…" : mode === "quote" ? "Request free quote" : mode === "reservation" ? "Request reservation" : "Request appointment"}
        </button>
        {st.kind === "err" && <span className="text-sm text-red-400">{st.msg}</span>}
      </div>
    </form>
  );
}

export function ReviewForm({ site, style, preview }: { site: PublicSite; style: StyleId; preview?: boolean }) {
  const th = THEMES[style];
  const [open, setOpen] = useState(false);
  const [st, setSt] = useState<Status>({ kind: "idle" });
  const input = `w-full rounded-md border px-3 py-2 text-sm ${th.input}`;
  if (st.kind === "ok") return <p className={`text-sm ${th.muted}`}>Thanks! Your review will appear once the shop approves it.</p>;
  if (!open) return <button onClick={() => setOpen(true)} className="text-sm font-semibold text-[var(--accent)] underline-offset-4 hover:underline">Leave a review →</button>;
  return (
    <form
      className={`mt-2 grid max-w-xl gap-2 rounded-xl border ${th.border} ${th.card} p-4`}
      onSubmit={async (e) => {
        e.preventDefault();
        if (preview) return setSt({ kind: "err", msg: "Preview only." });
        const fd = Object.fromEntries(new FormData(e.currentTarget).entries());
        setSt({ kind: "sending" });
        setSt(await post(site.slug, { type: "review", ...fd }));
      }}
    >
      <input type="text" name="website" className="hidden" tabIndex={-1} autoComplete="off" />
      <div className="grid grid-cols-3 gap-2">
        <input name="author" placeholder="Your first name" className={`${input} col-span-2`} />
        <select name="rating" defaultValue="5" className={input}>{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} ★</option>)}</select>
      </div>
      <textarea name="text" required rows={3} placeholder="How was it?" className={input} />
      <div className="flex items-center gap-3">
        <button className="rounded-md bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-white">Submit review</button>
        {st.kind === "err" && <span className="text-sm text-red-400">{st.msg}</span>}
      </div>
    </form>
  );
}

export function PhotoForm({ site, style, preview }: { site: PublicSite; style: StyleId; preview?: boolean }) {
  const th = THEMES[style];
  const [st, setSt] = useState<Status>({ kind: "idle" });
  const input = `w-full rounded-md border px-3 py-2 text-sm ${th.input}`;
  if (st.kind === "ok") return <p className={`text-sm ${th.muted}`}>Thanks! The shop will approve your photo shortly.</p>;
  return (
    <form
      className={`grid gap-2 rounded-xl border ${th.border} ${th.card} p-4 sm:grid-cols-[1fr_1fr_auto]`}
      onSubmit={async (e) => {
        e.preventDefault();
        if (preview) return setSt({ kind: "err", msg: "Preview only." });
        const fd = Object.fromEntries(new FormData(e.currentTarget).entries());
        setSt({ kind: "sending" });
        setSt(await post(site.slug, { type: "photo", ...fd }));
      }}
    >
      <input type="text" name="website" className="hidden" tabIndex={-1} autoComplete="off" />
      <input name="url" required placeholder="Link to your photo (https://…)" className={input} />
      <input name="caption" placeholder="Caption (optional)" className={input} />
      <button className="rounded-md bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-white">Share photo</button>
      {st.kind === "err" && <span className="text-sm text-red-400 sm:col-span-3">{st.msg}</span>}
    </form>
  );
}

export function CopyHandle({ value }: { value: string }) {
  const [done, setDone] = useState(false);
  return (
    <button type="button" className="ml-2 rounded border border-current px-2 py-0.5 text-xs opacity-80 hover:opacity-100"
      onClick={async () => { try { await navigator.clipboard.writeText(value); } catch { window.prompt("Copy:", value); } setDone(true); setTimeout(() => setDone(false), 1500); }}>
      {done ? "Copied ✓" : "Copy"}
    </button>
  );
}
