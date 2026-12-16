/**
 * Site chat assistant. First pass = free, rule-based FAQ engine that ONLY answers from the
 * business's own data (never invents). Anything it can't match falls back to "call/text the shop".
 *
 * Plug-in point for a real AI model later: implement ChatEngine on the server
 * (e.g. /api/public/sites/[slug]/chat reading an env var like AI_API_KEY), pass the same
 * site facts as context, and keep faqEngine as the fallback when no key is set.
 */
import type { PublicSite, Variant } from "./types";
import { DAYS, DAY_LABELS } from "./types";
import { PLAYBOOKS } from "./playbooks";
import { directionsUrl, fmtRange, hasPayment, nowIn, openStatus, telHref } from "./util";

export interface ChatLink { label: string; href: string }
export interface ChatReply { text: string; links?: ChatLink[]; known: boolean }
export interface ChatContext { site: PublicSite; v: Variant; base: string; q: string }
export interface ChatEngine { answer(question: string, ctx: ChatContext): ChatReply | Promise<ChatReply> }

const has = (s: string, words: string[]) => words.some((w) => s.includes(w));

export function quickReplies(ctx: ChatContext): string[] {
  const { site, v } = ctx;
  const out = ["Hours", "Where are you?"];
  if (v.modules.services && site.services.length) out.push(site.services.some((s) => s.price) ? "Prices" : "What do you carry?");
  if (v.modules.booking || v.modules.quoteForm) out.push(PLAYBOOKS[site.industry].bookingMode === "quote" ? "Get a quote" : "Book");
  if (v.modules.payments) out.push("How can I pay?");
  if (v.modules.loyalty) out.push("Punch card");
  return out;
}

function fallback(site: PublicSite): ChatReply {
  const links: ChatLink[] = [];
  if (site.phone) { links.push({ label: `Call ${site.phone}`, href: telHref(site.phone) }); links.push({ label: "Text the shop", href: `sms:${site.phone.replace(/[^\d+]/g, "")}` }); }
  return { known: false, text: `I'm not sure about that one, and I don't want to guess. ${site.phone ? "The shop can answer it fast:" : "Please ask the shop directly."}`, links };
}

export const faqEngine: ChatEngine = {
  answer(question, ctx) {
    const { site, v, base, q } = ctx;
    const s = question.toLowerCase().trim();
    const pb = PLAYBOOKS[site.industry];
    const book = site.bookingUrl || `${base}/book${q}`;

    // specific service by name
    const svc = site.services.find((x) => s.includes(x.name.toLowerCase()) || x.name.toLowerCase().split(/[\s&'/]+/).filter((w) => w.length > 3).some((w) => s.includes(w)));
    if (svc && v.modules.services) {
      const price = svc.price ? ` ${svc.priceIsSample ? "Sample price: " : ""}${svc.price}${svc.priceIsSample ? " (confirm with the shop)." : "."}` : "";
      return { known: true, text: `Yes, we offer ${svc.name}.${price}${svc.duration ? ` About ${svc.duration}.` : ""}`, links: v.modules.booking || v.modules.quoteForm ? [{ label: pb.bookingCta, href: book }] : [] };
    }
    if (s.includes("gift")) return fallback(site); // no data on gift cards: never guess
    if (v.modules.team && site.team.length) {
      const m = site.team.find((t) => s.includes(t.name.toLowerCase().split(" ")[0]));
      if (m || has(s, ["barber", "stylist", "who", "team", "staff"])) {
        if (m) {
          const days = DAYS.filter((d) => m.schedule[d]).map((d) => DAY_LABELS[d].slice(0, 3)).join(", ");
          return { known: true, text: `${m.name}${m.role ? ` (${m.role})` : ""} works ${days || "by appointment"}${m.scheduleIsSample ? " (sample schedule, confirm with the shop)" : ""}.${m.specialties.length ? ` Specialties: ${m.specialties.join(", ")}.` : ""}`, links: v.modules.teamPages && v.layout === "multi" ? [{ label: `${m.name.split(" ")[0]}'s page`, href: `${base}/team/${m.slug}${q}` }] : [] };
        }
        return { known: true, text: `Our ${(pb.teamLabel || "team").toLowerCase()}: ${site.team.map((t) => t.name).join(", ")}.`, links: v.modules.teamPages && v.layout === "multi" ? [{ label: "See who's in today", href: `${base}/team${q}` }] : [] };
      }
    }
    if (has(s, ["punch", "reward", "loyal", "check in", "check-in", "checkin", "free cut", "points"])) {
      if (!v.modules.loyalty) return fallback(site);
      return { known: true, text: `Every ${site.loyalty.punchesNeeded}th visit gets you a ${site.loyalty.reward.toLowerCase()}. Check in with your phone number and the code at the counter.`, links: [{ label: "Check in / my card", href: `${base}/checkin${q}` }] };
    }
    if (has(s, ["hour", "open", "close", "today", "tomorrow", "sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "weekend", "when"])) {
      const st = openStatus(site.hours, site.timezone);
      const today = nowIn(site.timezone).day;
      const lines = DAYS.map((d) => `${DAY_LABELS[d].slice(0, 3)}: ${fmtRange(site.hours[d])}${d === today ? " (today)" : ""}`).join("\n");
      return { known: true, text: `${st.label}.\n${lines}` };
    }
    if (has(s, ["where", "address", "location", "located", "direction", "map", "find you", "parking"])) {
      if (!site.address) return fallback(site);
      return { known: true, text: `We're at ${site.address}.${s.includes("parking") ? " I don't have parking details, so call the shop to ask." : ""}`, links: [{ label: "Get directions", href: directionsUrl(site.address) }] };
    }
    if (/\b(pay|paying|payment|cash|cards?|credit|debit|zelle|venmo|cashapp|cash app|apple pay|tip|tips|deposit)\b/.test(s)) {
      const methods = site.badges.filter((b) => /cash|card|zelle|venmo|apple|pay/i.test(b));
      const p = site.payment || {};
      const links: ChatLink[] = [];
      if (v.modules.payments && hasPayment(p)) links.push({ label: p.linkLabel || "Pay / deposit / tip", href: `${base}${q}#pay` });
      const parts = [methods.length ? `The shop takes: ${methods.join(", ")}.` : "", p.zelle ? `Zelle: ${p.zelle}.` : "", p.cashapp ? `Cash App: $${p.cashapp.replace(/^\$/, "")}.` : "", p.venmo ? `Venmo: @${p.venmo.replace(/^@/, "")}.` : ""].filter(Boolean);
      if (!parts.length && !links.length) return fallback(site);
      return { known: true, text: parts.join(" ") || "You can pay online here:", links };
    }
    if (has(s, ["book", "appointment", "reserv", "schedule", "quote", "estimate", "available", "walk in", "walk-in"])) {
      if (!(v.modules.booking || v.modules.quoteForm)) return { ...fallback(site), text: "Online booking isn't set up for this shop. Give them a call:" };
      return { known: true, text: pb.bookingMode === "quote" ? "Send a quick quote request and the shop will get back to you." : "You can request a time online and the shop confirms by text.", links: [{ label: pb.bookingCta, href: book }, ...(site.phone ? [{ label: "Call instead", href: telHref(site.phone) }] : [])] };
    }
    if (has(s, ["price", "cost", "how much", "menu", "service", "what do you", "carry", "sell", "offer"])) {
      if (!v.modules.services || !site.services.length) return fallback(site);
      const list = site.services.map((x) => `• ${x.name}${x.price ? `: ${x.price}` : ""}`).join("\n");
      const sample = site.services.some((x) => x.priceIsSample && x.price) ? "\n(Sample prices, confirm with the shop.)" : "";
      return { known: true, text: `${list}${sample}`, links: [{ label: "See the full list", href: `${base}${q}#services` }] };
    }
    if (has(s, ["deal", "special", "discount", "sale", "promo"])) {
      if (!v.modules.deals || !site.deals.length) return fallback(site);
      return { known: true, text: site.deals.map((d) => `• ${d.title}${d.detail ? `: ${d.detail}` : ""}`).join("\n"), links: [{ label: "See deals", href: `${base}${q}#deals` }] };
    }
    if (has(s, ["review", "rating", "yelp", "google", "stars"])) {
      if (!v.modules.reviews) return fallback(site);
      const r = site.ratings.map((x) => `${x.rating}★ on ${x.label} (${x.count} reviews)`).join(", ");
      return { known: true, text: r ? `Customers rate us ${r}.` : "See what customers say:", links: [{ label: "Read reviews", href: `${base}${q}#reviews` }] };
    }
    if (has(s, ["phone", "call", "number", "contact", "text", "email"])) {
      if (!site.phone) return fallback(site);
      return { known: true, text: `You can reach the shop at ${site.phone}.`, links: [{ label: "Call", href: telHref(site.phone) }, { label: "Text", href: `sms:${site.phone.replace(/[^\d+]/g, "")}` }] };
    }
    if (has(s, ["hi", "hello", "hey", "yo"]) && s.length < 12) return { known: true, text: `Hi! I can help with hours, location, ${v.modules.services ? "services, " : ""}${v.modules.booking || v.modules.quoteForm ? "booking, " : ""}and more. What do you need?` };
    return fallback(site);
  },
};
