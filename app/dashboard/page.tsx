import { listLeads, listSites } from "@/lib/store";
import { LEAD_STATUSES } from "@/lib/types";
import { STATUS_COLORS, card, btnPrimary, PageTitle } from "@/components/dash/ui";
import { catOf, followUpsDue, todayLA, todaysPicks } from "@/lib/outreach";

export const dynamic = "force-dynamic";

export default async function Today() {
  const [leads, sites] = await Promise.all([listLeads(), listSites()]);
  const due = followUpsDue(leads);
  const picks = todaysPicks(leads, 5);
  const counts = Object.fromEntries(LEAD_STATUSES.map((s) => [s, leads.filter((l) => l.status === s).length]));
  const t = todayLA();
  return (
    <>
      <PageTitle title="Today's outreach" sub="A few shops a day, across different categories, while the sites get built.">
        <a href="/dashboard/find" className={btnPrimary}>Find new leads</a>
      </PageTitle>
      <div className="grid gap-6 lg:grid-cols-2">
        <section className={card}>
          <h2 className="mb-1 font-semibold">Reach out today ({picks.length})</h2>
          <p className="mb-3 text-xs text-slate-500">New leads, one per category in rotation. Mark them Contacted (or set a follow-up) and new ones take their place.</p>
          {picks.length === 0 ? <p className="text-sm text-slate-500">No New leads waiting. Find some more.</p> : (
            <ul className="divide-y divide-slate-100">
              {picks.map((l) => (
                <li key={l.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <div className="min-w-0">
                    <a className="font-medium hover:underline" href={`/dashboard/leads/${l.id}`}>{l.name}</a>
                    <div className="text-xs text-slate-500">{catOf(l)}{l.website ? "" : " · no website"}{l.cashOnly ? " · cash only" : ""}{l.siteSlug ? " · site ready" : ""}</div>
                  </div>
                  {l.phone ? <a href={`tel:${l.phone}`} className="shrink-0 rounded-md border border-slate-300 px-2.5 py-1 text-xs font-medium">Call {l.phone}</a> : <span className="text-xs text-slate-400">no phone</span>}
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className={card}>
          <h2 className="mb-3 font-semibold">Follow-ups due ({due.length})</h2>
          {due.length === 0 ? <p className="text-sm text-slate-500">Nothing due today.</p> : (
            <ul className="divide-y divide-slate-100">
              {due.map((l) => (
                <li key={l.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <div className="min-w-0"><a className="font-medium hover:underline" href={`/dashboard/leads/${l.id}`}>{l.name}</a><div className="text-xs text-slate-500">{catOf(l)} · {l.status}</div></div>
                  <span className={`shrink-0 text-xs ${l.followUp < t ? "font-semibold text-rose-600" : "text-slate-500"}`}>{l.followUp < t ? `overdue (${l.followUp})` : "today"}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
        {LEAD_STATUSES.map((s) => (
          <a key={s} href={`/dashboard/leads?status=${encodeURIComponent(s)}`} className={`${card} !p-4`}>
            <p className="text-3xl font-semibold">{counts[s]}</p>
            <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_COLORS[s]}`}>{s}</span>
          </a>
        ))}
      </div>
      <p className="mt-6 text-sm text-slate-500">{sites.length} site{sites.length === 1 ? "" : "s"} built · {sites.filter((s) => s.showcase).length} in portfolio</p>
    </>
  );
}
