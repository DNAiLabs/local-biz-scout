import { notFound } from "next/navigation";
import SiteShell from "@/components/site/SiteShell";
import { Container, Title } from "@/components/site/Sections";
import CheckinCard from "@/components/site/CheckinCard";
import { loadSiteCtx, type SP } from "@/lib/public-site";

export const dynamic = "force-dynamic";

export default async function CheckinPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: SP }) {
  const { ctx, draft } = await loadSiteCtx((await params).slug, searchParams);
  if (!ctx.site.features.loyalty) notFound();
  const sp = await searchParams;
  const code = typeof sp.code === "string" ? sp.code.slice(0, 8) : undefined;
  return (
    <SiteShell ctx={ctx} draft={draft}>
      <Container className="pt-12">
        <div className="text-center"><Title ctx={ctx} eyebrow="Rewards" sub={`Every ${ctx.site.loyalty.punchesNeeded}th visit gets a ${ctx.site.loyalty.reward.toLowerCase()}.`}>Your punch card</Title></div>
        <CheckinCard slug={ctx.site.slug} style={ctx.v.style} needed={ctx.site.loyalty.punchesNeeded} reward={ctx.site.loyalty.reward} initialCode={code} sample={!!ctx.site.sampleNotice} />
      </Container>
    </SiteShell>
  );
}
