/* eslint-disable @next/next/no-img-element */
import { listSites } from "@/lib/store";
import { PLAYBOOKS } from "@/lib/playbooks";
import { PageTitle, card } from "@/components/dash/ui";
import NewSiteButton from "./NewSiteButton";

export const dynamic = "force-dynamic";

export default async function SitesPage() {
  const sites = await listSites();
  return (
    <>
      <PageTitle title="Sites" sub="Every sample and client site. Each has 3 options, an owner app, and installs as a phone app."><NewSiteButton /></PageTitle>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {sites.map((s) => {
          const pending = s.reviews.filter((r) => r.status === "pending").length + s.gallery.filter((g) => g.status === "pending").length + (s.members || []).filter((m) => m.pending > 0).length;
          return (
            <div key={s.slug} className={`${card} overflow-hidden !p-0`}>
              <div className="relative h-36 bg-slate-200">
                {s.heroImage && <img src={s.heroImage} alt="" className="h-full w-full object-cover" />}
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
                <p className="absolute bottom-3 left-4 right-4 font-semibold text-white">{s.businessName}</p>
                <div className="absolute left-3 top-3 flex gap-1">
                  {s.showcase && <span className="rounded-full bg-white/90 px-2 py-0.5 text-xs font-medium">Portfolio</span>}
                  {s.fromContent && <span className="rounded-full bg-black/70 px-2 py-0.5 text-xs text-white">committed JSON</span>}
                  {pending > 0 && <span className="rounded-full bg-red-500 px-2 py-0.5 text-xs font-semibold text-white">{pending} pending</span>}
                </div>
              </div>
              <div className="space-y-3 p-4 text-sm">
                <p className="text-slate-500">{PLAYBOOKS[s.industry].label} · {s.published ? "published" : "draft"}</p>
                <div className="flex flex-wrap gap-2">
                  <a className="font-medium text-indigo-600" href={`/dashboard/sites/${s.slug}`}>Edit</a>
                  <a className="text-slate-600 hover:underline" href={`/p/${s.slug}`} target="_blank">View ↗</a>
                  <a className="text-slate-600 hover:underline" href={`/p/${s.slug}/options`} target="_blank">Options ↗</a>
                  <a className="text-slate-600 hover:underline" href={`/p/${s.slug}/app`} target="_blank">Phone app ↗</a>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
