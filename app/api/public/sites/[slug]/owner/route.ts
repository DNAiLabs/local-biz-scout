import { NextResponse } from "next/server";
import { queueFor } from "@/lib/automations";
import { applyLoyaltyAction } from "@/lib/loyalty";
import { getSite, putSite } from "@/lib/store";
import { clientKey, throttled } from "@/lib/throttle";
import type { BookingRequest, Service, Site, WeeklySchedule } from "@/lib/types";
import { nowIso, uid } from "@/lib/util";

/**
 * Owner app API for ONE client site, protected by that site's PIN (not Daniel's admin password).
 * Body: { pin, action, ...payload }.
 */
export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ slug: string }> };

function ownerView(s: Site) {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { pin, ...rest } = s;
  return rest;
}

export async function POST(req: Request, { params }: Ctx) {
  const slug = (await params).slug;
  if (throttled(`owner:${slug}:${clientKey(req)}`, 60)) return NextResponse.json({ error: "Too many tries. Wait a few minutes." }, { status: 429 });
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown> & { pin?: string; action?: string };
  const site = await getSite(slug);
  if (!site || !site.pin || b.pin !== site.pin) {
    await new Promise((r) => setTimeout(r, 500));
    return NextResponse.json({ error: "Wrong PIN" }, { status: 401 });
  }
  const id = String(b.id || "");
  switch (b.action) {
    case "load":
      return NextResponse.json({ site: ownerView(site) });
    case "services":
      site.services = (b.services as Service[]).slice(0, 60).map((s) => ({ ...s, id: s.id || uid(), priceIsSample: false }));
      break;
    case "hours":
      site.hours = b.hours as WeeklySchedule;
      break;
    case "teamSchedule": {
      const m = site.team.find((t) => t.slug === b.member);
      if (m) { m.schedule = b.schedule as WeeklySchedule; m.scheduleIsSample = false; }
      break;
    }
    case "addPhoto": {
      const url = String(b.url || "");
      if (!/^https?:\/\//.test(url)) return NextResponse.json({ error: "Paste a full image link (https://...)." }, { status: 400 });
      site.gallery = [{ id: uid(), url, beforeUrl: b.beforeUrl ? String(b.beforeUrl) : undefined, caption: String(b.caption || "").slice(0, 140), source: "shop", status: "approved", addedAt: nowIso() }, ...site.gallery];
      break;
    }
    case "photoStatus":
      site.gallery = site.gallery.map((g) => (g.id === id ? { ...g, status: b.status === "approved" ? "approved" : "pending" } : g));
      break;
    case "removePhoto":
      site.gallery = site.gallery.filter((g) => g.id !== id);
      break;
    case "reviewStatus":
      site.reviews = site.reviews.map((r) => (r.id === id ? { ...r, status: b.status === "approved" ? "approved" : "pending" } : r));
      break;
    case "removeReview":
      site.reviews = site.reviews.filter((r) => r.id !== id);
      break;
    case "requestStatus": {
      const st = b.status as BookingRequest["status"];
      site.inbox = (site.inbox || []).map((r) => (r.id === id ? { ...r, status: st } : r));
      const r = site.inbox.find((x) => x.id === id);
      if (r && st === "done") site.outbox = [...queueFor(site, "request-done", r, `${new URL(req.url).origin}/p/${slug}`), ...(site.outbox || [])];
      break;
    }
    case "automation":
      site.automations = { ...site.automations, [String(b.automation)]: !!b.enabled };
      break;
    case "loyalty": {
      const e = applyLoyaltyAction(site, String(b.loyaltyAction || ""), b);
      if (e) return NextResponse.json({ error: e }, { status: 400 });
      break;
    }
    case "deals":
      site.deals = ((b.deals as { id?: string; title: string; detail?: string }[]) || []).slice(0, 20).filter((d) => d.title?.trim()).map((d) => ({ id: d.id || uid(), title: String(d.title).slice(0, 80), detail: d.detail ? String(d.detail).slice(0, 200) : undefined }));
      break;
    case "reviewLinks":
      site.reviewLinks = { google: String(b.google || "") || undefined, yelp: String(b.yelp || "") || undefined };
      break;
    case "clearOutbox":
      site.outbox = [];
      break;
    default:
      return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  }
  site.updatedAt = nowIso();
  try {
    await putSite(site);
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Save failed (storage not connected)" }, { status: 503 });
  }
  return NextResponse.json({ site: ownerView(site) });
}
