import "server-only";
import type { Niche } from "./niches";
import { NICHE_FILTERS } from "./niches";

const OVERPASS_ENDPOINTS = ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter", "https://overpass.private.coffee/api/interpreter"];

function userAgent() {
  const contact = process.env.CONTACT_EMAIL || "github.com/DNAiLabs/local-biz-scout";
  return `LocalBizScout/2.0 (personal lead tool; ${contact})`;
}

export interface Place {
  osmId: string;
  name: string;
  address: string;
  phone: string;
  website: string;
  social: string;
  lat: number;
  lon: number;
  category: string;
  cashOnly: boolean; // suggested from OSM payment tags / listing text
}

export async function geocode(area: string): Promise<{ lat: number; lon: number; label: string }> {
  const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=us&q=${encodeURIComponent(area)}`;
  const res = await fetch(url, {
    headers: { "User-Agent": userAgent(), "Accept-Language": "en" },
    signal: AbortSignal.timeout(12000),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Could not look up that area (Nominatim ${res.status}).`);
  const data = (await res.json()) as { lat: string; lon: string; display_name: string }[];
  if (!data.length) throw new Error(`Couldn't find "${area}". Try a city or ZIP, like "Reseda, CA" or "91356".`);
  return { lat: Number(data[0].lat), lon: Number(data[0].lon), label: data[0].display_name };
}

function buildQuery(niche: Niche, lat: number, lon: number, radiusM: number) {
  const around = `(around:${radiusM},${lat},${lon})`;
  const parts = NICHE_FILTERS[niche].map((f) => `  nwr${f}${around};`).join("\n");
  return `[out:json][timeout:25];\n(\n${parts}\n);\nout center tags 300;`;
}

type OsmEl = { type: string; id: number; lat?: number; lon?: number; center?: { lat: number; lon: number }; tags?: Record<string, string> };

async function runOverpass(query: string): Promise<OsmEl[]> {
  let lastErr: unknown;
  for (const endpoint of OVERPASS_ENDPOINTS) {
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "User-Agent": userAgent(), "Content-Type": "application/x-www-form-urlencoded" },
        body: "data=" + encodeURIComponent(query),
        signal: AbortSignal.timeout(28000),
        cache: "no-store",
      });
      if (!res.ok) throw new Error(`${new URL(endpoint).host} answered ${res.status}`);
      const body = await res.text();
      if (!body.trim().startsWith("{")) throw new Error(`${new URL(endpoint).host} is busy or rate-limiting`);
      const json = JSON.parse(body) as { elements?: OsmEl[] };
      return json.elements || [];
    } catch (e) {
      lastErr = e;
    }
  }
  throw new Error(`OpenStreetMap search is busy right now (${lastErr instanceof Error ? lastErr.message : "error"}). Try again in a minute.`);
}

/** "Cash only" hints: OSM payment tags, or listing text (description/note/name) that says cash only. */
export function looksCashOnly(t: Record<string, string>): boolean {
  if (t["payment:cash_only"] === "yes") return true;
  const cards = ["payment:cards", "payment:credit_cards", "payment:debit_cards"].map((k) => t[k]);
  if (t["payment:cash"] === "yes" && cards.every((v) => v === "no") && cards.some((v) => v === "no")) return true;
  const text = [t.description, t.note, t.name, t["payment:note"]].filter(Boolean).join(" ");
  return isCashOnlyText(text);
}
export function isCashOnlyText(text: string) {
  return /\bcash[\s-]*only\b|\bonly cash\b|\bno cards?\b|\bno credit cards?\b/i.test(text);
}

function toPlace(el: OsmEl): Place | null {
  const t = el.tags || {};
  const name = t.name || t.brand;
  if (!name) return null;
  const street = [t["addr:housenumber"], t["addr:street"]].filter(Boolean).join(" ");
  const cityLine = [t["addr:city"], [t["addr:state"], t["addr:postcode"]].filter(Boolean).join(" ")].filter(Boolean).join(", ");
  const address = [street, cityLine].filter(Boolean).join(", ") || t["addr:full"] || "";
  const website = t.website || t["contact:website"] || t.url || "";
  const social = t["contact:facebook"] || t.facebook || t["contact:instagram"] || t.instagram || "";
  const lat = el.lat ?? el.center?.lat ?? 0;
  const lon = el.lon ?? el.center?.lon ?? 0;
  const category = t.shop || t.craft || t.amenity || t.office || "";
  return { osmId: `${el.type}/${el.id}`, name, address, phone: t.phone || t["contact:phone"] || "", website, social, lat, lon, category, cashOnly: looksCashOnly(t) };
}

/** Priority: no website first. Cash-only is a flag + filter only; it does not change the order. */
export function priority(p: { website?: string }) {
  return p.website ? 0 : 1;
}

export async function searchPlaces(area: string, niche: Niche, radiusKm: number) {
  const center = await geocode(area);
  const radius = Math.min(Math.max(radiusKm, 1), 25) * 1000;
  const els = await runOverpass(buildQuery(niche, center.lat, center.lon, radius));
  const seen = new Set<string>();
  const places: Place[] = [];
  for (const el of els) {
    const p = toPlace(el);
    if (!p) continue;
    const key = `${p.name.toLowerCase()}|${p.address.toLowerCase()}`;
    if (seen.has(key) || seen.has(p.osmId)) continue;
    seen.add(key);
    seen.add(p.osmId);
    places.push(p);
  }
  places.sort((a, b) => priority(b) - priority(a) || a.name.localeCompare(b.name));
  return { center, places };
}
