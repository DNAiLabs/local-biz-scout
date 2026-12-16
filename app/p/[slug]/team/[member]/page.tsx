import { notFound } from "next/navigation";
import SiteShell from "@/components/site/SiteShell";
import Img from "@/components/site/Img";
import LiveBadge from "@/components/site/LiveBadge";
import { Btn, Container, HoursTable, memberBook } from "@/components/site/Sections";
import { THEMES } from "@/components/site/theme";
import { loadSiteCtx, type SP } from "@/lib/public-site";
import { telHref } from "@/lib/util";

export const dynamic = "force-dynamic";

export default async function MemberPage({ params, searchParams }: { params: Promise<{ slug: string; member: string }>; searchParams: SP }) {
  const p = await params;
  const { ctx, draft } = await loadSiteCtx(p.slug, searchParams);
  const m = ctx.site.team.find((t) => t.slug === p.member);
  if (!m || !ctx.v.modules.team) notFound();
  const th = THEMES[ctx.v.style];
  const others = ctx.site.team.filter((t) => t.slug !== m.slug);
  return (
    <SiteShell ctx={ctx} draft={draft}>
      <Container className="pt-12">
        <a href={`${ctx.base}/team${ctx.q}`} className={`text-sm ${th.muted} hover:underline`}>← All {ctx.site.team.length} team members</a>
        <div className="mt-6 grid gap-10 md:grid-cols-[minmax(0,380px)_1fr]">
          <Img src={m.photo} alt={m.name} fallbackName={m.name} className="aspect-[4/5] w-full rounded-3xl" />
          <div>
            <LiveBadge schedule={m.schedule} timezone={ctx.site.timezone} />
            <h1 className={`mt-3 text-5xl ${th.heading}`}>{m.name}</h1>
            {m.role && <p className={`mt-1 text-lg ${th.muted}`}>{m.role} at {ctx.site.businessName}</p>}
            {m.bio && <p className="mt-6 max-w-xl whitespace-pre-line text-lg leading-relaxed">{m.bio}</p>}
            {m.specialties.length > 0 && (
              <div className="mt-6">
                <h2 className="mb-2 text-sm font-semibold uppercase tracking-widest text-[var(--accent)]">Specialties</h2>
                <div className="flex flex-wrap gap-2">{m.specialties.map((s) => <span key={s} className={`rounded-full border ${th.border} ${th.card} px-3 py-1 text-sm`}>{s}</span>)}</div>
              </div>
            )}
            <div className="mt-8 flex flex-wrap gap-3">
              <Btn href={memberBook(ctx, m)}>Book with {m.name.split(" ")[0]}</Btn>
              {(m.phone || ctx.site.phone) && <Btn href={telHref(m.phone || ctx.site.phone)} solid={false}>Call</Btn>}
              {m.instagram && <Btn href={`https://instagram.com/${m.instagram.replace(/^@/, "")}`} solid={false}>Instagram</Btn>}
            </div>
            <div className="mt-8 max-w-md">
              <HoursTable ctx={ctx} schedule={m.schedule} title={`${m.name.split(" ")[0]}'s week`} />
              {m.scheduleIsSample && <p className={`mt-2 text-xs ${th.muted}`}>Sample schedule. The shop sets the real one in its owner app.</p>}
            </div>
          </div>
        </div>
      </Container>
      {others.length > 0 && (
        <Container>
          <h2 className={`mb-4 text-xl ${th.heading}`}>Also in the shop</h2>
          <div className="flex flex-wrap gap-3">
            {others.map((o) => (
              <a key={o.slug} href={`${ctx.base}/team/${o.slug}${ctx.q}`} className={`flex items-center gap-3 rounded-full border ${th.border} ${th.card} py-1 pl-1 pr-4`}>
                <Img src={o.photo} alt={o.name} fallbackName={o.name} className="h-10 w-10 rounded-full [&>span]:text-sm" />
                <span className="font-medium">{o.name}</span>
                <LiveBadge schedule={o.schedule} timezone={ctx.site.timezone} />
              </a>
            ))}
          </div>
        </Container>
      )}
    </SiteShell>
  );
}
