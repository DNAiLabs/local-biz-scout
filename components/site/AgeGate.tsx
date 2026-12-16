"use client";
import { useEffect, useState } from "react";

/** 21+ gate for smoke/vape/hookah storefronts. Remembered on this device for 30 days. */
export default function AgeGate({ slug, name }: { slug: string; name: string }) {
  const [show, setShow] = useState(false);
  const [denied, setDenied] = useState(false);
  const key = `age21:${slug}`;
  useEffect(() => {
    const t = Number(localStorage.getItem(key) || 0);
    if (!t || Date.now() - t > 30 * 86_400_000) setShow(true);
  }, [key]);
  if (!show) return null;
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/90 p-6 text-white backdrop-blur">
      <div className="max-w-sm text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[var(--accent)]">{name}</p>
        <h2 className="mt-3 text-3xl font-bold">Are you 21 or older?</h2>
        <p className="mt-2 text-sm text-white/70">You must be 21+ to view this site and to enter the store. ID required in store.</p>
        {denied ? <p className="mt-6 text-sm">Sorry, come back when you&apos;re 21.</p> : (
          <div className="mt-6 flex justify-center gap-3">
            <button onClick={() => { localStorage.setItem(key, String(Date.now())); setShow(false); }} className="rounded-md bg-[var(--accent)] px-6 py-3 font-semibold">Yes, I&apos;m 21+</button>
            <button onClick={() => setDenied(true)} className="rounded-md border border-white/40 px-6 py-3 font-semibold">No</button>
          </div>
        )}
      </div>
    </div>
  );
}
