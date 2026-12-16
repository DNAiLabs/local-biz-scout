import { notFound } from "next/navigation";
import { getSite } from "@/lib/store";
import { isAdmin } from "@/lib/server-auth";
import { MODULE_LABELS, MODULES } from "@/lib/types";
import { PLAYBOOKS, effectiveVariant, styleLabel } from "@/lib/playbooks";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false } };

/** Side-by-side options page Daniel can send to the owner: 3 live previews + what each includes. */
export default async function OptionsPage({ params }: { params: Promise<{ slug: string }> }) {
  const site = await getSite((await params).slug);
  if (!site || (!site.published && !(await isAdmin()))) notFound();
  const pb = PLAYBOOKS[site.industry];
  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-[1600px] px-6 py-6">
          <p className="text-xs font-semibold uppercase tracking-widest text-slate-500">Website options for</p>
          <h1 className="text-3xl font-semibold tracking-tight">{site.businessName}</h1>
          <p className="mt-1 text-slate-600">Three ways your new site could look. Tap any preview to open it full screen.</p>
        </div>
      </header>
      <main className="mx-auto grid max-w-[1600px] gap-6 px-6 py-8 lg:grid-cols-3">
        {site.variants.map((raw) => {
          const v = effectiveVariant(site, raw);
          const url = `/p/${site.slug}?v=${v.id}`;
          const rec = v.id === pb.recommended;
          return (
            <section key={v.id} className={`flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ${rec ? "ring-2 ring-indigo-500" : "ring-slate-200"}`}>
              <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                <div>
                  <h2 className="text-xl font-semibold">{v.tier}{rec && <span className="ml-2 rounded-full bg-indigo-600 px-2 py-0.5 align-middle text-xs font-semibold text-white">Most popular</span>}</h2>
                  <p className="text-sm text-slate-500">{styleLabel(v.style)} · {v.layout === "multi" ? "Multi-page" : "One page"}</p>
                </div>
                <div className="text-right text-sm"><div className="font-semibold">{v.priceHint}</div><div className="text-slate-500">{v.monthlyHint}</div></div>
              </div>
              <a href={url} target="_blank" rel="noopener noreferrer" className="relative block h-[520px] overflow-hidden bg-slate-50">
                <iframe src={url} title={`${v.tier} preview`} className="pointer-events-none h-[1560px] w-[300%] origin-top-left scale-[0.3333] border-0" loading="lazy" />
                <span className="absolute bottom-3 right-3 rounded-full bg-black/75 px-3 py-1 text-xs font-semibold text-white">Open full preview ↗</span>
              </a>
              <div className="flex-1 space-y-3 p-5 text-sm">
                <p>{v.pitch}</p>
                <ul className="grid grid-cols-1 gap-1">
                  {MODULES.filter((m) => v.modules[m]).map((m) => <li key={m} className="flex gap-2"><span className="text-emerald-600">✓</span>{MODULE_LABELS[m]}</li>)}
                </ul>
              </div>
            </section>
          );
        })}
      </main>
    </div>
  );
}
