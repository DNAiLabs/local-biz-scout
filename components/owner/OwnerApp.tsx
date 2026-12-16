"use client";
import { useCallback, useEffect, useState } from "react";
import type { BookingRequest, Service, Site, WeeklySchedule } from "@/lib/types";
import { PLAYBOOKS } from "@/lib/playbooks";
import { uid } from "@/lib/util";
import ScheduleEditor from "@/components/ui/ScheduleEditor";

type OwnerSite = Omit<Site, "pin">;
type Tab = "requests" | "photos" | "reviews" | "prices" | "team" | "hours" | "automations" | "deals" | "loyalty";

const card = "rounded-xl border border-slate-200 bg-white p-5";
const btn = "rounded-md bg-slate-900 px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-50";
const btnGhost = "rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium hover:bg-slate-50";
const input = "w-full rounded-md border border-slate-300 px-3 py-2 text-sm";

export default function OwnerApp({ slug }: { slug: string }) {
  const [pin, setPin] = useState("");
  const [site, setSite] = useState<OwnerSite | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState<Tab>("requests");
  const [flash, setFlash] = useState("");

  const call = useCallback(async (action: string, payload: Record<string, unknown> = {}, p = pin) => {
    setBusy(true); setErr("");
    try {
      const r = await fetch(`/api/public/sites/${slug}/owner`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pin: p, action, ...payload }) });
      const j = await r.json();
      if (!r.ok) { setErr(j.error || "Error"); return false; }
      setSite(j.site);
      if (action !== "load") { setFlash("Saved"); setTimeout(() => setFlash(""), 1500); }
      return true;
    } finally { setBusy(false); }
  }, [pin, slug]);

  useEffect(() => {
    const saved = sessionStorage.getItem(`pin:${slug}`);
    if (saved) { setPin(saved); call("load", {}, saved); }
  }, [slug]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!site)
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-100 p-6">
        <form className={`${card} w-full max-w-sm space-y-4`} onSubmit={async (e) => { e.preventDefault(); if (await call("load")) sessionStorage.setItem(`pin:${slug}`, pin); }}>
          <div><p className="text-xs font-semibold uppercase tracking-widest text-slate-500">Owner app</p><h1 className="text-2xl font-semibold">Sign in</h1></div>
          <input value={pin} onChange={(e) => setPin(e.target.value)} inputMode="numeric" placeholder="Shop PIN" className={input} autoFocus />
          <button className={`${btn} w-full py-2`} disabled={busy}>{busy ? "Checking…" : "Open"}</button>
          {err && <p className="text-sm text-red-600">{err}</p>}
          <p className="text-xs text-slate-500">Your PIN came with your website. Ask your web guy if you lost it.</p>
        </form>
      </div>
    );

  const pb = PLAYBOOKS[site.industry];
  const inbox = site.inbox || [];
  const pendingPhotos = site.gallery.filter((g) => g.status === "pending").length;
  const pendingReviews = site.reviews.filter((r) => r.status === "pending").length;
  const newReqs = inbox.filter((r) => r.status === "new").length;
  const tabs: [Tab, string, number?][] = [
    ["requests", pb.bookingMode === "quote" ? "Quote requests" : "Bookings", newReqs],
    ["photos", "Photos", pendingPhotos],
    ["reviews", "Reviews", pendingReviews],
    ["prices", site.industry === "restaurant" ? "Menu" : "Services & prices"],
    ...(site.team.length ? [["team", `${pb.teamLabel || "Team"} schedules`] as [Tab, string]] : []),
    ...(pb.allowed.includes("deals") ? [["deals", "Deals"] as [Tab, string]] : []),
    ...(site.features?.loyalty ? [["loyalty", "Punch cards", (site.members || []).filter((m) => m.pending > 0).length] as [Tab, string, number]] : []),
    ["hours", "Hours"],
    ["automations", "Auto-messages"],
  ];

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-5 py-4">
          <div><p className="text-xs font-semibold uppercase tracking-widest text-slate-500">Owner app</p><h1 className="text-xl font-semibold">{site.businessName}</h1></div>
          <div className="flex items-center gap-3 text-sm">
            {flash && <span className="text-emerald-600">{flash}</span>}
            <a href={`/p/${slug}`} className={btnGhost} target="_blank">View site ↗</a>
            <button className={btnGhost} onClick={() => { sessionStorage.removeItem(`pin:${slug}`); setSite(null); setPin(""); }}>Lock</button>
          </div>
        </div>
        <nav className="mx-auto flex max-w-5xl gap-1 overflow-x-auto px-5">
          {tabs.map(([id, label, n]) => (
            <button key={id} onClick={() => setTab(id)} className={`whitespace-nowrap border-b-2 px-3 py-2 text-sm font-medium ${tab === id ? "border-slate-900" : "border-transparent text-slate-500"}`}>
              {label}{n ? <span className="ml-1.5 rounded-full bg-red-500 px-1.5 text-xs text-white">{n}</span> : null}
            </button>
          ))}
        </nav>
      </header>
      <main className="mx-auto max-w-5xl space-y-4 px-5 py-6">
        {err && <p className="rounded-md bg-red-50 p-3 text-sm text-red-700">{err}</p>}
        {tab === "requests" && <Requests list={inbox} onStatus={(id, status) => call("requestStatus", { id, status })} />}
        {tab === "photos" && <Photos site={site} call={call} busy={busy} />}
        {tab === "reviews" && (
          <div className="space-y-3">
            {site.reviews.length === 0 && <p className={card}>No reviews yet.</p>}
            {site.reviews.map((r) => (
              <div key={r.id} className={`${card} flex items-start justify-between gap-4`}>
                <div><p className="text-sm font-semibold">{"★".repeat(r.rating)} <span className="font-normal text-slate-500">{r.author} · {r.source}{r.status === "pending" && " · waiting for approval"}</span></p><p className="mt-1 text-sm">{r.text}</p></div>
                <div className="flex shrink-0 gap-2">
                  <button className={btnGhost} onClick={() => call("reviewStatus", { id: r.id, status: r.status === "approved" ? "pending" : "approved" })}>{r.status === "approved" ? "Hide" : "Approve"}</button>
                  <button className={btnGhost} onClick={() => call("removeReview", { id: r.id })}>Delete</button>
                </div>
              </div>
            ))}
          </div>
        )}
        {tab === "prices" && <Prices services={site.services} onSave={(services) => call("services", { services })} busy={busy} />}
        {tab === "team" && site.team.map((m) => <TeamSchedule key={m.slug} name={m.name} value={m.schedule} onSave={(schedule) => call("teamSchedule", { member: m.slug, schedule })} />)}
        {tab === "deals" && <Deals deals={site.deals || []} onSave={(deals) => call("deals", { deals })} />}
        {tab === "loyalty" && (
          <div className={card}>
            <p className="mb-2 text-sm">Counter code: <b className="font-mono tracking-widest">{site.loyalty?.code || "not set (ask your web guy)"}</b> · {site.loyalty?.punchesNeeded} punches = {site.loyalty?.reward}</p>
            {(site.members || []).length === 0 ? <p className="text-sm text-slate-500">No check-ins yet.</p> : (
              <ul className="divide-y divide-slate-100 text-sm">
                {site.members!.map((m) => (
                  <li key={m.phone} className="flex flex-wrap items-center justify-between gap-2 py-2">
                    <span><b>{m.phone.replace(/(\d{3})(\d{3})(\d{4})/, "($1) $2-$3")}</b> {m.punches}/{site.loyalty.punchesNeeded}{m.pending > 0 && <span className="text-amber-600"> · {m.pending} to confirm</span>}</span>
                    <span className="flex gap-1">
                      {m.pending > 0 && <button className={btnGhost} onClick={() => call("loyalty", { loyaltyAction: "confirm", phone: m.phone })}>Confirm visit</button>}
                      {m.punches >= site.loyalty.punchesNeeded && <button className={btn} onClick={() => call("loyalty", { loyaltyAction: "redeem", phone: m.phone })}>Redeem reward</button>}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
        {tab === "hours" && <TeamSchedule name="Shop" value={site.hours} onSave={(hours) => call("hours", { hours })} />}
        {tab === "automations" && (
          <div className="space-y-4">
            <p className="rounded-md bg-amber-50 p-3 text-sm text-amber-800">Texts are <b>not sent yet</b> (first version). Turned-on messages are queued below so you can see exactly what customers would get.</p>
            {pb.automations.map((a) => (
              <label key={a.id} className={`${card} flex cursor-pointer items-start gap-3`}>
                <input type="checkbox" className="mt-1" checked={!!site.automations[a.id]} onChange={(e) => call("automation", { automation: a.id, enabled: e.target.checked })} />
                <div><p className="font-semibold">{a.name} <span className="text-xs font-normal text-slate-500">· {a.trigger} · {a.channel.toUpperCase()}</span></p><p className="mt-1 text-sm text-slate-600">&ldquo;{a.template}&rdquo;</p></div>
              </label>
            ))}
            <div className={card}>
              <div className="mb-2 flex items-center justify-between"><h3 className="font-semibold">Message queue (not sent)</h3>{(site.outbox || []).length > 0 && <button className={btnGhost} onClick={() => call("clearOutbox")}>Clear</button>}</div>
              {(site.outbox || []).length === 0 ? <p className="text-sm text-slate-500">Nothing queued.</p> : (
                <ul className="divide-y divide-slate-100 text-sm">{site.outbox!.map((m) => <li key={m.id} className="py-2"><b>{m.automation}</b> → {m.to}: {m.body}</li>)}</ul>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

function Requests({ list, onStatus }: { list: BookingRequest[]; onStatus: (id: string, s: BookingRequest["status"]) => void }) {
  if (!list.length) return <p className={card}>No requests yet. They show up here when customers use the form on your site.</p>;
  return (
    <div className="space-y-3">
      {list.map((r) => (
        <div key={r.id} className={card}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="font-semibold">{r.name} · <a className="text-indigo-600" href={`tel:${r.phone}`}>{r.phone}</a></p>
              <p className="text-sm text-slate-600">{[r.service, r.member && `with ${r.member}`, r.preferred, r.partySize && `party of ${r.partySize}`].filter(Boolean).join(" · ")}</p>
              {r.message && <p className="mt-1 text-sm">{r.message}</p>}
              {r.photoUrl && <a className="text-sm text-indigo-600 underline" href={r.photoUrl} target="_blank" rel="noreferrer">View photo</a>}
              <p className="mt-1 text-xs text-slate-400">{new Date(r.createdAt).toLocaleString()}</p>
            </div>
            <select value={r.status} onChange={(e) => onStatus(r.id, e.target.value as BookingRequest["status"])} className="rounded-md border border-slate-300 px-2 py-1 text-sm">
              <option value="new">New</option><option value="confirmed">Confirmed</option><option value="done">Done (sends review request)</option><option value="declined">Declined</option>
            </select>
          </div>
        </div>
      ))}
    </div>
  );
}

function Photos({ site, call, busy }: { site: OwnerSite; call: (a: string, p?: Record<string, unknown>) => Promise<boolean>; busy: boolean }) {
  const [url, setUrl] = useState(""); const [before, setBefore] = useState(""); const [caption, setCaption] = useState("");
  const ba = site.variants.some((v) => v.modules.beforeAfter);
  return (
    <div className="space-y-4">
      <form className={`${card} grid gap-2 sm:grid-cols-2`} onSubmit={async (e) => { e.preventDefault(); if (await call("addPhoto", { url, beforeUrl: before || undefined, caption })) { setUrl(""); setBefore(""); setCaption(""); } }}>
        <p className="font-semibold sm:col-span-2">Add a photo</p>
        <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder={ba ? "After photo link (https://…)" : "Photo link (https://…)"} className={input} required />
        {ba && <input value={before} onChange={(e) => setBefore(e.target.value)} placeholder="Before photo link (optional)" className={input} />}
        <input value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="Caption" className={input} />
        <div className="sm:col-span-2"><button className={btn} disabled={busy}>Add</button> <span className="ml-2 text-xs text-slate-500">Direct uploads are coming. For now paste a link (Google Photos, Instagram, Imgur).</span></div>
      </form>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {site.gallery.map((g) => (
          <div key={g.id} className="overflow-hidden rounded-lg border border-slate-200 bg-white">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={g.url} alt="" className="aspect-square w-full object-cover" />
            <div className="space-y-1 p-2 text-xs">
              <p>{g.source === "customer" ? "Customer" : "Shop"}{g.beforeUrl ? " · before/after" : ""}{g.status === "pending" && <b className="text-amber-600"> · needs approval</b>}</p>
              <div className="flex gap-1">
                <button className={btnGhost} onClick={() => call("photoStatus", { id: g.id, status: g.status === "approved" ? "pending" : "approved" })}>{g.status === "approved" ? "Hide" : "Approve"}</button>
                <button className={btnGhost} onClick={() => call("removePhoto", { id: g.id })}>✕</button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Prices({ services, onSave, busy }: { services: Service[]; onSave: (s: Service[]) => void; busy: boolean }) {
  const [list, setList] = useState(services);
  const up = (i: number, k: keyof Service, v: string) => setList(list.map((s, j) => (j === i ? { ...s, [k]: v } : s)));
  return (
    <div className={`${card} space-y-2`}>
      {list.map((s, i) => (
        <div key={s.id} className="grid grid-cols-[1fr_120px_auto] gap-2">
          <input value={s.name} onChange={(e) => up(i, "name", e.target.value)} className={input} />
          <input value={s.price} onChange={(e) => up(i, "price", e.target.value)} className={input} placeholder="$" />
          <button className={btnGhost} onClick={() => setList(list.filter((_, j) => j !== i))}>✕</button>
        </div>
      ))}
      <div className="flex gap-2 pt-2">
        <button className={btnGhost} onClick={() => setList([...list, { id: uid(), name: "New service", price: "" }])}>+ Add</button>
        <button className={btn} disabled={busy} onClick={() => onSave(list)}>Save prices</button>
      </div>
    </div>
  );
}

function TeamSchedule({ name, value, onSave }: { name: string; value: WeeklySchedule; onSave: (s: WeeklySchedule) => void }) {
  const [s, setS] = useState(value);
  return (
    <div className={card}>
      <h3 className="mb-3 font-semibold">{name}</h3>
      <ScheduleEditor value={s} onChange={setS} />
      <button className={`${btn} mt-3`} onClick={() => onSave(s)}>Save</button>
    </div>
  );
}

function Deals({ deals, onSave }: { deals: { id: string; title: string; detail?: string }[]; onSave: (d: { id: string; title: string; detail?: string }[]) => void }) {
  const [list, setList] = useState(deals);
  return (
    <div className={`${card} space-y-2`}>
      {list.map((d, i) => (
        <div key={d.id} className="grid grid-cols-[1fr_1fr_auto] gap-2">
          <input className={input} value={d.title} onChange={(e) => setList(list.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))} placeholder="Deal" />
          <input className={input} value={d.detail || ""} onChange={(e) => setList(list.map((x, j) => (j === i ? { ...x, detail: e.target.value } : x)))} placeholder="Details" />
          <button className={btnGhost} onClick={() => setList(list.filter((_, j) => j !== i))}>✕</button>
        </div>
      ))}
      <div className="flex gap-2"><button className={btnGhost} onClick={() => setList([...list, { id: uid(), title: "" }])}>+ Add deal</button><button className={btn} onClick={() => onSave(list)}>Save deals</button></div>
      <p className="text-xs text-slate-500">Keep deals general. No flavor names or nicotine/CBD/THC products.</p>
    </div>
  );
}
