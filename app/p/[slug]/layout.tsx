import type { Metadata, Viewport } from "next";
import { getSite } from "@/lib/store";

type Props = { params: Promise<{ slug: string }>; children: React.ReactNode };

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const slug = (await params).slug;
  const s = await getSite(slug);
  if (!s) return {};
  if (!s.features.appInstall) return {};
  return {
    manifest: `/p/${slug}/manifest.webmanifest`,
    appleWebApp: { capable: true, title: s.businessName.slice(0, 30), statusBarStyle: "black-translucent" },
    icons: { icon: `/p/${slug}/app-icon/192`, apple: `/p/${slug}/app-icon/180` },
  };
}

export async function generateViewport({ params }: { params: Promise<{ slug: string }> }): Promise<Viewport> {
  const s = await getSite((await params).slug);
  return { themeColor: s?.accentColor || "#111111", width: "device-width", initialScale: 1 };
}

export default function SiteLayout({ children }: Props) {
  return children;
}
