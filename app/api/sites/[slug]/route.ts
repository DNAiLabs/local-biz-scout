import { NextResponse } from "next/server";
import { deleteSite, getSite, putSite } from "@/lib/store";
import type { Site } from "@/lib/types";
import { nowIso } from "@/lib/util";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ slug: string }> };

export async function GET(_: Request, { params }: Ctx) {
  const site = await getSite((await params).slug);
  return site ? NextResponse.json({ site }) : NextResponse.json({ error: "Not found" }, { status: 404 });
}

export async function PUT(req: Request, { params }: Ctx) {
  const slug = (await params).slug;
  const existing = await getSite(slug);
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const b = (await req.json().catch(() => null)) as Site | null;
  if (!b || !b.businessName) return NextResponse.json({ error: "Invalid site" }, { status: 400 });
  // Server-owned data never comes from the editor: inbox, outbox, loyalty members.
  // New pending reviews/photos submitted while the editor was open are kept.
  const keepNew = <T extends { id: string; status: string }>(server: T[], mine: T[]) =>
    [...server.filter((x) => x.status === "pending" && !mine.some((m) => m.id === x.id)), ...mine];
  const site: Site = {
    ...existing, ...b, slug,
    inbox: existing.inbox, outbox: existing.outbox, members: existing.members,
    reviews: keepNew(existing.reviews, b.reviews || []),
    gallery: keepNew(existing.gallery, b.gallery || []),
    createdAt: existing.createdAt, updatedAt: nowIso(),
  };
  try {
    await putSite(site);
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Save failed" }, { status: 500 });
  }
  return NextResponse.json({ site });
}

/** Small updates from the lead view, e.g. flipping one feature switch. */
export async function PATCH(req: Request, { params }: Ctx) {
  const site = await getSite((await params).slug);
  if (!site) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const b = (await req.json().catch(() => ({}))) as { features?: Partial<Site["features"]> };
  if (b.features) site.features = { ...site.features, ...b.features };
  site.updatedAt = nowIso();
  try { await putSite(site); } catch (e) { return NextResponse.json({ error: e instanceof Error ? e.message : "Save failed" }, { status: 503 }); }
  return NextResponse.json({ site });
}

export async function DELETE(_: Request, { params }: Ctx) {
  try {
    await deleteSite((await params).slug);
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Delete failed" }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
