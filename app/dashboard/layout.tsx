import Nav from "@/components/dash/Nav";
import { storageInfo } from "@/lib/store";

export const metadata = { title: "Dashboard · Local Biz Scout", robots: { index: false } };
export const dynamic = "force-dynamic";

export default function DashLayout({ children }: { children: React.ReactNode }) {
  let info: ReturnType<typeof storageInfo> | null = null;
  let storageErr = "";
  try { info = storageInfo(); } catch (e) { storageErr = e instanceof Error ? e.message : "Storage error"; }
  return (
    <div className="min-h-screen bg-slate-50 md:flex">
      <aside className="bg-slate-950 p-4 md:sticky md:top-0 md:h-screen md:w-56 md:shrink-0">
        <a href="/dashboard" className="mb-6 flex items-center gap-2 px-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-sm font-bold text-white">LB</span>
          <span className="font-semibold text-white">Local Biz Scout</span>
        </a>
        <Nav />
        {info && <p className="mt-6 hidden px-3 text-xs text-slate-500 md:block">Storage: {info.name}{info.ephemeral ? " (temporary)" : ""}</p>}
      </aside>
      <div className="min-w-0 flex-1">
        {storageErr && <div className="bg-rose-600 px-6 py-2 text-sm text-white">{storageErr}</div>}
        {info?.ephemeral && (
          <div className="bg-amber-100 px-6 py-2 text-sm text-amber-900">
            Heads up: storage is <b>{info.name}</b>, so saves {info.readOnly ? "are turned off" : "can disappear"}. Connect free Upstash Redis in Vercel (see README) to keep your leads.
          </div>
        )}
        <main className="mx-auto max-w-6xl p-5 md:p-8">{children}</main>
      </div>
    </div>
  );
}
