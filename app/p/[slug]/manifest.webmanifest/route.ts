import { NextResponse } from "next/server";
import { getSite } from "@/lib/store";

export const dynamic = "force-dynamic";

/** Per-business web app manifest: installs as "<Shop name>" and opens on its quick home. */
export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  const slug = (await params).slug;
  const s = await getSite(slug);
  if (!s || !s.features.appInstall) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const dark = ["luxe", "bold"].includes(s.variants.find((v) => v.id === s.defaultVariant)?.style || "clean");
  return NextResponse.json(
    {
      name: s.businessName,
      short_name: s.businessName.length > 14 ? s.businessName.replace(/^the\s+/i, "").split(/\s/)[0] : s.businessName,
      description: s.tagline,
      id: `/p/${slug}/app`,
      start_url: `/p/${slug}/app`,
      scope: `/p/${slug}/`,
      display: "standalone",
      background_color: dark ? "#0a0a0a" : "#ffffff",
      theme_color: s.accentColor,
      icons: [
        { src: `/p/${slug}/app-icon/192`, sizes: "192x192", type: "image/png", purpose: "any" },
        { src: `/p/${slug}/app-icon/512`, sizes: "512x512", type: "image/png", purpose: "any" },
        { src: `/p/${slug}/app-icon/512`, sizes: "512x512", type: "image/png", purpose: "maskable" },
      ],
    },
    { headers: { "Content-Type": "application/manifest+json" } }
  );
}
