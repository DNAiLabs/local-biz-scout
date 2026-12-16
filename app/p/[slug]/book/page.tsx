import SiteShell from "@/components/site/SiteShell";
import { BookingSection, PaymentSection, Visit } from "@/components/site/Sections";
import { loadSiteCtx, type SP } from "@/lib/public-site";

export const dynamic = "force-dynamic";

export default async function BookPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: SP }) {
  const { ctx, draft } = await loadSiteCtx((await params).slug, searchParams);
  const sp = await searchParams;
  const member = typeof sp.member === "string" ? sp.member : undefined;
  const v = { ...ctx.v, modules: { ...ctx.v.modules, booking: ctx.v.modules.booking || !ctx.v.modules.quoteForm } };
  return (
    <SiteShell ctx={ctx} draft={draft}>
      <div className="pt-8"><BookingSection ctx={{ ...ctx, v }} memberSlug={member} /></div>
      <PaymentSection ctx={ctx} />
      <Visit ctx={ctx} />
    </SiteShell>
  );
}
