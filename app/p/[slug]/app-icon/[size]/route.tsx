import { ImageResponse } from "next/og";
import { getSite } from "@/lib/store";
import { initials } from "@/lib/util";

export const dynamic = "force-dynamic";

/** App icon generated from the shop's initials + accent color (free, built into Next.js). */
export async function GET(_: Request, { params }: { params: Promise<{ slug: string; size: string }> }) {
  const p = await params;
  const size = Math.min(Math.max(Number(p.size) || 192, 48), 1024);
  const s = await getSite(p.slug);
  const text = initials(s?.businessName.replace(/['’]s\b/g, "") || "LB");
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#0a0a0a" }}>
        <div style={{ width: "78%", height: "78%", borderRadius: "22%", background: s?.accentColor || "#4f46e5", display: "flex", alignItems: "center", justifyContent: "center", color: "white", fontSize: size * 0.34, fontWeight: 800, letterSpacing: -2 }}>
          {text}
        </div>
      </div>
    ),
    { width: size, height: size, headers: { "Cache-Control": "public, max-age=86400" } }
  );
}
