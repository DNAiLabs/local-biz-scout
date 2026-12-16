import type { Day, PublicSite, Site, TeamMember, TimeRange, WeeklySchedule } from "./types";
import { DAYS } from "./types";

export function uid(len = 8): string {
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  let s = "";
  for (let i = 0; i < len; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return s;
}

export function slugify(input: string): string {
  return (
    input.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/['’]/g, "")
      .replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "site"
  );
}

export const nowIso = () => new Date().toISOString();

/** Remove private fields and anything not approved before sending to a public page. */
export function toPublic(site: Site): PublicSite {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { pin, inbox, outbox, members, ...rest } = site;
  const approved = rest.reviews.filter((r) => r.status === "approved");
  const real = approved.filter((r) => r.source !== "sample");
  return {
    ...rest,
    loyalty: { punchesNeeded: rest.loyalty.punchesNeeded, reward: rest.loyalty.reward },
    gallery: rest.gallery.filter((g) => g.status === "approved"),
    // Sample reviews only show until the first real review is approved.
    reviews: real.length ? real : approved,
  };
}

export function emptySchedule(): WeeklySchedule {
  return { mon: null, tue: null, wed: null, thu: null, fri: null, sat: null, sun: null };
}
export function schedule(range: TimeRange | null, days: Day[], base = emptySchedule()): WeeklySchedule {
  const s = { ...base };
  for (const d of days) s[d] = range ? { ...range } : null;
  return s;
}

export function fmtTime(hhmm: string): string {
  const [h, m] = hhmm.split(":").map(Number);
  if (Number.isNaN(h)) return hhmm;
  const ampm = h >= 12 ? "pm" : "am";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return m ? `${h12}:${String(m).padStart(2, "0")}${ampm}` : `${h12}${ampm}`;
}
export const fmtRange = (r: TimeRange | null) => (r ? `${fmtTime(r.start)} – ${fmtTime(r.end)}` : "Closed");

const toMin = (hhmm: string) => { const [h, m] = hhmm.split(":").map(Number); return h * 60 + (m || 0); };

export function nowIn(timezone: string, date = new Date()): { day: Day; minutes: number } {
  const opts: Intl.DateTimeFormatOptions = { weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" };
  let parts: Intl.DateTimeFormatPart[];
  try { parts = new Intl.DateTimeFormat("en-US", { ...opts, timeZone: timezone }).formatToParts(date); }
  catch { parts = new Intl.DateTimeFormat("en-US", opts).formatToParts(date); }
  const wd = (parts.find((p) => p.type === "weekday")?.value || "Mon").toLowerCase().slice(0, 3) as Day;
  const h = Number(parts.find((p) => p.type === "hour")?.value || 0) % 24;
  const m = Number(parts.find((p) => p.type === "minute")?.value || 0);
  return { day: DAYS.includes(wd) ? wd : "mon", minutes: h * 60 + m };
}

export type LiveStatus = { state: "on" | "later" | "done" | "off"; label: string };
export function liveStatus(sched: WeeklySchedule, timezone: string, date = new Date()): LiveStatus {
  const { day, minutes } = nowIn(timezone, date);
  const r = sched[day];
  if (!r) return { state: "off", label: "Off today" };
  if (minutes < toMin(r.start)) return { state: "later", label: `In today at ${fmtTime(r.start)}` };
  if (minutes < toMin(r.end)) return { state: "on", label: `On now · until ${fmtTime(r.end)}` };
  return { state: "done", label: "Done for today" };
}
export function openStatus(hours: WeeklySchedule, timezone: string): LiveStatus {
  const st = liveStatus(hours, timezone);
  if (st.state === "on") return { state: "on", label: st.label.replace("On now", "Open now") };
  if (st.state === "later") return { state: "later", label: st.label.replace("In today", "Opens today") };
  return { state: st.state, label: "Closed now" };
}

export const telHref = (phone: string) => `tel:${phone.replace(/[^\d+]/g, "")}`;
export const mapEmbedUrl = (a: string) => `https://maps.google.com/maps?q=${encodeURIComponent(a)}&z=15&output=embed`;
export const directionsUrl = (a: string) => `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(a)}`;

export function memberBookHref(site: PublicSite, base: string, q: string, m?: TeamMember): string {
  if (m?.bookingUrl) return m.bookingUrl;
  if (site.bookingUrl) return site.bookingUrl;
  const sep = q ? "&" : "?";
  return `${base}/book${q}${m ? `${sep}member=${encodeURIComponent(m.slug)}` : ""}`;
}

export function fillTemplate(t: string, vars: Record<string, string>) {
  return t.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? `{${k}}`);
}

export function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("");
}

export function cashAppUrl(tag: string) { return `https://cash.app/$${tag.replace(/^\$/, "").trim()}`; }
export function venmoUrl(user: string) { return `https://venmo.com/u/${user.replace(/^@/, "").trim()}`; }
export function hasPayment(p: { linkUrl?: string; zelle?: string; cashapp?: string; venmo?: string } | undefined) {
  return !!(p && (p.linkUrl || p.zelle || p.cashapp || p.venmo));
}

export function normPhone(p: string) {
  const d = p.replace(/\D/g, "");
  return d.length === 11 && d.startsWith("1") ? d.slice(1) : d;
}
export function fmtPhone(d: string) {
  return d.length === 10 ? `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}` : d;
}
export function newCode() {
  return String(Math.floor(1000 + Math.random() * 9000));
}
