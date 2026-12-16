import { NextResponse } from "next/server";
import { listLeads, putLead } from "@/lib/store";
import type { Lead } from "@/lib/types";
import { nowIso, uid } from "@/lib/util";
import { categoryForNiche } from "@/lib/niches";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ leads: await listLeads() });
}

export async function POST(req: Request) {
  const b = (await req.json().catch(() => ({}))) as Partial<Lead>;
  if (!b.name) return NextResponse.json({ error: "Name required" }, { status: 400 });
  const existing = b.osmId ? (await listLeads()).find((l) => l.osmId === b.osmId) : undefined;
  if (existing) return NextResponse.json({ lead: existing, duplicate: true });
  const now = nowIso();
  const lead: Lead = {
    id: uid(10), osmId: b.osmId, name: b.name, niche: b.niche || "", category: b.category || categoryForNiche(b.niche || "", b.name), area: b.area || "", address: b.address || "",
    phone: b.phone || "", website: b.website || "", social: b.social || "", cashOnly: !!b.cashOnly, lat: b.lat, lon: b.lon,
    status: "New", notes: "", followUp: "", createdAt: now, updatedAt: now,
  };
  try {
    await putLead(lead);
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Save failed" }, { status: 500 });
  }
  return NextResponse.json({ lead });
}
