import SiteShell from "@/components/site/SiteShell";
import { BookingBand, GalleryGrid } from "@/components/site/Sections";
import { loadSiteCtx, type SP } from "@/lib/public-site";

export const dynamic = "force-dynamic";

export default async function GalleryPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: SP }) {
  const { ctx, draft } = await loadSiteCtx((await params).slug, searchParams);
  return (
    <SiteShell ctx={ctx} draft={draft}>
      <div className="pt-6"><GalleryGrid ctx={ctx} withForm /></div>
      <BookingBand ctx={ctx} />
    </SiteShell>
  );
}
