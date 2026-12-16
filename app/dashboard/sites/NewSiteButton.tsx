"use client";
import { useState } from "react";
import { INDUSTRIES } from "@/lib/types";
import { PLAYBOOKS } from "@/lib/playbooks";
import { btnPrimary, input } from "@/components/dash/ui";

export default function NewSiteButton() {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [industry, setIndustry] = useState("barber");
  const [err, setErr] = useState("");
  if (!open) return <button className={btnPrimary} onClick={() => setOpen(true)}>New site</button>;
  return (
    <form className="flex flex-wrap items-center gap-2" onSubmit={async (e) => {
      e.preventDefault();
      const r = await fetch("/api/sites", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ businessName: name, industry }) });
      const j = await r.json();
      if (r.ok) window.location.href = `/dashboard/sites/${j.site.slug}`; else setErr(j.error);
    }}>
      <input autoFocus required value={name} onChange={(e) => setName(e.target.value)} placeholder="Business name" className={`${input} w-56`} />
      <select value={industry} onChange={(e) => setIndustry(e.target.value)} className={`${input} w-48`}>{INDUSTRIES.map((i) => <option key={i} value={i}>{PLAYBOOKS[i].label}</option>)}</select>
      <button className={btnPrimary}>Create</button>
      {err && <span className="text-sm text-rose-600">{err}</span>}
    </form>
  );
}
