"use client";
import { useEffect, useState } from "react";

type BIP = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

/** Registers the service worker for this shop and offers "Add to your home screen". */
export default function InstallPrompt({ name, slug, inline }: { name: string; slug: string; inline?: boolean }) {
  const [evt, setEvt] = useState<BIP | null>(null);
  const [show, setShow] = useState(false);
  const [help, setHelp] = useState(false);
  const [ios, setIos] = useState(false);
  const key = `pwa-dismiss:${slug}`;

  useEffect(() => {
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js", { scope: `/p/${slug}/` }).catch(() => {});
    const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as unknown as { standalone?: boolean }).standalone;
    if (standalone) return;
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent));
    const mobile = /android|iphone|ipad|ipod/i.test(navigator.userAgent);
    if (inline || (mobile && !localStorage.getItem(key))) setShow(true);
    const h = (e: Event) => { e.preventDefault(); setEvt(e as BIP); if (!localStorage.getItem(key)) setShow(true); };
    window.addEventListener("beforeinstallprompt", h);
    return () => window.removeEventListener("beforeinstallprompt", h);
  }, [key, slug, inline]);

  if (!show) return null;
  const install = async () => {
    if (evt) { await evt.prompt(); await evt.userChoice; setEvt(null); setShow(false); }
    else setHelp(true);
  };
  const body = (
    <div className="flex items-center gap-3">
      <div className="min-w-0 flex-1 text-sm"><b>Get the {name} app</b><div className="opacity-70">Book, check in & pay from your home screen.</div></div>
      <button onClick={install} className="shrink-0 rounded-md bg-[var(--accent)] px-3 py-2 text-sm font-semibold text-white">Add to home screen</button>
      {!inline && <button aria-label="Dismiss" onClick={() => { localStorage.setItem(key, "1"); setShow(false); }} className="shrink-0 px-1 text-lg opacity-60">×</button>}
    </div>
  );
  return (
    <>
      {inline ? <div className="rounded-2xl border border-current/20 p-4">{body}</div> : (
        <div className="fixed inset-x-3 bottom-3 z-40 rounded-2xl bg-white p-3 text-slate-900 shadow-2xl ring-1 ring-black/10 sm:left-auto sm:right-4 sm:w-96">{body}</div>
      )}
      {help && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-4 sm:items-center" onClick={() => setHelp(false)}>
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 text-slate-900" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-semibold">Add {name} to your home screen</h3>
            <div className={`mt-4 space-y-4 text-sm ${ios ? "" : "flex flex-col-reverse"}`}>
              <div><p className="font-semibold">iPhone (Safari)</p><ol className="ml-5 list-decimal text-slate-600"><li>Tap the Share button (square with an arrow)</li><li>Scroll and tap <b>Add to Home Screen</b></li><li>Tap <b>Add</b></li></ol></div>
              <div><p className="font-semibold">Android (Chrome)</p><ol className="ml-5 list-decimal text-slate-600"><li>Tap the ⋮ menu (top right)</li><li>Tap <b>Install app</b> or <b>Add to Home screen</b></li><li>Tap <b>Install</b></li></ol></div>
            </div>
            <button onClick={() => setHelp(false)} className="mt-5 w-full rounded-md bg-slate-900 py-2 text-sm font-semibold text-white">Got it</button>
          </div>
        </div>
      )}
    </>
  );
}
