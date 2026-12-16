import { INDUSTRY_LIST, styleLabel } from "@/lib/playbooks";
import { MODULE_LABELS, MODULES } from "@/lib/types";
import { PageTitle, card } from "@/components/dash/ui";

export default function PlaybooksPage() {
  return (
    <>
      <PageTitle title="Industry playbooks" sub="What to build and sell for each kind of business. Rule-based: edit lib/playbooks.ts to change." />
      <div className="space-y-6">
        {INDUSTRY_LIST.map((pb) => (
          <section key={pb.id} className={card}>
            <div className="flex flex-wrap items-baseline justify-between gap-2"><h2 className="text-lg font-semibold">{pb.label}</h2><span className="text-xs text-slate-500">Booking style: {pb.bookingMode} · Loyalty reward: {pb.loyaltyReward}</span></div>
            <p className="mt-2 text-sm"><span className="mr-2 rounded-full bg-indigo-600 px-2 py-0.5 text-xs font-semibold text-white">Recommended: {pb.packages[["a", "b", "c"].indexOf(pb.recommended)].tier}</span>{pb.why}</p>
            <div className="mt-4 grid gap-3 md:grid-cols-3">
              {pb.packages.map((p, i) => (
                <div key={p.tier} className={`rounded-lg border p-3 text-sm ${["a", "b", "c"][i] === pb.recommended ? "border-indigo-400 bg-indigo-50/50" : "border-slate-200"}`}>
                  <p className="font-semibold">{p.tier} <span className="font-normal text-slate-500">· {p.priceHint} + {p.monthlyHint}</span></p>
                  <p className="text-xs text-slate-500">{styleLabel(p.style)} · {p.layout === "multi" ? "multi-page" : "one page"}</p>
                  <p className="mt-1 text-slate-600">{p.pitch}</p>
                  <ul className="mt-2 text-xs text-slate-600">{MODULES.filter((m) => p.modules[m] && m !== "loyalty").map((m) => <li key={m}>✓ {MODULE_LABELS[m]}</li>)}</ul>
                </div>
              ))}
            </div>
            <div className="mt-4 grid gap-4 text-sm md:grid-cols-2">
              <div><p className="font-semibold">Owner tools (retention)</p><ul className="ml-5 list-disc text-slate-600">{pb.ownerTools.map((t) => <li key={t}>{t}</li>)}<li>Optional add-on: punch card (confirm check-ins, redeem rewards). Off by default.</li><li>Approve customer reviews</li></ul></div>
              <div><p className="font-semibold">Suggested automations <span className="text-xs font-normal text-amber-600">(queued, not sent yet)</span></p><ul className="space-y-1 text-slate-600">{pb.automations.map((a) => <li key={a.id}><b>{a.name}</b> · {a.trigger}<br /><span className="text-xs">{a.why}</span></li>)}</ul></div>
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
