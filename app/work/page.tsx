/* eslint-disable @next/next/no-img-element */
import { listSites } from "@/lib/store";
import { PLAYBOOKS } from "@/lib/playbooks";

export const dynamic = "force-dynamic";
export const metadata = { title: "Work · Local Biz Scout", description: "Websites built for local businesses in the San Fernando Valley." };

export default async function WorkPage() {
  const sites = (await listSites()).filter((s) => s.showcase && s.published);
  return (
    <div className="min-h-screen bg-white">
      <header className="mx-auto max-w-6xl px-6 pb-10 pt-20">
        <p className="text-sm font-semibold uppercase tracking-widest text-indigo-600">Portfolio</p>
        <h1 className="mt-2 text-4xl font-semibold tracking-tight sm:text-5xl">Websites for local businesses</h1>
        <p className="mt-4 max-w-2xl text-lg text-slate-600">Fast, good-looking sites for shops in the San Fernando Valley, with online booking, reviews, and an owner app to keep it all up to date.</p>
      </header>
      <main className="mx-auto grid max-w-6xl gap-8 px-6 pb-24 sm:grid-cols-2 lg:grid-cols-3">
        {sites.length === 0 && <p className="text-slate-500">New work coming soon.</p>}
        {sites.map((s) => (
          <a key={s.slug} href={`/p/${s.slug}`} className="group overflow-hidden rounded-2xl border border-slate-200 transition hover:-translate-y-1 hover:shadow-xl">
            <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
              {s.heroImage && <img src={s.heroImage} alt="" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />}
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
              <h2 className="absolute bottom-4 left-4 right-4 text-2xl font-semibold text-white">{s.businessName}</h2>
              {s.demo && <span className="absolute left-3 top-3 rounded-full bg-amber-400 px-2.5 py-0.5 text-xs font-semibold text-black">Concept demo</span>}
            </div>
            <div className="p-4 text-sm text-slate-600">{PLAYBOOKS[s.industry].label}{s.address ? ` · ${s.address.split(",").slice(-2, -1)[0]?.trim() || ""}` : ""}</div>
          </a>
        ))}
      </main>
    </div>
  );
}
