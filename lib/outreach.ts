import type { Lead } from "./types";
import { categoryForNiche } from "./niches";

export function todayLA() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles" }).format(new Date());
}
export const catOf = (l: Lead) => l.category || categoryForNiche(l.niche, l.name);

/**
 * Today's outreach: a handful of New leads spread across categories (round-robin),
 * no-website first, then oldest first, so nothing sits forever. Deterministic per day.
 */
export function todaysPicks(leads: Lead[], count = 5): Lead[] {
  const fresh = leads.filter((l) => l.status === "New" && !l.followUp);
  const byCat = new Map<string, Lead[]>();
  for (const l of fresh) {
    const c = catOf(l);
    if (!byCat.has(c)) byCat.set(c, []);
    byCat.get(c)!.push(l);
  }
  for (const list of byCat.values()) list.sort((a, b) => Number(!!a.website) - Number(!!b.website) || a.createdAt.localeCompare(b.createdAt));
  // rotate category order by day so a different category leads each day
  const cats = [...byCat.keys()].sort();
  const day = Math.floor(Date.now() / 86_400_000);
  const ordered = cats.map((_, i) => cats[(i + day) % cats.length]);
  const picks: Lead[] = [];
  while (picks.length < count && ordered.some((c) => byCat.get(c)!.length)) {
    for (const c of ordered) {
      const next = byCat.get(c)!.shift();
      if (next) picks.push(next);
      if (picks.length >= count) break;
    }
  }
  return picks;
}

export function followUpsDue(leads: Lead[]) {
  const t = todayLA();
  return leads.filter((l) => l.followUp && l.followUp <= t && l.status !== "Sold" && l.status !== "Not interested").sort((a, b) => a.followUp.localeCompare(b.followUp));
}
