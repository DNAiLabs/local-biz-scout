import { NextResponse } from "next/server";
import { checkIn, findMember } from "@/lib/loyalty";
import { getSite, putSite } from "@/lib/store";
import { clientKey, throttled } from "@/lib/throttle";
import { normPhone, nowIso } from "@/lib/util";

/** Public: customer checks in with phone (+ counter code) or looks up their card. Stores phone numbers only. */
export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ slug: string }> };

export async function POST(req: Request, { params }: Ctx) {
  const slug = (await params).slug;
  if (throttled(`loyalty:${slug}:${clientKey(req)}`, 15)) return NextResponse.json({ error: "Too many tries. Try again later." }, { status: 429 });
  const site = await getSite(slug);
  if (!site) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (!site.features.loyalty) return NextResponse.json({ error: "Loyalty isn't turned on for this shop." }, { status: 400 });
  const b = (await req.json().catch(() => ({}))) as { action?: string; phone?: string; code?: string };
  const phone = normPhone(String(b.phone || ""));
  if (phone.length < 10) return NextResponse.json({ error: "Enter your 10-digit phone number." }, { status: 400 });
  const needed = site.loyalty.punchesNeeded, reward = site.loyalty.reward;

  if (b.action === "status") {
    const m = findMember(site, phone);
    return NextResponse.json({ punches: m?.punches || 0, pending: m?.pending || 0, needed, reward, found: !!m });
  }

  const r = checkIn(site, phone, b.code ? String(b.code).toUpperCase() : undefined);
  if (r.kind === "bad-code") return NextResponse.json({ error: "That code doesn't match. Ask at the counter for today's code." }, { status: 400 });
  site.updatedAt = nowIso();
  try {
    await putSite(site);
  } catch {
    return NextResponse.json({ error: "demo", demo: true }, { status: 503 });
  }
  const m = r.member;
  const msg =
    r.kind === "punched" ? (m.punches >= needed ? `Card full! Show this screen for your ${reward}.` : "Punch added. See you next time!")
    : r.kind === "too-soon" ? "You already got a punch today. Come back next visit!"
    : "Check-in sent. The shop will confirm your punch.";
  return NextResponse.json({ kind: r.kind, message: msg, punches: m.punches, pending: m.pending, needed, reward });
}
