import { notFound } from "next/navigation";
import { getLead, getSite } from "@/lib/store";
import LeadDetail from "./LeadDetail";

export const dynamic = "force-dynamic";

export default async function LeadPage({ params }: { params: Promise<{ id: string }> }) {
  const lead = await getLead((await params).id);
  if (!lead) notFound();
  const site = lead.siteSlug ? await getSite(lead.siteSlug) : null;
  return <LeadDetail initial={lead} site={site ? { slug: site.slug, pin: site.pin || "", industry: site.industry, defaultVariant: site.defaultVariant, loyalty: site.features.loyalty, variants: site.variants.map((v) => ({ id: v.id, tier: v.tier })) } : null} />;
}
