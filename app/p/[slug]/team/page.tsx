import { notFound } from "next/navigation";
import SiteShell from "@/components/site/SiteShell";
import { BookingBand, Container, TeamCard, Title } from "@/components/site/Sections";
import { loadSiteCtx, type SP } from "@/lib/public-site";
import { PLAYBOOKS } from "@/lib/playbooks";

export const dynamic = "force-dynamic";

export default async function TeamPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: SP }) {
  const { ctx, draft } = await loadSiteCtx((await params).slug, searchParams);
  if (!ctx.v.modules.team || !ctx.site.team.length) notFound();
  const label = PLAYBOOKS[ctx.site.industry].teamLabel || "Team";
  return (
    <SiteShell ctx={ctx} draft={draft}>
      <Container className="pt-16">
        <Title ctx={ctx} eyebrow={`Our ${label.toLowerCase()}`} sub="Status is live from each person's weekly schedule. Tap anyone to see their days and book with them.">Who&apos;s in today</Title>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">{ctx.site.team.map((m) => <TeamCard key={m.slug} ctx={ctx} m={m} />)}</div>
      </Container>
      <BookingBand ctx={ctx} />
    </SiteShell>
  );
}
