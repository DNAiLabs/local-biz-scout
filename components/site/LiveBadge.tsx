"use client";
import { useEffect, useState } from "react";
import type { WeeklySchedule } from "@/lib/types";
import { liveStatus, openStatus, type LiveStatus } from "@/lib/util";

/** Re-computes every minute in the visitor's browser, using the shop's timezone. */
export default function LiveBadge({ schedule, timezone, kind = "person" }: { schedule: WeeklySchedule; timezone: string; kind?: "person" | "shop" }) {
  const [st, setSt] = useState<LiveStatus | null>(null);
  useEffect(() => {
    const calc = () => setSt(kind === "shop" ? openStatus(schedule, timezone) : liveStatus(schedule, timezone));
    calc();
    const t = setInterval(calc, 60_000);
    return () => clearInterval(t);
  }, [schedule, timezone, kind]);
  if (!st) return <span className="inline-block h-6 w-24 animate-pulse rounded-full bg-current opacity-10" />;
  const color =
    st.state === "on" ? "bg-emerald-500/15 text-emerald-400 ring-emerald-500/30"
    : st.state === "later" ? "bg-amber-500/15 text-amber-400 ring-amber-500/30"
    : "bg-neutral-500/15 text-neutral-400 ring-neutral-500/30";
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ${color}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${st.state === "on" ? "bg-emerald-400 animate-pulse" : st.state === "later" ? "bg-amber-400" : "bg-neutral-500"}`} />
      {st.label}
    </span>
  );
}
