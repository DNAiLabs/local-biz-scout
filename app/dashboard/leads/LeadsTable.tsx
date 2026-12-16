"use client";
import { useState } from "react";
import type { Lead, LeadStatus } from "@/lib/types";
import { LEAD_STATUSES } from "@/lib/types";
import { STATUS_COLORS, card, input } from "@/components/dash/ui";
import CopyButton from "@/components/dash/CopyButton";
import { CATEGORIES, categoryForNiche } from "@/lib/niches";

export default function LeadsTable({ initial, initialStatus }: { initial: Lead[]; initialStatus: string }) {
  const [leads, setLeads] = useState(initial);
  const [status, setStatus] = useState(initialStatus);
  const [q, setQ] = useState("");
  const [cashF, setCashF] = useState(false);
  const [cat, setCat] = useState("");
  const catOf = (l: Lead) => l.category || categoryForNiche(l.niche, l.name);
  async function setCategory(id: string, v: string) {
    setLeads((ls) => ls.map((l) => (l.id === id ? { ...l, category: v } : l)));
    await fetch(`/api/leads/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ category: v }) });
  }
  const [sort, setSort] = useState<"priority" | "newest">("priority");
  async function setCash(id: string, v: boolean) {
    setLeads((ls) => ls.map((l) => (l.id === id ? { ...l, cashOnly: v } : l)));
    await fetch(`/api/leads/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ cashOnly: v }) });
  }
  async function setLeadStatus(id: string, s: LeadStatus) {
    setLeads((ls) => ls.map((l) => (l.id === id ? { ...l, status: s } : l)));
    await fetch(`/api/leads/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: s }) });
  }
  const prio = (l: Lead) => (l.website ? 0 : 1);
  const shown = leads
    .filter((l) => (!status || l.status === status) && (!cashF || l.cashOnly) && (!cat || catOf(l) === cat) && (!q || l.name.toLowerCase().includes(q.toLowerCase())))
    .sort((a, b) => (sort === "priority" ? prio(b) - prio(a) : 0) || b.createdAt.localeCompare(a.createdAt));
  return (
    <div className={card}>
      <div className="mb-4 flex flex-wrap gap-3">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name" className={`${input} max-w-xs`} />
        <select value={status} onChange={(e) => setStatus(e.target.value)} className={`${input} max-w-[180px]`}>
          <option value="">All statuses</option>{LEAD_STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <select value={cat} onChange={(e) => setCat(e.target.value)} className={`${input} max-w-[200px]`}><option value="">All categories</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
        <select value={sort} onChange={(e) => setSort(e.target.value as "priority" | "newest")} className={`${input} max-w-[200px]`}><option value="priority">Sort: priority</option><option value="newest">Sort: newest</option></select>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={cashF} onChange={(e) => setCashF(e.target.checked)} /> Cash only</label>
      </div>
      {shown.length === 0 ? <p className="text-sm text-slate-500">No leads here yet.</p> : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-slate-200 text-left text-xs uppercase text-slate-500"><th className="py-2 pr-3">Business</th><th className="pr-3">Category</th><th className="pr-3">Phone</th><th className="pr-3">Status</th><th className="pr-3">Cash only</th><th className="pr-3">Follow up</th><th className="pr-3">Sample site</th></tr></thead>
            <tbody>
              {shown.map((l) => (
                <tr key={l.id} className="border-b border-slate-100">
                  <td className="py-2.5 pr-3"><a href={`/dashboard/leads/${l.id}`} className="font-medium hover:underline">{l.name}</a><div className="text-xs text-slate-400">{l.niche}{l.website ? "" : " · no website"}</div></td>
                  <td className="pr-3"><select value={catOf(l)} onChange={(e) => setCategory(l.id, e.target.value)} className="rounded border border-slate-200 bg-white px-1.5 py-1 text-xs">{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></td>
                  <td className="whitespace-nowrap pr-3">{l.phone ? <a className="text-indigo-600" href={`tel:${l.phone}`}>{l.phone}</a> : "—"}</td>
                  <td className="pr-3">
                    <select value={l.status} onChange={(e) => setLeadStatus(l.id, e.target.value as LeadStatus)} className={`rounded-full border-0 px-2 py-1 text-xs font-medium ${STATUS_COLORS[l.status]}`}>
                      {LEAD_STATUSES.map((s) => <option key={s}>{s}</option>)}
                    </select>
                  </td>
                  <td className="pr-3"><input type="checkbox" checked={!!l.cashOnly} onChange={(e) => setCash(l.id, e.target.checked)} aria-label="Cash only" /></td>
                  <td className="pr-3 text-slate-600">{l.followUp || "—"}</td>
                  <td className="pr-3">{l.siteSlug ? <span className="flex gap-2"><a className="text-xs text-indigo-600 underline" href={`/p/${l.siteSlug}/options`} target="_blank">options</a><CopyButton text={`/p/${l.siteSlug}/options`} absolute label="Copy link" /></span> : <span className="text-xs text-slate-400">none yet</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
