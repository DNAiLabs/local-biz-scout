import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = { title: { default: "Local Biz Scout", template: "%s" }, description: "Find local businesses, build their site, track outreach." };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-white font-sans text-slate-900">{children}</body>
    </html>
  );
}
