/**
 * Loyalty punch cards. Storage goes through the same StorageAdapter as everything
 * else: members live on the site record (site.members, private). With the file
 * adapter (local) or Upstash (Vercel) it persists; on read-only demo storage the
 * check-in page shows a labeled sample card instead.
 */
import type { LoyaltyMember, Site } from "./types";
import { normPhone, nowIso } from "./util";

export const MIN_HOURS_BETWEEN_PUNCHES = 12;

export function findMember(site: Site, phone: string) {
  const p = normPhone(phone);
  return (site.members || []).find((m) => m.phone === p) || null;
}

export function ensureMember(site: Site, phone: string): LoyaltyMember {
  const p = normPhone(phone);
  site.members = site.members || [];
  let m = site.members.find((x) => x.phone === p);
  if (!m) {
    m = { phone: p, punches: 0, pending: 0, rewardsRedeemed: 0, joinedAt: nowIso() };
    site.members.unshift(m);
  }
  return m;
}

export type CheckinResult =
  | { kind: "punched"; member: LoyaltyMember }
  | { kind: "pending"; member: LoyaltyMember }
  | { kind: "too-soon"; member: LoyaltyMember }
  | { kind: "bad-code" };

/** With the right counter code: +1 punch (max one per 12h). Without a code: queued for the owner to confirm. */
export function checkIn(site: Site, phone: string, code: string | undefined): CheckinResult {
  const now = Date.now();
  if (code && site.loyalty.code && code.trim() !== site.loyalty.code) return { kind: "bad-code" };
  const m = ensureMember(site, phone);
  if (code && site.loyalty.code) {
    if (m.lastPunchAt && now - Date.parse(m.lastPunchAt) < MIN_HOURS_BETWEEN_PUNCHES * 3600_000) return { kind: "too-soon", member: m };
    m.punches = Math.min(m.punches + 1, site.loyalty.punchesNeeded);
    m.lastPunchAt = m.lastCheckinAt = nowIso();
    return { kind: "punched", member: m };
  }
  if (m.lastCheckinAt && m.pending > 0 && now - Date.parse(m.lastCheckinAt) < MIN_HOURS_BETWEEN_PUNCHES * 3600_000) return { kind: "pending", member: m };
  m.pending = Math.min(m.pending + 1, 3);
  m.lastCheckinAt = nowIso();
  return { kind: "pending", member: m };
}

export function confirmPending(site: Site, phone: string) {
  const m = findMember(site, phone);
  if (!m || m.pending <= 0) return;
  m.pending -= 1;
  m.punches = Math.min(m.punches + 1, site.loyalty.punchesNeeded);
  m.lastPunchAt = nowIso();
}
export function addPunch(site: Site, phone: string) {
  const m = ensureMember(site, phone);
  m.punches = Math.min(m.punches + 1, site.loyalty.punchesNeeded);
  m.lastPunchAt = nowIso();
}
export function rejectPending(site: Site, phone: string) {
  const m = findMember(site, phone);
  if (m) m.pending = 0;
}
export function redeem(site: Site, phone: string) {
  const m = findMember(site, phone);
  if (!m) return;
  m.punches = 0;
  m.rewardsRedeemed += 1;
}
export function removeMember(site: Site, phone: string) {
  site.members = (site.members || []).filter((m) => m.phone !== normPhone(phone));
}

/** Shared admin actions used by both Daniel's dashboard and the shop's owner app. */
export function applyLoyaltyAction(site: Site, action: string, b: Record<string, unknown>): string | null {
  const phone = String(b.phone || "");
  switch (action) {
    case "confirm": confirmPending(site, phone); return null;
    case "reject": rejectPending(site, phone); return null;
    case "punch": if (normPhone(phone).length < 7) return "Enter a phone number"; addPunch(site, phone); return null;
    case "redeem": redeem(site, phone); return null;
    case "remove": removeMember(site, phone); return null;
    case "settings": {
      const n = Math.round(Number(b.punchesNeeded));
      site.loyalty = {
        punchesNeeded: n >= 2 && n <= 50 ? n : site.loyalty.punchesNeeded,
        reward: typeof b.reward === "string" && b.reward.trim() ? b.reward.trim().slice(0, 80) : site.loyalty.reward,
        code: typeof b.code === "string" && /^[A-Za-z0-9]{3,8}$/.test(b.code.trim()) ? b.code.trim().toUpperCase() : site.loyalty.code,
      };
      return null;
    }
    default: return "Unknown loyalty action";
  }
}
