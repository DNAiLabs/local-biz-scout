import type { PublicSite, Variant } from "@/lib/types";
import { PLAYBOOKS } from "@/lib/playbooks";
import { hasPayment, telHref } from "@/lib/util";
import { THEMES } from "./theme";
import InstallPrompt from "./InstallPrompt";
import ChatBubble from "./ChatBubble";
import AgeGate from "./AgeGate";
import { bookTarget, type SiteCtx } from "./Sections";

export default function SiteShell({ ctx, children, draft }: { ctx: SiteCtx; children: React.ReactNode; draft?: boolean }) {
  const { site, v, base, q } = ctx;
  const th = THEMES[v.style];
  const multi = v.layout === "multi";
  const pb = PLAYBOOKS[site.industry];
  const links: [string, string][] = [];
  if (v.modules.services) links.push([site.industry === "restaurant" ? "Menu" : "Services", `${base}${q}#services`]);
  if (v.modules.team && site.team.length) links.push([pb.teamLabel || "Team", multi && v.modules.teamPages ? `${base}/team${q}` : `${base}${q}#team`]);
  if (v.modules.gallery || v.modules.beforeAfter) links.push(["Gallery", multi ? `${base}/gallery${q}` : `${base}${q}#gallery`]);
  if (v.modules.deals && site.deals.length) links.push(["Deals", `${base}${q}#deals`]);
  if (v.modules.reviews) links.push(["Reviews", `${base}${q}#reviews`]);
  if (v.modules.payments && (hasPayment(site.payment) || site.sampleNotice || site.demo)) links.push(["Pay", `${base}${q}#pay`]);
  if (v.modules.loyalty && site.features.loyalty) links.push(["Rewards", `${base}/checkin${q}`]);
  links.push(["Visit", `${base}${q}#visit`]);
  const wantsBooking = v.modules.booking || v.modules.quoteForm;
  return (
    <div className={`min-h-screen antialiased ${th.page}`} style={{ ["--accent" as string]: site.accentColor || "#4f46e5" }}>
      {v.modules.ageGate && !ctx.preview && <AgeGate slug={site.slug} name={site.businessName} />}
      {draft && <div className="bg-amber-400 px-4 py-1 text-center text-xs font-semibold text-black">Draft: only you can see this until it&apos;s published.</div>}
      {site.sampleNotice && <div className="bg-black px-4 py-1.5 text-center text-xs text-white/80">{site.sampleNotice}</div>}
      <header className={`sticky top-0 z-30 border-b backdrop-blur-md ${th.nav}`}>
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3 sm:px-8">
          <a href={`${base}${q}`} className={`truncate text-lg ${th.heading}`}>{site.businessName}</a>
          <nav className="flex items-center gap-5 text-sm">
            {links.map(([label, href]) => <a key={label} href={href} className="hidden opacity-75 transition hover:opacity-100 md:inline">{label}</a>)}
            {wantsBooking ? (
              <a href={bookTarget(ctx)} className="rounded-md bg-[var(--accent)] px-3.5 py-2 font-semibold text-white">{pb.bookingMode === "quote" ? "Free quote" : pb.bookingMode === "reservation" ? "Reserve" : "Book"}</a>
            ) : site.phone ? (
              <a href={telHref(site.phone)} className="rounded-md bg-[var(--accent)] px-3.5 py-2 font-semibold text-white">Call</a>
            ) : null}
          </nav>
        </div>
      </header>
      <main>{children}</main>
      {site.features.chat && <ChatBubble ctx={{ site, v, base, q }} />}
      {!ctx.preview && site.features.appInstall && <InstallPrompt name={site.businessName} slug={site.slug} />}
      <footer className={`mt-10 border-t ${th.border}`}>
        <div className={`mx-auto flex max-w-6xl flex-col gap-2 px-5 py-8 text-sm sm:flex-row sm:justify-between sm:px-8 ${th.muted}`}>
          <span>© {new Date().getFullYear()} {site.businessName}{site.address ? ` · ${site.address}` : ""}</span>
          <a href={`${base}/admin`} className="opacity-60 hover:opacity-100">Owner login</a>
        </div>
      </footer>
    </div>
  );
}

export type { PublicSite, Variant };
