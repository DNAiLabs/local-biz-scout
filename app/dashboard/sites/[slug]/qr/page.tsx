import { notFound } from "next/navigation";
import { headers } from "next/headers";
import QRCode from "qrcode";
import { getSite } from "@/lib/store";
import PrintButton from "./PrintButton";

export const dynamic = "force-dynamic";

/** Printable counter poster: QR opens the check-in page with today's code filled in. */
export default async function QrPage({ params }: { params: Promise<{ slug: string }> }) {
  const site = await getSite((await params).slug);
  if (!site) notFound();
  const h = await headers();
  const origin = process.env.NEXT_PUBLIC_SITE_URL || `${h.get("x-forwarded-proto") || "http"}://${h.get("host")}`;
  const code = site.loyalty.code || "";
  const url = `${origin.replace(/\/$/, "")}/p/${site.slug}/checkin${code ? `?code=${encodeURIComponent(code)}` : ""}`;
  const svg = await QRCode.toString(url, { type: "svg", margin: 1, width: 360, color: { dark: "#000000", light: "#ffffff" } });
  return (
    <div className="mx-auto max-w-md space-y-4 bg-white p-8 text-center print:p-0">
      <div className="print:hidden"><PrintButton /></div>
      <h1 className="text-3xl font-bold">{site.businessName}</h1>
      <p className="text-lg">Scan to check in. Every {site.loyalty.punchesNeeded}th visit: <b>{site.loyalty.reward}</b></p>
      <div className="mx-auto w-72" dangerouslySetInnerHTML={{ __html: svg }} />
      <p className="text-sm text-slate-600">Or go to the website, tap <b>Rewards</b>, and enter code</p>
      <p className="font-mono text-5xl font-bold tracking-[0.3em]">{code || "----"}</p>
      <p className="text-xs text-slate-400 print:hidden">Change the code in the Loyalty tab anytime, then reprint. Old QR posters stop counting punches.</p>
    </div>
  );
}
