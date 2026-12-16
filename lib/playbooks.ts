/**
 * Industry playbook engine (rule-based, no AI). For each industry it says:
 * which modules make sense, the 3 packages (Starter / Pro / Premium) to show the
 * owner, which one usually sells and why, the owner-side tools they'll use every
 * week (retention), and suggested automations.
 */
import type { FeatureSet, IndustryId, Lead, ModuleId, ModuleSet, Service, Site, StyleId, Variant, VariantId } from "./types";
import { MODULES } from "./types";
import { emptySchedule, nowIso, schedule, slugify, uid } from "./util";

export interface Automation {
  id: string;
  name: string;
  trigger: string;
  channel: "sms" | "email";
  delayHours: number;
  template: string; // {customer} {business} {link} {review_link}
  why: string;
}

export interface Playbook {
  id: IndustryId;
  label: string;
  nicheMatch: string[]; // lowercase substrings of a lead's niche
  heroImage: string;
  accent: string;
  bookingMode: "appointment" | "quote" | "reservation";
  bookingCta: string;
  teamLabel?: string; // only industries where people matter (barbers, stylists)
  tagline: string;
  services: { name: string; price: string; photo?: string }[];
  allowed: ModuleId[];
  packages: [Omit<Variant, "id">, Omit<Variant, "id">, Omit<Variant, "id">];
  recommended: VariantId;
  why: string;
  ownerTools: string[];
  automations: Automation[];
  loyaltyReward: string;
  /** Default per-business switches. Punch card is OFF by default everywhere. */
  features?: Partial<FeatureSet>;
  deals?: { title: string; detail?: string }[];
}

const mods = (on: ModuleId[]): ModuleSet => Object.fromEntries(MODULES.map((m) => [m, on.includes(m)])) as ModuleSet;
const VISUAL: ModuleId[] = ["services", "gallery", "reviews", "hours", "contact", "payments"]; // every site: photos, reviews, pay button

const REVIEW_REQUEST: Automation = {
  id: "review-request", name: "Review request", trigger: "1 day after a visit/job is marked done", channel: "sms", delayHours: 24,
  template: "Thanks for choosing {business}, {customer}! If you have 30 seconds, a quick review helps us a ton: {review_link}",
  why: "More 5-star reviews = more calls from Google Maps. Owners see this pay off within weeks.",
};
const BOOKING_CONFIRM: Automation = {
  id: "booking-confirm", name: "Request received", trigger: "Instantly when someone books/requests", channel: "sms", delayHours: 0,
  template: "Hi {customer}, {business} got your request! We'll confirm your time shortly. Questions? Just reply.",
  why: "Customers know they were heard, so they don't call a competitor.",
};

export const PLAYBOOKS: Record<IndustryId, Playbook> = {
  barber: {
    id: "barber", loyaltyReward: "Free cut", label: "Barbershop", nicheMatch: ["barber"], heroImage: "/img/hero-barber.jpg", accent: "#c8a45d",
    bookingMode: "appointment", bookingCta: "Book a cut", teamLabel: "Barbers",
    tagline: "Fresh cuts, clean fades, good conversation.",
    services: [
      { name: "Men's Cut", price: "$30", photo: "/img/svc-classic.jpg" },
      { name: "Skin Fade", price: "$35", photo: "/img/svc-fade.jpg" },
      { name: "Beard Trim & Line-up", price: "$20", photo: "/img/svc-beard.jpg" },
      { name: "Kids Cut", price: "$25", photo: "/img/svc-kids.jpg" },
    ],
    allowed: [...VISUAL, "loyalty", "servicePhotos", "customerPhotos", "team", "teamPages", "booking"],
    packages: [
      { tier: "Starter", style: "clean", layout: "single", modules: mods([...VISUAL, "booking"]), priceHint: "$250 one-time", monthlyHint: "$25/mo", pitch: "One clean page: prices, photos, reviews, hours, a book button." },
      { tier: "Pro", style: "luxe", layout: "multi", modules: mods(["loyalty", ...VISUAL, "servicePhotos", "team", "teamPages", "booking"]), priceHint: "$450 one-time", monthlyHint: "$39/mo", pitch: "Photo price menu + a page for every barber showing who's in today, with booking per barber." },
      { tier: "Premium", style: "luxe", layout: "multi", modules: mods(["loyalty", ...VISUAL, "servicePhotos", "team", "teamPages", "booking", "customerPhotos"]), priceHint: "$700 one-time", monthlyHint: "$59/mo", pitch: "Everything in Pro + customer photo wall, owner app, automatic review requests and reminders." },
    ],
    recommended: "b",
    why: "Barbershop clients pick a barber, not a shop. A page per barber with live 'in today' status and online booking cuts the phone tag, and it's the feature owners can't get from a basic Google listing.",
    ownerTools: ["Update prices from your phone", "Set each barber's weekly schedule (drives 'On now')", "See and confirm booking requests", "Approve customer photos before they go live", "Approve / hide reviews"],
    automations: [BOOKING_CONFIRM,
      { id: "reminder", name: "Appointment reminder", trigger: "2 hours before the appointment", channel: "sms", delayHours: -2, template: "Reminder: your cut at {business} is coming up today. Reply C to cancel.", why: "Fewer no-shows = more money per chair." },
      REVIEW_REQUEST,
      { id: "rebook", name: "Time for a fresh cut", trigger: "3 weeks after last visit", channel: "sms", delayHours: 504, template: "Hey {customer}, it's been about 3 weeks. Ready for a fresh cut? Book here: {link}", why: "Brings regulars back on schedule." },
    ],
  },
  salon: {
    id: "salon", loyaltyReward: "Free blowout", label: "Hair / Beauty Salon", nicheMatch: ["salon", "beauty", "hair", "nail"], heroImage: "/img/hero-salon.jpg", accent: "#d16ba5",
    bookingMode: "appointment", bookingCta: "Book an appointment", teamLabel: "Stylists",
    tagline: "Look good, feel better.",
    services: [{ name: "Women's Cut & Style", price: "$55" }, { name: "Color", price: "from $90" }, { name: "Blowout", price: "$40" }, { name: "Brows", price: "$18" }],
    allowed: [...VISUAL, "loyalty", "servicePhotos", "customerPhotos", "team", "teamPages", "booking"],
    packages: [
      { tier: "Starter", style: "clean", layout: "single", modules: mods([...VISUAL, "booking"]), priceHint: "$250 one-time", monthlyHint: "$25/mo", pitch: "Clean page with services, photos, reviews and booking." },
      { tier: "Pro", style: "clean", layout: "multi", modules: mods(["loyalty", ...VISUAL, "servicePhotos", "team", "teamPages", "booking"]), priceHint: "$450 one-time", monthlyHint: "$39/mo", pitch: "Stylist pages with schedules and booking per stylist." },
      { tier: "Premium", style: "luxe", layout: "multi", modules: mods(["loyalty", ...VISUAL, "servicePhotos", "team", "teamPages", "booking", "customerPhotos"]), priceHint: "$700 one-time", monthlyHint: "$59/mo", pitch: "Pro + client photo wall, reminders and review requests." },
    ],
    recommended: "b",
    why: "Salon clients follow their stylist. Stylist pages + booking turn Instagram followers into appointments.",
    ownerTools: ["Update service prices", "Manage stylist schedules", "Confirm booking requests", "Approve client photos and reviews"],
    automations: [BOOKING_CONFIRM, { id: "reminder", name: "Appointment reminder", trigger: "1 day before", channel: "sms", delayHours: -24, template: "Reminder: your appointment at {business} is tomorrow. Reply C to cancel.", why: "Fewer no-shows." }, REVIEW_REQUEST],
  },
  auto: {
    id: "auto", loyaltyReward: "Free oil change", label: "Auto Repair", nicheMatch: ["auto repair", "mechanic", "car repair", "tire"], heroImage: "/img/hero-auto.jpg", accent: "#dc2626",
    bookingMode: "appointment", bookingCta: "Request a service appointment",
    tagline: "Honest repairs. Fair prices. Done right the first time.",
    services: [{ name: "Check Engine Diagnostics", price: "Call for quote" }, { name: "Brakes", price: "Free inspection" }, { name: "Oil Change", price: "from $49" }, { name: "A/C Repair", price: "Call for quote" }],
    allowed: [...VISUAL, "loyalty", "booking", "quoteForm", "servicePhotos"],
    packages: [
      { tier: "Starter", style: "bold", layout: "single", modules: mods([...VISUAL, "booking"]), priceHint: "$250 one-time", monthlyHint: "$25/mo", pitch: "Bold one-pager: services, shop photos, reviews, request an appointment." },
      { tier: "Pro", style: "bold", layout: "single", modules: mods([...VISUAL, "booking", "quoteForm", "servicePhotos"]), priceHint: "$400 one-time", monthlyHint: "$35/mo", pitch: "Adds a free-quote form (year/make/model + problem) and service photos." },
      { tier: "Premium", style: "clean", layout: "multi", modules: mods(["loyalty", ...VISUAL, "booking", "quoteForm", "servicePhotos"]), priceHint: "$600 one-time", monthlyHint: "$49/mo", pitch: "Pro + owner inbox, service reminders and review requests." },
    ],
    recommended: "b",
    why: "Car owners shop for trust and a price range. Reviews up top plus a quote form gets them to reach out instead of calling 5 shops.",
    ownerTools: ["Quote/appointment inbox", "Update services & starting prices", "Add shop photos", "Approve reviews"],
    automations: [BOOKING_CONFIRM, REVIEW_REQUEST, { id: "service-due", name: "Service reminder", trigger: "Every 3 months after an oil change", channel: "sms", delayHours: 2160, template: "Hi {customer}, you're about due for an oil change at {business}. Book here: {link}", why: "Repeat business on autopilot." }],
  },
  body: {
    id: "body", loyaltyReward: "$50 off your next job", label: "Auto Body / Collision", nicheMatch: ["body", "collision", "paint"], heroImage: "/img/hero-body.jpg", accent: "#2563eb",
    bookingMode: "quote", bookingCta: "Get a free estimate",
    tagline: "Collision repair and paint that looks factory-new.",
    services: [{ name: "Collision Repair", price: "Free estimate" }, { name: "Paint & Refinish", price: "Free estimate" }, { name: "Dent Repair", price: "from $150" }, { name: "Insurance Claims Help", price: "Free" }],
    allowed: [...VISUAL, "beforeAfter", "quoteForm", "booking"],
    packages: [
      { tier: "Starter", style: "bold", layout: "single", modules: mods([...VISUAL, "quoteForm"]), priceHint: "$250 one-time", monthlyHint: "$25/mo", pitch: "One page with photos, reviews and an estimate request." },
      { tier: "Pro", style: "bold", layout: "single", modules: mods([...VISUAL, "quoteForm", "beforeAfter"]), priceHint: "$450 one-time", monthlyHint: "$39/mo", pitch: "Adds a before/after gallery and photo-estimate form (customer sends damage photo)." },
      { tier: "Premium", style: "clean", layout: "multi", modules: mods([...VISUAL, "quoteForm", "beforeAfter", "booking"]), priceHint: "$650 one-time", monthlyHint: "$55/mo", pitch: "Pro + owner inbox, status updates and review requests." },
    ],
    recommended: "b",
    why: "Body work sells on proof. Before/after photos plus a 'send a photo, get an estimate' form beat any competitor with just a phone number.",
    ownerTools: ["Estimate inbox (with customer damage photos)", "Upload before/after pairs", "Approve reviews"],
    automations: [BOOKING_CONFIRM, { id: "estimate-followup", name: "Estimate follow-up", trigger: "2 days after an estimate with no reply", channel: "sms", delayHours: 48, template: "Hi {customer}, just checking in on your estimate from {business}. Want to get it scheduled?", why: "Wins back estimates that went cold." }, REVIEW_REQUEST],
  },
  plumbing_hvac: {
    id: "plumbing_hvac", loyaltyReward: "Free drain cleaning", label: "Plumbing / HVAC", nicheMatch: ["plumb", "hvac", "heating", "air condition", "roof"], heroImage: "/img/hero-plumbing.jpg", accent: "#0ea5e9",
    bookingMode: "quote", bookingCta: "Request a free quote",
    tagline: "Fast, licensed, local. Fixed right the first time.",
    services: [{ name: "Leak & Drain Repair", price: "Free quote" }, { name: "Water Heaters", price: "Free quote" }, { name: "AC & Heating Repair", price: "Free quote" }, { name: "Repiping", price: "Free quote" }],
    allowed: [...VISUAL, "quoteForm", "serviceArea", "emergency", "beforeAfter"],
    packages: [
      { tier: "Starter", style: "clean", layout: "single", modules: mods([...VISUAL, "quoteForm"]), priceHint: "$250 one-time", monthlyHint: "$25/mo", pitch: "One page: services, job photos, reviews, quote request." },
      { tier: "Pro", style: "clean", layout: "single", modules: mods([...VISUAL, "quoteForm", "serviceArea", "emergency"]), priceHint: "$450 one-time", monthlyHint: "$39/mo", pitch: "Adds a 24/7 emergency call banner and the cities you serve (great for Google)." },
      { tier: "Premium", style: "bold", layout: "multi", modules: mods([...VISUAL, "quoteForm", "serviceArea", "emergency", "beforeAfter"]), priceHint: "$700 one-time", monthlyHint: "$59/mo", pitch: "Pro + before/after jobs, quote inbox, follow-ups and review requests." },
    ],
    recommended: "b",
    why: "People search 'plumber near me' in a panic. A big tap-to-call emergency banner, service-area list and quote form capture those jobs.",
    ownerTools: ["Quote request inbox", "Edit service area", "Add job photos", "Approve reviews"],
    automations: [BOOKING_CONFIRM, { id: "quote-followup", name: "Quote follow-up", trigger: "2 days after a quote with no answer", channel: "sms", delayHours: 48, template: "Hi {customer}, it's {business}. Still need help with that job? We can usually come out this week.", why: "Closes more quotes." }, REVIEW_REQUEST, { id: "maintenance", name: "Yearly maintenance", trigger: "11 months after a job", channel: "sms", delayHours: 8040, template: "Hi {customer}, time for your yearly check-up with {business}? Book: {link}", why: "Recurring revenue." }],
  },
  landscaping: {
    id: "landscaping", loyaltyReward: "Free month of maintenance", label: "Landscaping", nicheMatch: ["landscap", "garden", "tree", "lawn"], heroImage: "/img/hero-landscaping.jpg", accent: "#16a34a",
    bookingMode: "quote", bookingCta: "Get a free estimate",
    tagline: "Beautiful yards, reliable crews.",
    services: [{ name: "Weekly Maintenance", price: "from $120/mo" }, { name: "Drought-Tolerant Makeovers", price: "Free estimate" }, { name: "Irrigation", price: "Free estimate" }, { name: "Tree Trimming", price: "Free estimate" }],
    allowed: [...VISUAL, "beforeAfter", "quoteForm", "serviceArea"],
    packages: [
      { tier: "Starter", style: "clean", layout: "single", modules: mods([...VISUAL, "quoteForm"]), priceHint: "$250 one-time", monthlyHint: "$25/mo", pitch: "Photos, services, reviews and an estimate form." },
      { tier: "Pro", style: "clean", layout: "single", modules: mods([...VISUAL, "quoteForm", "beforeAfter", "serviceArea"]), priceHint: "$450 one-time", monthlyHint: "$39/mo", pitch: "Before/after yard transformations + service area." },
      { tier: "Premium", style: "bold", layout: "multi", modules: mods([...VISUAL, "quoteForm", "beforeAfter", "serviceArea"]), priceHint: "$650 one-time", monthlyHint: "$55/mo", pitch: "Pro + estimate inbox, follow-ups, seasonal promos." },
    ],
    recommended: "b",
    why: "Yard work sells on transformations. Before/after photos do the selling; the estimate form books the visit.",
    ownerTools: ["Estimate inbox", "Upload before/after pairs", "Approve reviews"],
    automations: [BOOKING_CONFIRM, REVIEW_REQUEST, { id: "seasonal", name: "Seasonal promo", trigger: "Start of spring and fall", channel: "sms", delayHours: 0, template: "Hi {customer}, {business} is booking spring cleanups now. Want a spot?", why: "Fills slow months." }],
  },
  restaurant: {
    id: "restaurant", loyaltyReward: "Free meal", label: "Restaurant", nicheMatch: ["restaurant", "food", "cafe", "taco", "bar", "pub"], heroImage: "/img/hero-restaurant.jpg", accent: "#ea580c",
    bookingMode: "reservation", bookingCta: "Reserve / order ahead",
    tagline: "Made fresh, served with love.",
    services: [{ name: "House Special", price: "$14" }, { name: "Street Tacos (3)", price: "$9" }, { name: "Family Platter", price: "$32" }, { name: "Horchata", price: "$4" }],
    allowed: [...VISUAL, "loyalty", "servicePhotos", "booking", "customerPhotos"],
    packages: [
      { tier: "Starter", style: "clean", layout: "single", modules: mods([...VISUAL, "booking"]), priceHint: "$250 one-time", monthlyHint: "$25/mo", pitch: "Menu, food photos, reviews, hours, reserve/call." },
      { tier: "Pro", style: "luxe", layout: "single", modules: mods([...VISUAL, "servicePhotos", "booking"]), priceHint: "$400 one-time", monthlyHint: "$35/mo", pitch: "Photo menu (dish photos) + reservation/catering requests." },
      { tier: "Premium", style: "luxe", layout: "multi", modules: mods(["loyalty", ...VISUAL, "servicePhotos", "booking", "customerPhotos"]), priceHint: "$600 one-time", monthlyHint: "$49/mo", pitch: "Pro + customer food photo wall and review requests." },
    ],
    recommended: "b",
    why: "People decide where to eat from photos of the food. A photo menu the owner updates themselves beats a blurry Yelp menu.",
    ownerTools: ["Update menu & prices", "Reservation / catering inbox", "Approve customer photos", "Approve reviews"],
    automations: [BOOKING_CONFIRM, REVIEW_REQUEST],
  },
  smoke: {
    id: "smoke", loyaltyReward: "10% off your next visit", label: "Smoke / Vape / Hookah (storefront only)",
    nicheMatch: ["smoke", "vape", "hookah", "tobacco"], heroImage: "/img/hero-general.jpg", accent: "#7c3aed",
    bookingMode: "appointment", bookingCta: "Visit us",
    tagline: "Your neighborhood shop. Must be 21+ to enter.",
    // General stock categories only: no products, flavors, nicotine/CBD/THC listings, no prices.
    services: [{ name: "Glass", price: "" }, { name: "Accessories", price: "" }, { name: "Rolling papers", price: "" }, { name: "Lighters & torches", price: "" }, { name: "Hookah supplies", price: "" }],
    allowed: ["services", "gallery", "reviews", "hours", "contact", "ageGate", "deals", "loyalty"],
    packages: [
      { tier: "Starter", style: "clean", layout: "single", modules: mods(["ageGate", "services", "gallery", "hours", "contact", "reviews"]), priceHint: "$200 one-time", monthlyHint: "$20/mo", pitch: "Storefront page: 21+ gate, store photos, what you carry, hours, map, reviews." },
      { tier: "Pro", style: "bold", layout: "single", modules: mods(["ageGate", "services", "gallery", "hours", "contact", "reviews", "deals", "loyalty"]), priceHint: "$350 one-time", monthlyHint: "$29/mo", pitch: "Adds a deals board the owner updates and an optional punch card." },
      { tier: "Premium", style: "luxe", layout: "single", modules: mods(["ageGate", "services", "gallery", "hours", "contact", "reviews", "deals", "loyalty"]), priceHint: "$450 one-time", monthlyHint: "$39/mo", pitch: "Pro with a premium dark look and owner app for deals, photos and reviews." },
    ],
    recommended: "b",
    why: "These shops can't sell online, so the site's job is getting people through the door: hours, directions, store photos and a weekly deals board. No checkout, no product or flavor listings.",
    ownerTools: ["Update weekly deals", "Add store photos", "Approve reviews", "Update hours"],
    automations: [REVIEW_REQUEST],
    features: { booking: false, payments: false },
    deals: [{ title: "Sample deal", detail: "Weekly specials posted here by the shop." }],
  },
  general: {
    id: "general", loyaltyReward: "Free service", label: "General Local Business", nicheMatch: [], heroImage: "/img/hero-general.jpg", accent: "#4f46e5",
    bookingMode: "appointment", bookingCta: "Request an appointment",
    tagline: "Proudly serving the San Fernando Valley.",
    services: [{ name: "Service one", price: "" }, { name: "Service two", price: "" }, { name: "Service three", price: "" }],
    allowed: [...VISUAL, "booking", "quoteForm", "serviceArea", "servicePhotos"],
    packages: [
      { tier: "Starter", style: "clean", layout: "single", modules: mods([...VISUAL, "booking"]), priceHint: "$250 one-time", monthlyHint: "$25/mo", pitch: "Clean page with photos, reviews and a request form." },
      { tier: "Pro", style: "clean", layout: "single", modules: mods([...VISUAL, "booking", "servicePhotos", "serviceArea"]), priceHint: "$400 one-time", monthlyHint: "$35/mo", pitch: "Adds service photos and service area." },
      { tier: "Premium", style: "bold", layout: "multi", modules: mods([...VISUAL, "booking", "quoteForm", "servicePhotos", "serviceArea"]), priceHint: "$600 one-time", monthlyHint: "$49/mo", pitch: "Pro + quote form, owner inbox and review requests." },
    ],
    recommended: "b",
    why: "Photos and reviews build trust; an easy request form turns visitors into customers.",
    ownerTools: ["Request inbox", "Update services", "Approve reviews"],
    automations: [BOOKING_CONFIRM, REVIEW_REQUEST],
  },
};

export const INDUSTRY_LIST = Object.values(PLAYBOOKS);

export function industryForNiche(niche: string): IndustryId {
  const n = niche.toLowerCase();
  if (n.includes("barber")) return "barber";
  if (n.includes("salon")) return "salon"; // "Salons/Barbers" without a barber hint
  for (const p of INDUSTRY_LIST) if (p.nicheMatch.some((m) => n.includes(m))) return p.id;
  return "general";
}

/** Barber vs salon from the business name when the niche is "Salons/Barbers". */
export function industryForLead(lead: Pick<Lead, "niche" | "name">): IndustryId {
  if (/barber/i.test(lead.niche) && /salon/i.test(lead.niche)) return /salon|beauty|nail|spa/i.test(lead.name) ? "salon" : "barber";
  return industryForNiche(lead.niche);
}

export function defaultFeatures(pb: Playbook): FeatureSet {
  return { booking: true, payments: true, reviews: true, loyalty: false, appInstall: true, chat: true, ...pb.features };
}

/** The variant as it actually renders: package modules AND the business's on/off switches. */
export function effectiveVariant(site: Pick<Site, "features" | "industry">, v: Variant): Variant {
  const f = site.features;
  const allowed = PLAYBOOKS[site.industry].allowed;
  const m = { ...v.modules };
  for (const k of Object.keys(m) as ModuleId[]) if (!allowed.includes(k)) m[k] = false;
  if (!f.booking) { m.booking = false; m.quoteForm = false; }
  if (!f.payments) m.payments = false;
  if (!f.reviews) m.reviews = false;
  // Punch card is an optional add-on for ANY business: one switch turns it on across all 3 options.
  m.loyalty = !!f.loyalty;
  return { ...v, modules: m };
}
export const loyaltyOn = (site: Pick<Site, "features">) => !!site.features.loyalty;

export function buildVariants(pb: Playbook): Variant[] {
  const ids: VariantId[] = ["a", "b", "c"];
  return pb.packages.map((p, i) => ({ ...p, id: ids[i], modules: { ...p.modules } }));
}

export function newSite(input: { businessName: string; industry?: IndustryId; lead?: Lead }): Site {
  const industry = input.industry || (input.lead ? industryForLead(input.lead) : "general");
  const pb = PLAYBOOKS[industry];
  const now = nowIso();
  const services: Service[] = pb.services.map((s) => ({ id: uid(), name: s.name, price: s.price, priceIsSample: true, photo: s.photo }));
  return {
    slug: slugify(input.businessName),
    leadId: input.lead?.id,
    industry,
    businessName: input.businessName,
    tagline: pb.tagline,
    about: "",
    phone: input.lead?.phone || "",
    address: input.lead?.address || "",
    accentColor: pb.accent,
    heroImage: pb.heroImage,
    timezone: "America/Los_Angeles",
    hours: schedule({ start: "09:00", end: "15:00" }, ["sat"], schedule({ start: "09:00", end: "18:00" }, ["mon", "tue", "wed", "thu", "fri"])),
    services,
    gallery: [{ id: uid(), url: pb.heroImage, caption: "Sample photo", source: "shop", status: "approved", isSample: true, addedAt: now }],
    reviews: [
      { id: uid(), author: "Sample review", rating: 5, text: "Placeholder: real customer reviews go here once the owner approves them.", source: "sample", status: "approved" },
    ],
    ratings: [],
    team: [],
    payment: {},
    reviewLinks: {},
    features: defaultFeatures(pb),
    deals: (pb.deals || []).map((d) => ({ id: uid(), ...d })),
    loyalty: { punchesNeeded: 10, reward: pb.loyaltyReward, code: String(Math.floor(1000 + Math.random() * 9000)) },
    badges: [],
    variants: buildVariants(pb),
    defaultVariant: pb.recommended,
    automations: Object.fromEntries(pb.automations.map((a) => [a.id, false])),
    sampleNotice: "Sample site: photos, prices and reviews are placeholders until confirmed with the business.",
    pin: String(Math.floor(1000 + Math.random() * 9000)),
    inbox: [],
    outbox: [],
    published: true,
    showcase: false,
    createdAt: now,
    updatedAt: now,
  };
}

export function newTeamMember(name = "New team member") {
  return {
    slug: slugify(name) + "-" + uid(3),
    name,
    role: "",
    specialties: [] as string[],
    schedule: schedule({ start: "10:00", end: "18:00" }, ["tue", "wed", "thu", "fri", "sat"], emptySchedule()),
  };
}

/** Fill gaps in older / hand-written site JSON so pages never crash. */
export function normalizeSite(s: Partial<Site> & { slug: string; businessName: string }): Site {
  const industry = (s.industry && PLAYBOOKS[s.industry] ? s.industry : "general") as IndustryId;
  const pb = PLAYBOOKS[industry];
  const now = nowIso();
  const variants = s.variants?.length === 3 ? s.variants.map((v) => ({ ...v, modules: { ...mods([]), ...v.modules } })) : buildVariants(pb);
  return {
    leadId: s.leadId, industry, slug: s.slug, businessName: s.businessName,
    tagline: s.tagline ?? pb.tagline, about: s.about ?? "", phone: s.phone ?? "", address: s.address ?? "",
    serviceArea: s.serviceArea, accentColor: s.accentColor || pb.accent, heroImage: s.heroImage ?? pb.heroImage,
    bookingUrl: s.bookingUrl, timezone: s.timezone || "America/Los_Angeles", hours: s.hours || emptySchedule(),
    services: s.services || [], gallery: (s.gallery || []).map((g) => ({ ...g, status: g.status || "approved" })),
    reviews: s.reviews || [], ratings: s.ratings || [], team: s.team || [], payment: s.payment || {}, reviewLinks: s.reviewLinks || {},
    features: { ...defaultFeatures(pb), ...s.features }, deals: s.deals || [],
    loyalty: { punchesNeeded: s.loyalty?.punchesNeeded || 10, reward: s.loyalty?.reward || pb.loyaltyReward, code: s.loyalty?.code },
    members: s.members || [], badges: s.badges || [],
    variants, defaultVariant: s.defaultVariant || pb.recommended,
    automations: s.automations || Object.fromEntries(pb.automations.map((a) => [a.id, false])),
    sampleNotice: s.sampleNotice, pin: s.pin, inbox: s.inbox || [], outbox: s.outbox || [],
    published: s.published ?? true, showcase: s.showcase ?? false, demo: s.demo,
    createdAt: s.createdAt || now, updatedAt: s.updatedAt || now,
  };
}

export function styleLabel(s: StyleId) {
  return { luxe: "Luxe dark", bold: "Bold industrial", clean: "Clean light" }[s];
}

const HOOKS: Record<IndustryId, string> = {
  barber: "customers can see which barber is in today and book with them online, so you're not stuck on the phone mid-cut",
  salon: "clients can book their stylist online and see your work",
  auto: "people can see your reviews and send a quote request with their car's year, make and model",
  body: "customers can send a photo of the damage for an estimate, and see your before-and-after work",
  plumbing_hvac: "there's a big tap-to-call emergency button and a free-quote form for the people searching 'plumber near me'",
  landscaping: "your before-and-after yards do the selling and people can request an estimate",
  restaurant: "people can see photos of your food and request reservations or catering",
  smoke: "people can see your hours, store photos, what you carry and this week's deals before they drive over",
  general: "customers can find you, see your reviews, and send a request any time",
};

export function pitchScript(name: string, link: string, industry: IndustryId) {
  return `Hi, is this ${name}? My name is Daniel, I'm local here in the Valley. I noticed ${name} doesn't really have a website, so I put together a free sample. It has your photos, reviews and hours, and ${HOOKS[industry]}.

Can I text you the link? Here it is: ${link}

There are three options in there, side by side. No pressure at all. If you like one, I can get it live under your own name, and you get a simple owner app to update prices, photos and reviews yourself.`;
}
