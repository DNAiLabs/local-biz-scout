import { NextResponse } from "next/server";
import { queueFor } from "@/lib/automations";
import { getSite, putSite } from "@/lib/store";
import { clientKey, throttled } from "@/lib/throttle";
import type { BookingRequest } from "@/lib/types";
import { nowIso, uid } from "@/lib/util";
import { PLAYBOOKS } from "@/lib/playbooks";

/** Public form posts from a client site: booking/quote/reservation requests, reviews, customer photos. */
export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ slug: string }> };

const str = (v: unknown, max = 500) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const isUrl = (u: string) => { try { return ["http:", "https:"].includes(new URL(u).protocol); } catch { return false; } };

export async function POST(req: Request, { params }: Ctx) {
  const slug = (await params).slug;
  if (throttled(`submit:${slug}:${clientKey(req)}`, 10)) return NextResponse.json({ error: "Too many submissions. Try again later." }, { status: 429 });
  const site = await getSite(slug);
  if (!site) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  if (str(b.website)) return NextResponse.json({ ok: true }); // honeypot
  const type = str(b.type, 20);

  if (type === "request" && !site.features.booking) return NextResponse.json({ error: "Online requests are off for this shop. Please call." }, { status: 400 });
  if (type === "review" && !site.features.reviews) return NextResponse.json({ error: "Reviews are off." }, { status: 400 });
  if (type === "request") {
    const name = str(b.name, 80), phone = str(b.phone, 40);
    if (!name || !phone) return NextResponse.json({ error: "Name and phone are required." }, { status: 400 });
    const photoUrl = str(b.photoUrl, 500);
    const r: BookingRequest = {
      id: uid(), kind: PLAYBOOKS[site.industry].bookingMode, name, phone, email: str(b.email, 120),
      service: str(b.service, 120), member: str(b.member, 80), preferred: str(b.preferred, 120), partySize: str(b.partySize, 10),
      photoUrl: photoUrl && isUrl(photoUrl) ? photoUrl : undefined, message: str(b.message, 1000), status: "new", createdAt: nowIso(),
    };
    site.inbox = [r, ...(site.inbox || [])].slice(0, 500);
    const origin = new URL(req.url).origin;
    site.outbox = [...queueFor(site, "request-received", r, `${origin}/p/${slug}`), ...(site.outbox || [])].slice(0, 500);
  } else if (type === "review") {
    const text = str(b.text, 600), author = str(b.author, 60) || "Customer";
    const rating = Math.min(5, Math.max(1, Number(b.rating) || 5));
    if (!text) return NextResponse.json({ error: "Write a few words." }, { status: 400 });
    site.reviews = [{ id: uid(), author, rating, text, source: "customer", status: "pending", date: nowIso().slice(0, 10) }, ...site.reviews];
  } else if (type === "photo") {
    const url = str(b.url, 500);
    if (!isUrl(url)) return NextResponse.json({ error: "Paste a full image link (https://...)." }, { status: 400 });
    site.gallery = [{ id: uid(), url, caption: str(b.caption, 140), source: "customer", status: "pending", addedAt: nowIso() }, ...site.gallery];
  } else {
    return NextResponse.json({ error: "Unknown form" }, { status: 400 });
  }
  site.updatedAt = nowIso();
  try {
    await putSite(site);
  } catch {
    return NextResponse.json({ error: "This sample site can't take submissions yet (storage not connected)." }, { status: 503 });
  }
  return NextResponse.json({ ok: true });
}
