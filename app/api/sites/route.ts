import { NextResponse } from "next/server";
import { getLead, listSites, putLead, putSite, uniqueSlug } from "@/lib/store";
import { newSite } from "@/lib/playbooks";
import type { IndustryId } from "@/lib/types";
import { nowIso, slugify } from "@/lib/util";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ sites: await listSites() });
}

/** Create a draft site, optionally from a lead. */
export async function POST(req: Request) {
  const b = (await req.json().catch(() => ({}))) as { leadId?: string; businessName?: string; industry?: IndustryId };
  const lead = b.leadId ? await getLead(b.leadId) : null;
  const name = b.businessName || lead?.name;
  if (!name) return NextResponse.json({ error: "Business name required" }, { status: 400 });
  const site = newSite({ businessName: name, industry: b.industry, lead: lead || undefined });
  site.slug = await uniqueSlug(slugify(name));
  try {
    await putSite(site);
    if (lead) await putLead({ ...lead, siteSlug: site.slug, updatedAt: nowIso() });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Save failed" }, { status: 500 });
  }
  return NextResponse.json({ site });
}
