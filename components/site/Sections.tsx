import type { PublicSite, TeamMember, Variant } from "@/lib/types";
import { DAYS, DAY_LABELS } from "@/lib/types";
import { PLAYBOOKS } from "@/lib/playbooks";
import { cashAppUrl, directionsUrl, fmtRange, hasPayment, mapEmbedUrl, memberBookHref, telHref, venmoUrl } from "@/lib/util";
import Img from "./Img";
import LiveBadge from "./LiveBadge";
import Stars from "./Stars";
import { CopyHandle, PhotoForm, RequestForm, ReviewForm } from "./Forms";
import { THEMES } from "./theme";

export type SiteCtx = { site: PublicSite; v: Variant; base: string; q: string; preview?: boolean };

const ext = (h: string) => h.startsWith("http");
export function Btn({ href, children, solid = true, light }: { href: string; children: React.ReactNode; solid?: boolean; light?: boolean }) {
  return (
    <a href={href} target={ext(href) ? "_blank" : undefined} rel={ext(href) ? "noopener noreferrer" : undefined}
      className={solid
        ? "inline-flex items-center justify-center rounded-md bg-[var(--accent)] px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-black/20 transition hover:brightness-110"
        : `inline-flex items-center justify-center rounded-md border px-5 py-3 text-sm font-semibold transition ${light ? "border-white/40 text-white hover:bg-white/10" : "border-current opacity-90 hover:opacity-100"}`}>
      {children}
    </a>
  );
}

export function Container({ children, id, className = "" }: { children: React.ReactNode; id?: string; className?: string }) {
  return <section id={id} className={`mx-auto max-w-6xl scroll-mt-20 px-5 py-14 sm:px-8 ${className}`}>{children}</section>;
}

export function Title({ ctx, children, sub, eyebrow }: { ctx: SiteCtx; children: React.ReactNode; sub?: string; eyebrow?: string }) {
  const th = THEMES[ctx.v.style];
  return (
    <div className="mb-8">
      {eyebrow && <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-[var(--accent)]">{eyebrow}</p>}
      <h2 className={`text-3xl sm:text-4xl ${th.heading}`}>{children}</h2>
      {sub && <p className={`mt-2 max-w-2xl ${th.muted}`}>{sub}</p>}
    </div>
  );
}

export function bookTarget(ctx: SiteCtx) {
  if (ctx.site.bookingUrl) return ctx.site.bookingUrl;
  return ctx.v.layout === "multi" ? `${ctx.base}/book${ctx.q}` : "#book";
}

export function EmergencyBar({ ctx }: { ctx: SiteCtx }) {
  if (!ctx.v.modules.emergency || !ctx.site.phone) return null;
  return (
    <a href={telHref(ctx.site.phone)} className="block bg-red-600 px-4 py-2 text-center text-sm font-bold text-white">
      24/7 Emergency? Tap to call now: {ctx.site.phone}
    </a>
  );
}

export function Hero({ ctx }: { ctx: SiteCtx }) {
  const { site, v } = ctx;
  const th = THEMES[v.style];
  const pb = PLAYBOOKS[site.industry];
  const wantsBooking = v.modules.booking || v.modules.quoteForm;
  return (
    <section className="relative isolate overflow-hidden text-white">
      <Img src={site.heroImage} alt="" className="absolute inset-0 -z-20 h-full w-full" />
      <div className={`absolute inset-0 -z-10 ${th.heroOverlay}`} />
      <div className="mx-auto flex min-h-[72vh] max-w-6xl flex-col justify-end px-5 pb-14 pt-28 sm:px-8 sm:pb-20">
        <div className="flex flex-wrap items-center gap-2">
          {v.modules.hours && <LiveBadge schedule={site.hours} timezone={site.timezone} kind="shop" />}
          {site.badges.slice(0, 2).map((b) => <span key={b} className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs font-medium ring-1 ring-white/20 backdrop-blur">{b}</span>)}
        </div>
        <h1 className={`mt-4 max-w-4xl text-5xl leading-[1.02] sm:text-7xl ${th.heading}`}>{site.businessName}</h1>
        {site.tagline && <p className="mt-4 max-w-2xl text-lg text-white/80 sm:text-xl">{site.tagline}</p>}
        {v.modules.reviews && site.ratings.length > 0 && (
          <div className="mt-5 flex flex-wrap gap-4 text-sm">
            {site.ratings.map((r) => (
              <span key={r.label} className="flex items-center gap-1.5"><Stars n={r.rating} /> <b>{r.rating}</b> <span className="text-white/70">on {r.label} · {r.count} reviews</span></span>
            ))}
          </div>
        )}
        <div className="mt-8 flex flex-wrap gap-3">
          {wantsBooking && <Btn href={bookTarget(ctx)}>{v.modules.quoteForm && !v.modules.booking ? "Get a free quote" : pb.bookingCta}</Btn>}
          {site.phone && <Btn href={telHref(site.phone)} solid={!wantsBooking} light>Call {site.phone}</Btn>}
        </div>
      </div>
    </section>
  );
}

export function ServicesMenu({ ctx }: { ctx: SiteCtx }) {
  const { site, v } = ctx;
  if (!v.modules.services || !site.services.length) return null;
  const th = THEMES[v.style];
  const photos = v.modules.servicePhotos;
  const anySample = site.services.some((s) => s.priceIsSample && s.price);
  const isMenu = site.industry === "restaurant";
  const storefront = site.industry === "smoke";
  return (
    <Container id="services">
      <Title ctx={ctx} eyebrow={isMenu ? "Menu" : storefront ? "In store" : "Services"} sub={storefront ? "In-store only. Stop by to see the full selection." : anySample ? "Sample prices shown. Confirm with the shop." : undefined}>
        {isMenu ? "What we're serving" : storefront ? "What we carry" : PLAYBOOKS[site.industry].bookingMode === "quote" ? "What we do" : "Menu & prices"}
      </Title>
      <div className={`grid gap-4 ${photos ? "sm:grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-3"}`}>
        {site.services.map((s) => (
          <div key={s.id} className={`group flex overflow-hidden rounded-2xl border ${th.border} ${th.card} ${photos ? "" : "p-5"}`}>
            {photos && <Img src={s.photo} alt={s.name} className="h-32 w-32 shrink-0 transition duration-500 group-hover:scale-105 sm:h-36 sm:w-36" />}
            <div className={`flex min-w-0 flex-1 flex-col justify-center ${photos ? "p-5" : ""}`}>
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="text-lg font-semibold">{s.name}</h3>
                {s.price && <span className="shrink-0 text-lg font-bold text-[var(--accent)]">{s.price}</span>}
              </div>
              {s.priceIsSample && s.price && <p className="text-[11px] uppercase tracking-wide text-amber-500">Sample price, confirm with shop</p>}
              {s.duration && <p className={`text-xs ${th.muted}`}>{s.duration}</p>}
              {s.description && <p className={`mt-1 text-sm ${th.muted}`}>{s.description}</p>}
            </div>
          </div>
        ))}
      </div>
    </Container>
  );
}

export function TeamCard({ ctx, m }: { ctx: SiteCtx; m: TeamMember }) {
  const th = THEMES[ctx.v.style];
  const linked = ctx.v.modules.teamPages && ctx.v.layout === "multi";
  const inner = (
    <>
      <div className="overflow-hidden"><Img src={m.photo} alt={m.name} fallbackName={m.name} className="aspect-[4/5] w-full transition duration-500 group-hover:scale-105" /></div>
      <div className="p-4">
        <h3 className="text-lg font-semibold">{m.name}</h3>
        {m.role && <p className={`text-sm ${th.muted}`}>{m.role}</p>}
        <div className="mt-3"><LiveBadge schedule={m.schedule} timezone={ctx.site.timezone} /></div>
        {m.specialties.length > 0 && <p className={`mt-3 text-xs ${th.muted}`}>{m.specialties.slice(0, 3).join(" · ")}</p>}
        {linked && <p className="mt-3 text-sm font-semibold text-[var(--accent)]">Schedule & booking →</p>}
      </div>
    </>
  );
  const cls = `group block overflow-hidden rounded-2xl border ${th.border} ${th.card} transition hover:-translate-y-1`;
  return linked ? <a href={`${ctx.base}/team/${m.slug}${ctx.q}`} className={cls}>{inner}</a> : <div className={cls}>{inner}</div>;
}

export function TeamGrid({ ctx }: { ctx: SiteCtx }) {
  const { site, v } = ctx;
  if (!v.modules.team || !site.team.length) return null;
  const label = PLAYBOOKS[site.industry].teamLabel || "Team";
  return (
    <Container id="team">
      <Title ctx={ctx} eyebrow={`Meet the ${label.toLowerCase()}`} sub="Live status updates from each person's weekly schedule.">Who&apos;s in today</Title>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">{site.team.map((m) => <TeamCard key={m.slug} ctx={ctx} m={m} />)}</div>
      {site.team.some((m) => m.scheduleIsSample) && <p className={`mt-4 text-xs ${THEMES[v.style].muted}`}>Sample schedules based on shop hours. The shop updates these in its owner app.</p>}
    </Container>
  );
}

export function GalleryGrid({ ctx, limit, withForm }: { ctx: SiteCtx; limit?: number; withForm?: boolean }) {
  const { site, v } = ctx;
  if (!v.modules.gallery && !v.modules.beforeAfter) return null;
  const th = THEMES[v.style];
  const pairs = v.modules.beforeAfter ? site.gallery.filter((g) => g.beforeUrl) : [];
  const photos = site.gallery.filter((g) => !g.beforeUrl && (g.source === "shop" || v.modules.customerPhotos));
  const shown = limit ? photos.slice(0, limit) : photos;
  return (
    <Container id="gallery">
      <Title ctx={ctx} eyebrow="Gallery" sub={v.modules.customerPhotos ? "Real results, including photos from our customers." : undefined}>
        {v.modules.beforeAfter ? "Before & after" : "Our work"}
      </Title>
      {pairs.length > 0 && (
        <div className="mb-6 grid gap-4 sm:grid-cols-2">
          {pairs.map((g) => (
            <figure key={g.id} className={`overflow-hidden rounded-2xl border ${th.border} ${th.card}`}>
              <div className="grid grid-cols-2">
                <div className="relative"><Img src={g.beforeUrl} alt="Before" className="aspect-square w-full" /><span className="absolute left-2 top-2 rounded bg-black/70 px-2 py-0.5 text-xs text-white">Before</span></div>
                <div className="relative"><Img src={g.url} alt="After" className="aspect-square w-full" /><span className="absolute left-2 top-2 rounded bg-[var(--accent)] px-2 py-0.5 text-xs text-white">After</span></div>
              </div>
              {g.caption && <figcaption className={`p-3 text-sm ${th.muted}`}>{g.caption}</figcaption>}
            </figure>
          ))}
        </div>
      )}
      {v.modules.gallery && shown.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {shown.map((g, i) => (
            <figure key={g.id} className={`group relative overflow-hidden rounded-xl ${i === 0 && !limit ? "sm:col-span-2 sm:row-span-2" : ""}`}>
              <Img src={g.url} alt={g.caption || site.businessName} className="aspect-square h-full w-full transition duration-500 group-hover:scale-105" />
              {(g.caption || g.source === "customer" || g.isSample) && (
                <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-2.5 text-xs text-white">
                  {g.source === "customer" && <span className="mr-1 rounded bg-white/20 px-1.5 py-0.5">Customer</span>}
                  {g.isSample && <span className="mr-1 rounded bg-amber-500/80 px-1.5 py-0.5">Sample</span>}
                  {g.caption}
                </figcaption>
              )}
            </figure>
          ))}
        </div>
      )}
      {limit && photos.length > limit && <div className="mt-6"><Btn href={`${ctx.base}/gallery${ctx.q}`} solid={false}>See all photos</Btn></div>}
      {withForm && v.modules.customerPhotos && (
        <div className="mt-8"><p className="mb-2 text-sm font-semibold">Got a fresh photo from your visit? Share it:</p><PhotoForm site={site} style={v.style} preview={ctx.preview} /></div>
      )}
    </Container>
  );
}

export function Reviews({ ctx }: { ctx: SiteCtx }) {
  const { site, v } = ctx;
  if (!v.modules.reviews) return null;
  const th = THEMES[v.style];
  return (
    <Container id="reviews">
      <Title ctx={ctx} eyebrow="Reviews">What customers say</Title>
      {site.ratings.length > 0 && (
        <div className="mb-6 flex flex-wrap gap-3">
          {site.ratings.map((r) => (
            <a key={r.label} href={r.url || "#"} target="_blank" rel="noopener noreferrer" className={`flex items-center gap-3 rounded-xl border ${th.border} ${th.card} px-4 py-3`}>
              <span className="text-3xl font-bold">{r.rating}</span>
              <span className="text-sm"><Stars n={r.rating} /><br /><span className={th.muted}>{r.count} reviews on {r.label}</span></span>
            </a>
          ))}
        </div>
      )}
      <div className="grid gap-4 md:grid-cols-3">
        {site.reviews.slice(0, 6).map((r) => (
          <blockquote key={r.id} className={`flex flex-col rounded-2xl border ${th.border} ${th.card} p-5`}>
            <Stars n={r.rating} />
            <p className="mt-3 flex-1 leading-relaxed">&ldquo;{r.text}&rdquo;</p>
            <footer className={`mt-4 flex items-center justify-between text-sm ${th.muted}`}>
              <span>{r.author}</span>
              {r.source === "sample" && <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[11px] uppercase tracking-wide text-amber-500">Sample</span>}
            </footer>
          </blockquote>
        ))}
      </div>
      <div className="mt-6 flex flex-wrap items-center gap-3">
        {site.reviewLinks?.google && <Btn href={site.reviewLinks.google} solid={false}>★ Review us on Google</Btn>}
        {site.reviewLinks?.yelp && <Btn href={site.reviewLinks.yelp} solid={false}>★ Review us on Yelp</Btn>}
      </div>
      <div className="mt-4"><ReviewForm site={site} style={v.style} preview={ctx.preview} /></div>
    </Container>
  );
}

export function ServiceArea({ ctx }: { ctx: SiteCtx }) {
  const { site, v } = ctx;
  if (!v.modules.serviceArea || !site.serviceArea) return null;
  const th = THEMES[v.style];
  return (
    <Container id="area">
      <Title ctx={ctx} eyebrow="Service area">Where we work</Title>
      <div className="flex flex-wrap gap-2">
        {site.serviceArea.split(",").map((c) => c.trim()).filter(Boolean).map((c) => <span key={c} className={`rounded-full border ${th.border} ${th.card} px-3 py-1 text-sm`}>{c}</span>)}
      </div>
    </Container>
  );
}

export function About({ ctx }: { ctx: SiteCtx }) {
  const { site, v } = ctx;
  if (!site.about) return null;
  const th = THEMES[v.style];
  return (
    <Container id="about">
      <div className="grid items-center gap-8 md:grid-cols-2">
        <div>
          <Title ctx={ctx} eyebrow="About">Our story</Title>
          <p className={`whitespace-pre-line text-lg leading-relaxed ${th.muted}`}>{site.about}</p>
          {site.badges.length > 0 && <ul className="mt-6 space-y-2">{site.badges.map((b) => <li key={b} className="flex gap-2"><span className="text-[var(--accent)]">✓</span>{b}</li>)}</ul>}
        </div>
        <Img src={site.gallery[1]?.url || site.heroImage} alt="" className="aspect-[4/3] w-full rounded-2xl" />
      </div>
    </Container>
  );
}

export function BookingSection({ ctx, memberSlug }: { ctx: SiteCtx; memberSlug?: string }) {
  const { site, v } = ctx;
  if (!v.modules.booking && !v.modules.quoteForm) return null;
  const pb = PLAYBOOKS[site.industry];
  const quote = !v.modules.booking || (v.modules.quoteForm && pb.bookingMode === "quote");
  const th = THEMES[v.style];
  return (
    <Container id="book">
      <div className="grid gap-8 md:grid-cols-[1fr_1.4fr]">
        <div>
          <Title ctx={ctx} eyebrow={quote ? "Free quote" : "Book"}>{quote ? "Tell us about the job" : pb.bookingCta}</Title>
          <p className={th.muted}>{quote ? "Send the details and we'll get back to you with a price, usually the same day." : "Pick a time that works and we'll confirm by text."}</p>
          {site.phone && <p className="mt-4">Prefer to call? <a className="font-semibold text-[var(--accent)]" href={telHref(site.phone)}>{site.phone}</a></p>}
          {site.bookingUrl && <div className="mt-4"><Btn href={site.bookingUrl}>Book online</Btn></div>}
        </div>
        <RequestForm site={site} style={v.style} preview={ctx.preview} quote={quote} memberSlug={memberSlug} />
      </div>
    </Container>
  );
}

export function BookingBand({ ctx }: { ctx: SiteCtx }) {
  const { site, v } = ctx;
  if (!v.modules.booking && !v.modules.quoteForm) return null;
  const pb = PLAYBOOKS[site.industry];
  return (
    <Container>
      <div className="flex flex-col items-start justify-between gap-4 rounded-3xl bg-[var(--accent)] p-8 text-white sm:flex-row sm:items-center sm:p-10">
        <div><h2 className="text-2xl font-bold sm:text-3xl">{pb.bookingMode === "quote" ? "Get your free quote" : "Ready when you are"}</h2><p className="opacity-90">Takes 30 seconds. We confirm by text.</p></div>
        <a href={bookTarget(ctx)} className="rounded-md bg-white px-6 py-3 text-sm font-semibold text-neutral-900">{pb.bookingCta}</a>
      </div>
    </Container>
  );
}

export function HoursTable({ ctx, schedule, title = "Hours" }: { ctx: SiteCtx; schedule?: PublicSite["hours"]; title?: string }) {
  const th = THEMES[ctx.v.style];
  const s = schedule || ctx.site.hours;
  return (
    <div className={`rounded-2xl border ${th.border} ${th.card} p-5`}>
      <h3 className="mb-3 font-semibold">{title}</h3>
      <dl className="space-y-1.5 text-sm">
        {DAYS.map((d) => (
          <div key={d} className="flex justify-between gap-4"><dt className={th.muted}>{DAY_LABELS[d]}</dt><dd className={s[d] ? "font-medium" : th.muted}>{fmtRange(s[d])}</dd></div>
        ))}
      </dl>
    </div>
  );
}

export function Visit({ ctx }: { ctx: SiteCtx }) {
  const { site, v } = ctx;
  if (!v.modules.hours && !v.modules.contact) return null;
  const th = THEMES[v.style];
  return (
    <Container id="visit">
      <Title ctx={ctx} eyebrow="Visit">Come see us</Title>
      <div className="grid gap-6 md:grid-cols-[1fr_1.5fr]">
        {v.modules.hours && <HoursTable ctx={ctx} />}
        {v.modules.contact && (
          <div className={`overflow-hidden rounded-2xl border ${th.border} ${th.card}`}>
            {site.address && <iframe title="Map" src={mapEmbedUrl(site.address)} className="h-64 w-full border-0" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />}
            <div className="flex flex-wrap items-center justify-between gap-3 p-5 text-sm">
              <div>{site.address && <p className="font-medium">{site.address}</p>}{site.phone && <a className="font-semibold text-[var(--accent)]" href={telHref(site.phone)}>{site.phone}</a>}</div>
              {site.address && <Btn href={directionsUrl(site.address)} solid={false}>Directions</Btn>}
            </div>
          </div>
        )}
      </div>
    </Container>
  );
}

/**
 * Pay / deposit / tip. Only opens the shop's own payment link or handle (Square, Stripe
 * Payment Link, Cash App, Venmo, Zelle). We never touch card data and need no keys.
 * Sample sites with no link yet show a clearly labeled placeholder.
 */
export function PaymentSection({ ctx }: { ctx: SiteCtx }) {
  const { site, v } = ctx;
  if (!v.modules.payments) return null;
  const p = site.payment || {};
  const live = hasPayment(p);
  const sample = !live && (!!site.sampleNotice || !!site.demo);
  if (!live && !sample) return null;
  const th = THEMES[v.style];
  const label = p.linkLabel || "Pay / Leave a deposit / Tip";
  return (
    <Container id="pay">
      <div className={`rounded-3xl border ${th.border} ${th.card} p-6 sm:p-8`}>
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-[var(--accent)]">Payments</p>
            <h2 className={`text-2xl sm:text-3xl ${th.heading}`}>Pay, leave a deposit, or tip</h2>
            <p className={`mt-2 max-w-xl ${th.muted}`}>{p.note || "Secure checkout through the shop's own payment page. We never see your card."}</p>
            {sample && <p className="mt-3 inline-block rounded-md bg-amber-500/15 px-2.5 py-1 text-xs font-semibold text-amber-500">Sample: payment link connects when the shop signs up</p>}
          </div>
          <div className="flex flex-col gap-2 md:items-end">
            {sample ? (
              <span className="inline-flex cursor-not-allowed items-center justify-center rounded-md bg-[var(--accent)] px-6 py-3 text-sm font-semibold text-white opacity-60" aria-disabled="true">{label}</span>
            ) : (
              <>
                {p.linkUrl && <Btn href={p.linkUrl}>{label}</Btn>}
                <div className="flex flex-wrap gap-2">
                  {p.cashapp && <Btn href={cashAppUrl(p.cashapp)} solid={!p.linkUrl}>Cash App ${p.cashapp.replace(/^\$/, "")}</Btn>}
                  {p.venmo && <Btn href={venmoUrl(p.venmo)} solid={false}>Venmo @{p.venmo.replace(/^@/, "")}</Btn>}
                </div>
                {p.zelle && <p className="text-sm">Zelle: <b>{p.zelle}</b><CopyHandle value={p.zelle} /></p>}
              </>
            )}
          </div>
        </div>
      </div>
    </Container>
  );
}

export function PunchCardVisual({ punches, needed, sample }: { punches: number; needed: number; sample?: boolean }) {
  return (
    <div className="relative">
      <div className="grid grid-cols-5 gap-2">
        {Array.from({ length: needed }).map((_, i) => (
          <div key={i} className={`flex aspect-square items-center justify-center rounded-full border-2 text-sm font-bold ${i < punches ? "border-[var(--accent)] bg-[var(--accent)] text-white" : "border-current opacity-30"}`}>
            {i < punches ? "✓" : i + 1}
          </div>
        ))}
      </div>
      {sample && <span className="absolute -top-3 right-0 rounded bg-amber-500 px-1.5 py-0.5 text-[10px] font-bold uppercase text-black">Sample card</span>}
    </div>
  );
}

export function LoyaltyTeaser({ ctx }: { ctx: SiteCtx }) {
  const { site, v } = ctx;
  if (!v.modules.loyalty) return null;
  const th = THEMES[v.style];
  const needed = site.loyalty.punchesNeeded;
  return (
    <Container id="rewards">
      <div className={`grid items-center gap-8 rounded-3xl border ${th.border} ${th.card} p-6 sm:p-10 md:grid-cols-2`}>
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-[var(--accent)]">Rewards</p>
          <h2 className={`text-3xl ${th.heading}`}>Every {needed}th visit: {site.loyalty.reward.toLowerCase()}</h2>
          <p className={`mt-2 ${th.muted}`}>No app, no card to lose. Check in with your phone number each visit and enter the code at the counter.</p>
          <div className="mt-6"><Btn href={`${ctx.base}/checkin${ctx.q}`}>Check in / see my card</Btn></div>
        </div>
        <PunchCardVisual punches={Math.min(7, needed - 1)} needed={needed} sample />
      </div>
    </Container>
  );
}

export function DealsSection({ ctx }: { ctx: SiteCtx }) {
  const { site, v } = ctx;
  if (!v.modules.deals || !site.deals.length) return null;
  const th = THEMES[v.style];
  return (
    <Container id="deals">
      <Title ctx={ctx} eyebrow="This week" sub="In-store deals. Ask at the counter.">Deals</Title>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {site.deals.map((d) => (
          <div key={d.id} className={`rounded-2xl border-2 border-dashed border-[var(--accent)] ${th.card} p-5`}>
            <p className="text-lg font-bold">{d.title}</p>
            {d.detail && <p className={`mt-1 text-sm ${th.muted}`}>{d.detail}</p>}
          </div>
        ))}
      </div>
    </Container>
  );
}

/** Home page: single-page variants show everything; multi-page variants show teasers + link out. */
export function SiteHome({ ctx }: { ctx: SiteCtx }) {
  const multi = ctx.v.layout === "multi";
  return (
    <>
      <EmergencyBar ctx={ctx} />
      <Hero ctx={ctx} />
      <ServicesMenu ctx={ctx} />
      <DealsSection ctx={ctx} />
      <TeamGrid ctx={ctx} />
      <GalleryGrid ctx={ctx} limit={multi ? 6 : undefined} withForm={!multi} />
      <Reviews ctx={ctx} />
      <LoyaltyTeaser ctx={ctx} />
      <ServiceArea ctx={ctx} />
      <About ctx={ctx} />
      {multi ? <BookingBand ctx={ctx} /> : <BookingSection ctx={ctx} />}
      <PaymentSection ctx={ctx} />
      <Visit ctx={ctx} />
    </>
  );
}

export function memberBook(ctx: SiteCtx, m: TeamMember) {
  return memberBookHref(ctx.site, ctx.base, ctx.q, m);
}
