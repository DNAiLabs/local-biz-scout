"use client";
import { usePathname } from "next/navigation";

const LINKS = [
  ["/dashboard", "Today"], ["/dashboard/find", "Find leads"], ["/dashboard/leads", "Leads"],
  ["/dashboard/sites", "Sites"], ["/dashboard/playbooks", "Playbooks"],
] as const;

export default function Nav() {
  const path = usePathname();
  return (
    <nav className="flex gap-1 overflow-x-auto md:flex-col">
      {LINKS.map(([href, label]) => {
        const active = href === "/dashboard" ? path === href : path.startsWith(href);
        return <a key={href} href={href} className={`whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium ${active ? "bg-white/10 text-white" : "text-slate-400 hover:text-white"}`}>{label}</a>;
      })}
      <a href="/work" target="_blank" className="whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium text-slate-400 hover:text-white">Portfolio ↗</a>
      <button
        onClick={async () => { await fetch("/api/logout", { method: "POST" }); window.location.href = "/login"; }}
        className="whitespace-nowrap rounded-md px-3 py-2 text-left text-sm font-medium text-slate-500 hover:text-white"
      >Sign out</button>
    </nav>
  );
}
