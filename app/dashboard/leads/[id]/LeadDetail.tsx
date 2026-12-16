"use client";
import { useEffect, useState } from "react";
import type { IndustryId, Lead, LeadStatus, VariantId } from "@/lib/types";
import { INDUSTRIES, LEAD_STATUSES, MODULE_LABELS, MODULES } from "@/lib/types";
import { PLAYBOOKS, industryForLead, pitchScript, styleLabel } from "@/lib/playbooks";
import { STATUS_COLORS, btn, btnGhost, btnPrimary, card, input, label } from "@/components/dash/ui";
import CopyButton from "@/components/dash/CopyButton";
import { CATEGORIES, categoryForNiche } from "@/lib/niches";

type SiteRef = { slug: string; pin: string; industry: IndustryId; defaultVariant: VariantId; variants: { id: VariantId; tier: string }[]; loyalty?: boolean } | null;

export default function LeadDetail({ initial, site: initialSite }: { initial: Lead; site: SiteRef }) {
  const [lead, setLead] = useState(initial);
  const [site, setSite] = useState(initialSite);
  const [industry, setIndustry] = useState<IndustryId>(initialSite?.industry || industryForLead(initial));
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");
  const pb = PLAYBOOKS[industry];
  const link = site ? `/p/${site.slug}/options` : "";
  const [origin, setOrigin] = useState("");
  useEffect(() => setOrigin(process.env.NEXT_PUBLIC_SITE_URL || window.location.origin), []);

  async function save(patch: Partial<Lead>) {
    setSaving(true);
    const r = await fetch(`/api/leads/${lead.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(patch) });
    const j = await r.json(); setSaving(false);
    if (r.ok) { setLead(j.lead); setMsg("Saved"); setTimeout(() => setMsg(""), 1200); } else setMsg(j.error || "Save failed");
  }
  async function generate() {
    setSaving(true);
    const r = await fetch("/api/sites", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ leadId: lead.id, industry }) });
    const j = await r.json(); setSaving(false);
    if (!r.ok) return setMsg(j.error || "Couldn't create the site");
    setSite({ slug: j.site.slug, pin: j.site.pin, industry: j.site.industry, defaultVariant: j.site.defaultVariant, loyalty: !!j.site.features?.loyalty, variants: j.site.variants.map((v: { id: VariantId; tier: string }) => ({ id: v.id, tier: v.tier })) });
    setLead({ ...lead, siteSlug: j.site.slug });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <a href="/dashboard/leads" className="text-sm text-slate-500 hover:underline">← Leads</a>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">{lead.name}</h1>
          <p className="text-sm text-slate-500">{lead.address || "No address"} · {lead.phone ? <a className="text-indigo-600" href={`tel:${lead.phone}`}>{lead.phone}</a> : "no phone"} · {lead.website ? <a className="underline" href={lead.website} target="_blank" rel="noreferrer">has website</a> : <b className="text-emerald-700">no website</b>}</p>
        </div>
        <span className={`rounded-full px-3 py-1 text-sm font-medium ${STATUS_COLORS[lead.status]}`}>{lead.status}</span>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        <section className={`${card} space-y-4`}>
          <h2 className="font-semibold">Tracking</h2>
          <div><span className={label}>Status</span>
            <div className="flex flex-wrap gap-1.5">{LEAD_STATUSES.map((s) => <button key={s} onClick={() => save({ status: s as LeadStatus })} className={`rounded-full px-3 py-1 text-xs font-medium ring-1 ring-inset ${lead.status === s ? `${STATUS_COLORS[s]} ring-transparent` : "ring-slate-200 text-slate-500 hover:bg-slate-50"}`}>{s}</button>)}</div>
          </div>
          <div><span className={label}>Category</span><select value={lead.category || categoryForNiche(lead.niche, lead.name)} onChange={(e) => save({ category: e.target.value })} className={`${input} max-w-[240px]`}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!lead.cashOnly} onChange={(e) => save({ cashOnly: e.target.checked })} /> <b>Cash only</b> <span className="text-slate-500">(pitch the Pay button)</span></label>
          <div><span className={label}>Follow-up date</span><input type="date" value={lead.followUp} onChange={(e) => save({ followUp: e.target.value })} className={`${input} max-w-[200px]`} /></div>
          <div><span className={label}>Notes</span><textarea defaultValue={lead.notes} onBlur={(e) => e.target.value !== lead.notes && save({ notes: e.target.value })} rows={5} className={input} placeholder="Who you talked to, what they said, best time to call…" /></div>
          <p className="h-4 text-xs text-slate-400">{saving ? "Saving…" : msg}</p>
        </section>

        <section className={`${card} space-y-3 ring-2 ring-indigo-500/30`}>
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-semibold">Recommended for this business</h2>
            <select value={industry} onChange={(e) => setIndustry(e.target.value as IndustryId)} disabled={!!site} className="rounded-md border border-slate-300 px-2 py-1 text-sm">
              {INDUSTRIES.map((i) => <option key={i} value={i}>{PLAYBOOKS[i].label}</option>)}
            </select>
          </div>
          <p className="text-sm"><span className="mr-2 rounded-full bg-indigo-600 px-2 py-0.5 text-xs font-semibold text-white">Recommended: {pb.packages[["a", "b", "c"].indexOf(pb.recommended)].tier}</span>{pb.why}</p>
          <div className="grid gap-2 sm:grid-cols-3">
            {pb.packages.map((p, i) => (
              <div key={p.tier} className={`rounded-lg border p-3 text-xs ${["a", "b", "c"][i] === pb.recommended ? "border-indigo-400 bg-indigo-50" : "border-slate-200"}`}>
                <p className="text-sm font-semibold">{p.tier}</p>
                <p className="text-slate-500">{styleLabel(p.style)} · {p.layout === "multi" ? "multi-page" : "one page"}</p>
                <p className="mt-1 font-medium">{p.priceHint} + {p.monthlyHint}</p>
                <ul className="mt-2 space-y-0.5 text-slate-600">{MODULES.filter((m) => p.modules[m] && m !== "loyalty").map((m) => <li key={m}>• {MODULE_LABELS[m]}</li>)}</ul>
              </div>
            ))}
          </div>
          <div className="flex items-center justify-between gap-3 rounded-lg border border-dashed border-slate-300 p-3 text-sm">
            <div><p className="font-medium">Optional add-on: digital punch card</p><p className="text-xs text-slate-500">Every {10}th visit = {pb.loyaltyReward.toLowerCase()}. Check-ins need the shop&apos;s counter code. Mention it if they have regulars.</p></div>
            {site ? (
              <button onClick={async () => {
                const on = !site.loyalty;
                const r = await fetch(`/api/sites/${site.slug}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ features: { loyalty: on } }) });
                if (r.ok) setSite({ ...site, loyalty: on }); else setMsg("Couldn't switch it (storage read-only?)");
              }} className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${site.loyalty ? "bg-emerald-600 text-white" : "bg-slate-100 text-slate-700"}`}>{site.loyalty ? "On ✓" : "Turn on"}</button>
            ) : <span className="shrink-0 text-xs text-slate-400">generate a site first</span>}
          </div>
          <details className="text-sm"><summary className="cursor-pointer font-medium">Owner tools they&apos;ll use every week</summary><ul className="ml-5 mt-1 list-disc text-slate-600">{pb.ownerTools.map((t) => <li key={t}>{t}</li>)}</ul></details>
          <details className="text-sm"><summary className="cursor-pointer font-medium">Suggested automations</summary><ul className="mt-1 space-y-1 text-slate-600">{pb.automations.map((a) => <li key={a.id}><b>{a.name}</b>: {a.trigger}. {a.why}</li>)}</ul></details>
        </section>
      </div>

      <section className={`${card} space-y-4`}>
        <h2 className="font-semibold">Sample site</h2>
        {!site ? (
          <div className="flex flex-wrap items-center gap-3">
            <button onClick={generate} disabled={saving} className={btnPrimary}>Generate 3 site options</button>
            <span className="text-sm text-slate-500">Creates Starter / Pro / Premium previews using the {pb.label} playbook.</span>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <a href={link} target="_blank" className={btn}>Open side-by-side options ↗</a>
              <CopyButton text={link} absolute label="Copy options link" className={btnGhost} />
              <a href={`/dashboard/sites/${site.slug}`} className={btnGhost}>Edit site</a>
            </div>
            <div className="grid gap-2 sm:grid-cols-3">
              {site.variants.map((v) => (
                <div key={v.id} className="flex items-center justify-between rounded-lg border border-slate-200 p-3 text-sm">
                  <a href={`/p/${site.slug}?v=${v.id}`} target="_blank" className="font-medium hover:underline">{v.tier}{v.id === site.defaultVariant && " ★"}</a>
                  <CopyButton text={`/p/${site.slug}?v=${v.id}`} absolute label="Copy" />
                </div>
              ))}
            </div>
            <p className="text-xs text-slate-500">Owner app: <code>/p/{site.slug}/admin</code> · PIN <b>{site.pin || "set in editor"}</b> (give this to the owner once they sign up)</p>
          </>
        )}
      </section>

      <section className={card}>
        <div className="mb-2 flex items-center justify-between"><h2 className="font-semibold">Pitch script</h2><CopyButton text={pitchScript(lead.name, site ? `${origin}${link}` : "[generate a site first]", industry)} label="Copy script" /></div>
        <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">{pitchScript(lead.name, site ? `${origin}${link}` : "[generate a site first]", industry)}</p>
      </section>
    </div>
  );
}
