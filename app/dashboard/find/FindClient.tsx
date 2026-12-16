"use client";
import { useState } from "react";
import { NICHES } from "@/lib/niches";
import { btnPrimary, btnGhost, card, input, label } from "@/components/dash/ui";

type Place = { osmId: string; name: string; address: string; phone: string; website: string; social: string; lat: number; lon: number; category: string; cashOnly: boolean };

export default function FindClient() {
  const [area, setArea] = useState("Canoga Park, CA");
  const [niche, setNiche] = useState<string>(NICHES[0]);
  const [radius, setRadius] = useState(5);
  const [noSite, setNoSite] = useState(true);
  const [cashOnlyF, setCashOnlyF] = useState(false);
  const [cash, setCash] = useState<Record<string, boolean>>({});
  const isCash = (p: Place) => cash[p.osmId] ?? p.cashOnly;
  const [places, setPlaces] = useState<Place[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [saved, setSaved] = useState<Record<string, string>>({});
  const [where, setWhere] = useState("");

  async function search(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr(""); setPlaces(null);
    try {
      const r = await fetch("/api/search", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ area, niche, radiusKm: radius }) });
      const j = await r.json();
      if (!r.ok) setErr(j.error || "Search failed");
      else { setPlaces(j.places); setWhere(j.center?.label || ""); }
    } catch { setErr("Network error"); } finally { setBusy(false); }
  }
  async function save(p: Place) {
    setSaved((s) => ({ ...s, [p.osmId]: "saving" }));
    const r = await fetch("/api/leads", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...p, cashOnly: isCash(p), niche, area }) });
    const j = await r.json();
    setSaved((s) => ({ ...s, [p.osmId]: r.ok ? j.lead.id : "error" }));
    if (!r.ok) setErr(j.error || "Couldn't save");
  }
  const prio = (p: Place) => (p.website ? 0 : 1);
  const shown = (places || []).filter((p) => (!noSite || !p.website) && (!cashOnlyF || isCash(p))).sort((a, b) => prio(b) - prio(a) || a.name.localeCompare(b.name));

  return (
    <div className="space-y-5">
      <form onSubmit={search} className={`${card} grid gap-4 sm:grid-cols-[2fr_1.5fr_1fr_auto] sm:items-end`}>
        <div><span className={label}>Area</span><input value={area} onChange={(e) => setArea(e.target.value)} className={input} placeholder="Reseda, CA or 91335" /></div>
        <div><span className={label}>Niche</span><select value={niche} onChange={(e) => setNiche(e.target.value)} className={input}>{NICHES.map((n) => <option key={n}>{n}</option>)}</select></div>
        <div><span className={label}>Radius</span><select value={radius} onChange={(e) => setRadius(Number(e.target.value))} className={input}>{[2, 5, 10, 15].map((r) => <option key={r} value={r}>{r} km</option>)}</select></div>
        <button className={btnPrimary} disabled={busy}>{busy ? "Searching…" : "Search"}</button>
      </form>
      {err && <p className="rounded-md bg-rose-50 p-3 text-sm text-rose-700">{err}</p>}
      {busy && <p className="text-sm text-slate-500">Asking OpenStreetMap… this can take 10 to 30 seconds.</p>}
      {places && (
        <div className={card}>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-slate-600"><b>{places.length}</b> found near {where.split(",").slice(0, 2).join(",")} · <b>{places.filter((p) => !p.website).length}</b> with no website</p>
            <div className="flex gap-4">
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={noSite} onChange={(e) => setNoSite(e.target.checked)} /> No website only</label>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={cashOnlyF} onChange={(e) => setCashOnlyF(e.target.checked)} /> Cash only</label>
            </div>
          </div>
          {shown.length === 0 ? <p className="text-sm text-slate-500">Nothing matches. Try a bigger radius or a nearby city. (OpenStreetMap is missing some businesses.)</p> : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="border-b border-slate-200 text-left text-xs uppercase text-slate-500"><th className="py-2 pr-3">Business</th><th className="pr-3">Address</th><th className="pr-3">Phone</th><th className="pr-3">Website</th><th className="pr-3">Cash only</th><th /></tr></thead>
                <tbody>
                  {shown.map((p) => {
                    const st = saved[p.osmId];
                    return (
                      <tr key={p.osmId} className="border-b border-slate-100 align-top">
                        <td className="py-2.5 pr-3 font-medium">{p.name}<div className="text-xs font-normal text-slate-400">{p.category}</div></td>
                        <td className="pr-3 text-slate-600">{p.address || <span className="text-slate-400">—</span>}</td>
                        <td className="whitespace-nowrap pr-3">{p.phone ? <a href={`tel:${p.phone}`} className="text-indigo-600">{p.phone}</a> : <span className="text-slate-400">—</span>}</td>
                        <td className="pr-3">{p.website ? <a href={p.website} target="_blank" rel="noreferrer" className="text-xs text-slate-500 underline">has site</a> : <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-700">NO WEBSITE</span>}{p.social && !p.website && <div className="text-xs text-slate-400">social only</div>}</td>
                        <td className="pr-3">
                          <label className="flex items-center gap-1.5 text-xs"><input type="checkbox" checked={isCash(p)} onChange={(e) => setCash((c) => ({ ...c, [p.osmId]: e.target.checked }))} />{p.cashOnly && <span className="rounded bg-amber-100 px-1.5 py-0.5 font-medium text-amber-800" title="Listing says cash only">suggested</span>}</label>
                        </td>
                        <td className="whitespace-nowrap py-2">
                          {st && st !== "saving" && st !== "error" ? <a href={`/dashboard/leads/${st}`} className={btnGhost}>Open lead →</a>
                            : <button onClick={() => save(p)} disabled={st === "saving"} className={btnGhost}>{st === "saving" ? "Saving…" : "Save lead"}</button>}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          <p className="mt-3 text-xs text-slate-400">No-website businesses are listed first. Use the Cash only filter to find shops that could use a Pay button. Data © OpenStreetMap contributors. Double-check on Google Maps before calling: some listings are outdated.</p>
        </div>
      )}
    </div>
  );
}
