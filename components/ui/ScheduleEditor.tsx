"use client";
import type { WeeklySchedule } from "@/lib/types";
import { DAYS, DAY_LABELS } from "@/lib/types";

export default function ScheduleEditor({ value, onChange, dark }: { value: WeeklySchedule; onChange: (s: WeeklySchedule) => void; dark?: boolean }) {
  const input = dark ? "bg-neutral-900 border-neutral-700" : "bg-white border-slate-300";
  return (
    <div className="space-y-1.5">
      {DAYS.map((d) => {
        const r = value[d];
        return (
          <div key={d} className="flex flex-wrap items-center gap-2 text-sm">
            <label className="flex w-32 items-center gap-2">
              <input type="checkbox" checked={!!r} onChange={(e) => onChange({ ...value, [d]: e.target.checked ? { start: "09:00", end: "18:00" } : null })} />
              {DAY_LABELS[d]}
            </label>
            {r ? (
              <>
                <input type="time" value={r.start} onChange={(e) => onChange({ ...value, [d]: { ...r, start: e.target.value } })} className={`rounded border px-2 py-1 ${input}`} />
                <span>to</span>
                <input type="time" value={r.end} onChange={(e) => onChange({ ...value, [d]: { ...r, end: e.target.value } })} className={`rounded border px-2 py-1 ${input}`} />
              </>
            ) : <span className="opacity-50">Off / closed</span>}
          </div>
        );
      })}
    </div>
  );
}
