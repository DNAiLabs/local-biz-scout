import { NextResponse } from "next/server";
import { applyLoyaltyAction } from "@/lib/loyalty";
import { getSite, putSite } from "@/lib/store";
import { nowIso } from "@/lib/util";

/** Admin (Daniel): loyalty settings + member actions. Protected by middleware. */
export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ slug: string }> };

export async function GET(_: Request, { params }: Ctx) {
  const site = await getSite((await params).slug);
  if (!site) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ loyalty: site.loyalty, members: site.members || [] });
}

export async function POST(req: Request, { params }: Ctx) {
  const site = await getSite((await params).slug);
  if (!site) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const err = applyLoyaltyAction(site, String(b.action || ""), b);
  if (err) return NextResponse.json({ error: err }, { status: 400 });
  site.updatedAt = nowIso();
  try { await putSite(site); } catch (e) { return NextResponse.json({ error: e instanceof Error ? e.message : "Save failed" }, { status: 503 }); }
  return NextResponse.json({ loyalty: site.loyalty, members: site.members || [] });
}
