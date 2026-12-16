import type { Metadata } from "next";
import SiteShell from "@/components/site/SiteShell";
import { SiteHome } from "@/components/site/Sections";
import { loadSiteCtx, type SP } from "@/lib/public-site";
import { getSite } from "@/lib/store";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }>; searchParams: SP };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const s = await getSite((await params).slug);
  return s ? { title: s.businessName, description: s.tagline, robots: s.sampleNotice ? { index: false } : undefined } : {};
}

export default async function SitePage({ params, searchParams }: Props) {
  const { ctx, draft } = await loadSiteCtx((await params).slug, searchParams);
  return <SiteShell ctx={ctx} draft={draft}><SiteHome ctx={ctx} /></SiteShell>;
}
