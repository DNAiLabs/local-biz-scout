export const LEAD_STATUSES = ["New", "Contacted", "Interested", "Sold", "Not interested"] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number];

export interface Lead {
  id: string;
  osmId?: string;
  name: string;
  niche: string;
  category?: string; // outreach bucket: Barber, Auto repair, Smoke / Vape / Hookah, Food truck, Gym / Boxing, Bar...
  area: string;
  address: string;
  phone: string;
  website: string; // "" when none
  social?: string;
  cashOnly?: boolean; // Daniel's flag (auto-suggested from listing text)
  lat?: number;
  lon?: number;
  status: LeadStatus;
  notes: string;
  followUp: string; // YYYY-MM-DD or ""
  siteSlug?: string;
  createdAt: string;
  updatedAt: string;
}

/* ---------------- Industry + visual style ---------------- */
export const INDUSTRIES = ["barber", "salon", "auto", "body", "plumbing_hvac", "landscaping", "restaurant", "smoke", "general"] as const;
export type IndustryId = (typeof INDUSTRIES)[number];

export const STYLES = ["luxe", "bold", "clean"] as const;
export type StyleId = (typeof STYLES)[number];

/** Every building block a site can switch on. A playbook decides which ones make sense per industry. */
export const MODULES = [
  "services", "servicePhotos", "gallery", "beforeAfter", "customerPhotos", "reviews",
  "team", "teamPages", "hours", "contact", "booking", "quoteForm", "serviceArea", "emergency", "payments", "loyalty", "ageGate", "deals",
] as const;
export type ModuleId = (typeof MODULES)[number];
export type ModuleSet = Record<ModuleId, boolean>;

export const MODULE_LABELS: Record<ModuleId, string> = {
  services: "Services & prices",
  servicePhotos: "Photo per service",
  gallery: "Photo gallery",
  beforeAfter: "Before / after gallery",
  customerPhotos: "Customer photos (owner approves)",
  reviews: "Reviews",
  team: "Team section (live on/off)",
  teamPages: "Page per team member",
  hours: "Hours + open-now badge",
  contact: "Map & contact",
  booking: "Online booking / reservation requests",
  quoteForm: "Free quote request form",
  serviceArea: "Service area",
  emergency: "24/7 emergency banner",
  payments: "Pay / deposit / tip button",
  loyalty: "Digital punch card (loyalty)",
  ageGate: "21+ age gate",
  deals: "Deals / specials",
};

export type VariantId = "a" | "b" | "c";
export interface Variant {
  id: VariantId;
  tier: "Starter" | "Pro" | "Premium";
  style: StyleId;
  layout: "single" | "multi";
  modules: ModuleSet;
  priceHint: string; // what Daniel charges, e.g. "$300 one-time"
  monthlyHint: string; // e.g. "$29/mo hosting + updates"
  pitch: string;
}

/* ---------------- Site content ---------------- */
export const DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;
export type Day = (typeof DAYS)[number];
export const DAY_LABELS: Record<Day, string> = {
  mon: "Monday", tue: "Tuesday", wed: "Wednesday", thu: "Thursday", fri: "Friday", sat: "Saturday", sun: "Sunday",
};
export interface TimeRange { start: string; end: string } // 24h "HH:MM"
export type WeeklySchedule = Record<Day, TimeRange | null>;

export interface Service {
  id: string;
  name: string;
  price: string;
  priceIsSample?: boolean;
  duration?: string;
  description?: string;
  photo?: string;
}

export interface GalleryItem {
  id: string;
  url: string;
  beforeUrl?: string; // set => before/after pair
  caption?: string;
  source: "shop" | "customer";
  status: "approved" | "pending";
  isSample?: boolean;
  addedAt: string;
}

export interface Review {
  id: string;
  author: string;
  rating: number; // 1-5
  text: string;
  source: "google" | "yelp" | "customer" | "sample";
  status: "approved" | "pending";
  date?: string;
}

export interface RatingSummary { label: string; rating: number; count: number; url?: string }

export interface TeamMember {
  slug: string;
  name: string;
  role?: string;
  photo?: string;
  bio?: string;
  specialties: string[];
  schedule: WeeklySchedule;
  scheduleIsSample?: boolean;
  bookingUrl?: string;
  phone?: string;
  instagram?: string;
}

export interface BookingRequest {
  id: string;
  kind: "appointment" | "quote" | "reservation";
  name: string;
  phone: string;
  email?: string;
  service?: string;
  member?: string;
  preferred?: string;
  partySize?: string;
  photoUrl?: string;
  message?: string;
  status: "new" | "confirmed" | "done" | "declined";
  createdAt: string;
}

export interface OutboxMessage {
  id: string;
  automation: string;
  to: string;
  channel: "sms" | "email";
  body: string;
  sendAfter: string;
  status: "queued-stub";
}

/** Payment links only: no SDKs, no keys, no card data on our site. */
export interface PaymentInfo {
  linkUrl?: string; // Square / Stripe Payment Link, PayPal.me, etc.
  linkLabel?: string; // button text, default "Pay / Leave a deposit / Tip"
  zelle?: string; // email or phone shown for Zelle
  cashapp?: string; // $cashtag
  venmo?: string; // @username
  note?: string; // e.g. "Deposits hold your appointment"
}

/**
 * Per-business master switches (Daniel decides case by case). A feature that is off
 * is hidden on every option of the site, whatever the package includes.
 */
export const FEATURES = ["booking", "payments", "reviews", "loyalty", "appInstall", "chat"] as const;
export type FeatureId = (typeof FEATURES)[number];
export type FeatureSet = Record<FeatureId, boolean>;
export const FEATURE_LABELS: Record<FeatureId, string> = {
  booking: "Booking / quote requests",
  payments: "Pay / deposit / tip button",
  reviews: "Reviews",
  loyalty: "Punch card",
  appInstall: "Install as phone app",
  chat: "Chat assistant (FAQ bot)",
};

export interface Deal { id: string; title: string; detail?: string }

export interface ReviewLinks { google?: string; yelp?: string }

/** Loyalty settings (public part). The counter code is private. */
export interface LoyaltySettings {
  punchesNeeded: number; // e.g. 10
  reward: string; // e.g. "Free cut"
  code?: string; // PRIVATE: shop's counter code; stripped from public pages
}

/** One loyalty member. Phone number only, nothing else. */
export interface LoyaltyMember {
  phone: string; // digits only
  punches: number; // confirmed punches on the current card
  pending: number; // check-ins without the counter code, waiting for owner to confirm
  rewardsRedeemed: number;
  lastPunchAt?: string;
  lastCheckinAt?: string;
  joinedAt: string;
}

export interface Site {
  slug: string;
  leadId?: string;
  industry: IndustryId;
  businessName: string;
  tagline: string;
  about: string;
  phone: string;
  address: string;
  serviceArea?: string;
  accentColor: string;
  heroImage?: string;
  bookingUrl?: string; // optional external booking (Square, Booksy...). Blank = built-in request form.
  timezone: string;
  hours: WeeklySchedule;
  services: Service[];
  gallery: GalleryItem[];
  reviews: Review[];
  ratings: RatingSummary[];
  team: TeamMember[];
  payment: PaymentInfo;
  reviewLinks: ReviewLinks;
  features: FeatureSet;
  deals: Deal[];
  loyalty: LoyaltySettings;
  badges: string[]; // "20+ years in Canoga Park", "Cash · Zelle · Cards"
  variants: Variant[];
  defaultVariant: VariantId;
  automations: Record<string, boolean>;
  sampleNotice?: string;
  /* private (never sent to public pages) */
  pin?: string;
  inbox?: BookingRequest[];
  outbox?: OutboxMessage[];
  members?: LoyaltyMember[];
  /* publishing */
  published: boolean;
  showcase: boolean;
  demo?: boolean;
  createdAt: string;
  updatedAt: string;
}

export type PublicSite = Omit<Site, "pin" | "inbox" | "outbox" | "members">;
