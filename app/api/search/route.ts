import { NextResponse } from "next/server";
import { NICHES, type Niche } from "@/lib/niches";
import { searchPlaces } from "@/lib/overpass";

export const maxDuration = 60;
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { area?: string; niche?: string; radiusKm?: number };
  const area = (body.area || "").trim();
  if (!area) return NextResponse.json({ error: "Enter an area (city, neighborhood, or ZIP)." }, { status: 400 });
  if (!NICHES.includes(body.niche as Niche)) return NextResponse.json({ error: "Pick a niche." }, { status: 400 });
  try {
    const result = await searchPlaces(area, body.niche as Niche, Number(body.radiusKm) || 5);
    return NextResponse.json(result);
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Search failed" }, { status: 502 });
  }
}
