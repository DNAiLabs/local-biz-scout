import { NextResponse } from "next/server";
import { deleteLead, getLead, putLead } from "@/lib/store";
import { LEAD_STATUSES, type Lead } from "@/lib/types";
import { nowIso } from "@/lib/util";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

export async function GET(_: Request, { params }: Ctx) {
  const lead = await getLead((await params).id);
  return lead ? NextResponse.json({ lead }) : NextResponse.json({ error: "Not found" }, { status: 404 });
}

export async function PATCH(req: Request, { params }: Ctx) {
  const lead = await getLead((await params).id);
  if (!lead) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const b = (await req.json().catch(() => ({}))) as Partial<Lead>;
  const allowed: (keyof Lead)[] = ["name", "address", "phone", "website", "notes", "followUp", "siteSlug", "status", "niche", "cashOnly", "category"];
  const next: Lead = { ...lead };
  for (const k of allowed) if (b[k] !== undefined) (next as unknown as Record<string, unknown>)[k] = b[k];
  if (!LEAD_STATUSES.includes(next.status)) next.status = lead.status;
  next.cashOnly = !!next.cashOnly;
  next.updatedAt = nowIso();
  await putLead(next);
  return NextResponse.json({ lead: next });
}

export async function DELETE(_: Request, { params }: Ctx) {
  await deleteLead((await params).id);
  return NextResponse.json({ ok: true });
}
