import LiveBadge from "@/components/site/LiveBadge";
import InstallPrompt from "@/components/site/InstallPrompt";
import { THEMES } from "@/components/site/theme";
import { bookTarget } from "@/components/site/Sections";
import { loadSiteCtx, type SP } from "@/lib/public-site";
import { notFound } from "next/navigation";
import { PLAYBOOKS } from "@/lib/playbooks";
import { directionsUrl, hasPayment, telHref } from "@/lib/util";

export const dynamic = "force-dynamic";

/** Quick home the installed phone app opens on: big buttons for the 4 things customers do. */
export default async function AppHome({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: SP }) {
  const { ctx } = await loadSiteCtx((await params).slug, searchParams);
  const { site, v, base, q } = ctx;
  if (!site.features.appInstall) notFound();
  const th = THEMES[v.style];
  const pb = PLAYBOOKS[site.industry];
  const book = bookTarget(ctx) === "#book" ? `${base}/book${q}` : bookTarget(ctx);
  type Tile = [string, string, string];
  const payOn = v.modules.payments && (hasPayment(site.payment) || !!site.sampleNotice || !!site.demo);
  const tiles: Tile[] = [
    ...(v.modules.booking || v.modules.quoteForm ? [[pb.bookingMode === "quote" ? "Get a quote" : pb.bookingMode === "reservation" ? "Reserve" : "Book", "📅", book] as Tile] : []),
    ...(v.modules.loyalty ? [["Check in", "🎟️", `${base}/checkin${q}`] as Tile] : []),
    ...(payOn ? [["Pay / Tip", "💳", `${base}${q}#pay`] as Tile] : []),
    ...(v.modules.reviews ? [["Reviews", "⭐", `${base}${q}#reviews`] as Tile] : []),
    ...(v.modules.deals && site.deals.length ? [["Deals", "🏷️", `${base}${q}#deals`] as Tile] : []),
    ...(site.phone ? [["Call", "📞", telHref(site.phone)] as [string, string, string]] : []),
    ...(site.address ? [["Directions", "📍", directionsUrl(site.address)] as [string, string, string]] : []),
  ];
  return (
    <div className={`min-h-screen ${th.page}`} style={{ ["--accent" as string]: site.accentColor }}>
      <div className="mx-auto max-w-md px-5 pb-10 pt-10">
        <div className="mb-6">
          {v.modules.hours && <LiveBadge schedule={site.hours} timezone={site.timezone} kind="shop" />}
          <h1 className={`mt-3 text-4xl ${th.heading}`}>{site.businessName}</h1>
          {site.tagline && <p className={`mt-1 ${th.muted}`}>{site.tagline}</p>}
        </div>
        <div className="grid grid-cols-2 gap-3">
          {tiles.map(([label, icon, href], i) => (
            <a key={label} href={href} target={href.startsWith("http") ? "_blank" : undefined} rel="noopener noreferrer"
              className={`flex aspect-square flex-col items-start justify-between rounded-3xl p-5 text-left ${i === 0 ? "bg-[var(--accent)] text-white" : `border ${th.border} ${th.card}`}`}>
              <span className="text-3xl">{icon}</span>
              <span className="text-lg font-semibold">{label}</span>
            </a>
          ))}
        </div>
        <a href={`${base}${q}`} className={`mt-6 block text-center text-sm underline-offset-4 hover:underline ${th.muted}`}>Open full website</a>
        <div className="mt-6"><InstallPrompt name={site.businessName} slug={site.slug} inline /></div>
      </div>
    </div>
  );
}
