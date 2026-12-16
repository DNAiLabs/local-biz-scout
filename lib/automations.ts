import type { BookingRequest, OutboxMessage, Site } from "./types";
import { PLAYBOOKS } from "./playbooks";
import { fillTemplate, nowIso, uid } from "./util";

/**
 * STUB messaging: turned-on automations queue messages in site.outbox with
 * status "queued-stub". Nothing is actually sent. To go live later, add a
 * sender (e.g. Twilio / Resend) that drains the outbox; structure stays the same.
 */
export function queueFor(site: Site, event: "request-received" | "request-done", req: BookingRequest, siteUrl: string): OutboxMessage[] {
  const pb = PLAYBOOKS[site.industry];
  const wanted = event === "request-received" ? ["booking-confirm"] : ["review-request", "rebook", "service-due", "maintenance"];
  const out: OutboxMessage[] = [];
  for (const a of pb.automations) {
    if (!wanted.includes(a.id) || !site.automations[a.id]) continue;
    const reviewLink = site.ratings.find((r) => r.url)?.url || siteUrl;
    out.push({
      id: uid(), automation: a.name, to: req.phone, channel: a.channel,
      body: fillTemplate(a.template, { customer: req.name.split(" ")[0] || "there", business: site.businessName, link: siteUrl, review_link: reviewLink }),
      sendAfter: new Date(Date.now() + Math.max(a.delayHours, 0) * 3600_000).toISOString(),
      status: "queued-stub",
    });
  }
  return out;
}

export const stamp = nowIso;
