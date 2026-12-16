"use client";
import { useMemo, useState } from "react";
import type { GalleryItem, LoyaltyMember, ModuleId, Review, Service, Site, StyleId, TeamMember, VariantId } from "@/lib/types";
import { FEATURES, FEATURE_LABELS, MODULE_LABELS, MODULES, STYLES } from "@/lib/types";
import { PLAYBOOKS, effectiveVariant, newTeamMember, styleLabel } from "@/lib/playbooks";
import { fmtPhone, newCode, nowIso, slugify, toPublic, uid } from "@/lib/util";
import SiteShell from "@/components/site/SiteShell";
import { SiteHome } from "@/components/site/Sections";
import ScheduleEditor from "@/components/ui/ScheduleEditor";
import CopyButton from "@/components/dash/CopyButton";
import { btn, btnGhost, btnPrimary, card, input, label } from "@/components/dash/ui";

type Tab = "basics" | "services" | "photos" | "reviews" | "team" | "hours" | "payments" | "loyalty" | "options" | "publish";

function F({ l, children }: { l: string; children: React.ReactNode }) {
  return <label className="block"><span className={label}>{l}</span>{children}</label>;
}

export default function SiteEditor({ initial }: { initial: Site }) {
  const [site, setSite] = useState<Site>(initial);
  const [tab, setTab] = useState<Tab>("basics");
  const [pv, setPv] = useState<VariantId>(initial.defaultVariant);
  const [status, setStatus] = useState("");
  const [dirty, setDirty] = useState(false);
  const pb = PLAYBOOKS[site.industry];
  const set = (patch: Partial<Site>) => { setSite((s) => ({ ...s, ...patch })); setDirty(true); };
  const hasTeam = pb.allowed.includes("team");

  async function save() {
    setStatus("Saving…");
    const r = await fetch(`/api/sites/${site.slug}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(site) });
    const j = await r.json();
    if (r.ok) { setSite(j.site); setDirty(false); setStatus("Saved ✓"); setTimeout(() => setStatus(""), 1500); }
    else setStatus(j.error || "Save failed");
  }
  function download() {
    const pub = { ...site, pin: undefined, loyalty: { ...site.loyalty, code: undefined }, inbox: [], outbox: [], members: [] };
    const blob = new Blob([JSON.stringify(pub, null, 2)], { type: "application/json" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `${site.slug}.json`; a.click();
  }

  const preview = useMemo(() => {
    const v = effectiveVariant(site, site.variants.find((x) => x.id === pv) || site.variants[0]);
    return { site: toPublic(site), v, base: `/p/${site.slug}`, q: `?v=${v.id}`, preview: true };
  }, [site, pv]);

  const pendingReviews = site.reviews.filter((r) => r.status === "pending").length;
  const pendingPhotos = site.gallery.filter((g) => g.status === "pending").length;
  const tabs: [Tab, string, number?][] = [
    ["basics", "Basics"], ["services", site.industry === "restaurant" ? "Menu" : "Services"], ["photos", "Photos", pendingPhotos], ["reviews", "Reviews", pendingReviews],
    ...(hasTeam ? [["team", pb.teamLabel || "Team"] as [Tab, string]] : []),
    ["hours", "Hours"], ["payments", "Payments"], ["loyalty", "Loyalty"], ["options", "3 Options"], ["publish", "Publish"],
  ];

  return (
    <div className="-m-5 md:-m-8">
      <div className="sticky top-0 z-40 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-5 py-3 backdrop-blur md:px-8">
        <div className="min-w-0">
          <a href="/dashboard/sites" className="text-xs text-slate-500 hover:underline">← Sites</a>
          <h1 className="truncate text-lg font-semibold">{site.businessName} <span className="text-sm font-normal text-slate-500">· {pb.label}</span></h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-slate-500">{status || (dirty ? "Unsaved changes" : "")}</span>
          <a href={`/p/${site.slug}/options`} target="_blank" className={btnGhost}>Options ↗</a>
          <a href={`/p/${site.slug}?v=${pv}`} target="_blank" className={btnGhost}>Open ↗</a>
          <button onClick={save} className={btnPrimary}>Save</button>
        </div>
      </div>
      <div className="grid gap-0 xl:grid-cols-[minmax(0,460px)_1fr]">
        <div className="border-r border-slate-200 bg-slate-50 p-5 md:p-6">
          <div className="mb-5 flex flex-wrap gap-1">
            {tabs.map(([id, l, n]) => (
              <button key={id} onClick={() => setTab(id)} className={`rounded-md px-2.5 py-1.5 text-sm font-medium ${tab === id ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-white"}`}>
                {l}{n ? <span className="ml-1 rounded-full bg-red-500 px-1.5 text-xs text-white">{n}</span> : null}
              </button>
            ))}
          </div>
          <div className="space-y-4">
            {tab === "basics" && (
              <>
                <div className={`${card} !p-3`}>
                  <p className="mb-2 text-sm font-semibold">Features for this business <span className="font-normal text-slate-500">(off = hidden everywhere on the site)</span></p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {FEATURES.map((f) => (
                      <label key={f} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={site.features[f]} onChange={(e) => set({ features: { ...site.features, [f]: e.target.checked } })} />{FEATURE_LABELS[f]}{f === "loyalty" && <span className="text-xs text-slate-400">(add-on)</span>}</label>
                    ))}
                  </div>
                </div>
                <F l="Business name"><input className={input} value={site.businessName} onChange={(e) => set({ businessName: e.target.value })} /></F>
                <F l="Tagline"><input className={input} value={site.tagline} onChange={(e) => set({ tagline: e.target.value })} /></F>
                <F l="About"><textarea rows={4} className={input} value={site.about} onChange={(e) => set({ about: e.target.value })} /></F>
                <div className="grid grid-cols-2 gap-3">
                  <F l="Phone"><input className={input} value={site.phone} onChange={(e) => set({ phone: e.target.value })} /></F>
                  <F l="Accent color"><div className="flex gap-2"><input type="color" value={site.accentColor} onChange={(e) => set({ accentColor: e.target.value })} className="h-9 w-12 rounded border border-slate-300" /><input className={input} value={site.accentColor} onChange={(e) => set({ accentColor: e.target.value })} /></div></F>
                </div>
                <F l="Address"><input className={input} value={site.address} onChange={(e) => set({ address: e.target.value })} /></F>
                <F l="Hero photo URL"><input className={input} value={site.heroImage || ""} onChange={(e) => set({ heroImage: e.target.value })} /></F>
                <F l="Badges (one per line)"><textarea rows={3} className={input} value={site.badges.join("\n")} onChange={(e) => set({ badges: e.target.value.split("\n").map((s) => s.trim()).filter(Boolean) })} placeholder={"20+ years in Canoga Park\nCash · Zelle · Cards"} /></F>
                {pb.allowed.includes("deals") && (
                  <div className={`${card} space-y-2 !p-3`}>
                    <p className="text-sm font-semibold">Deals</p>
                    {site.deals.map((d, i) => (
                      <div key={d.id} className="grid grid-cols-[1fr_1fr_auto] gap-2">
                        <input className={input} value={d.title} onChange={(e) => set({ deals: site.deals.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)) })} placeholder="Deal" />
                        <input className={input} value={d.detail || ""} onChange={(e) => set({ deals: site.deals.map((x, j) => (j === i ? { ...x, detail: e.target.value } : x)) })} placeholder="Details" />
                        <button className={btnGhost} onClick={() => set({ deals: site.deals.filter((_, j) => j !== i) })}>✕</button>
                      </div>
                    ))}
                    <button className={btnGhost} onClick={() => set({ deals: [...site.deals, { id: uid(), title: "" }] })}>+ Add deal</button>
                    <p className="text-xs text-slate-500">Keep deals general (e.g. &ldquo;10% off glass this week&rdquo;). No flavor names or nicotine/CBD/THC products.</p>
                  </div>
                )}
                {pb.allowed.includes("serviceArea") && <F l="Service area (comma separated)"><input className={input} value={site.serviceArea || ""} onChange={(e) => set({ serviceArea: e.target.value })} placeholder="Reseda, Tarzana, Encino" /></F>}
                <F l="External booking link (optional: Square, Booksy, Vagaro). Blank = built-in request form"><input className={input} value={site.bookingUrl || ""} onChange={(e) => set({ bookingUrl: e.target.value || undefined })} /></F>
                <F l="Sample notice banner (clear it once the business approves real content)"><input className={input} value={site.sampleNotice || ""} onChange={(e) => set({ sampleNotice: e.target.value || undefined })} /></F>
              </>
            )}
            {tab === "services" && (
              <>
                {site.services.map((s, i) => {
                  const up = (p: Partial<Service>) => set({ services: site.services.map((x, j) => (j === i ? { ...x, ...p } : x)) });
                  return (
                    <div key={s.id} className={`${card} space-y-2 !p-3`}>
                      <div className="grid grid-cols-[1fr_110px_auto] gap-2">
                        <input className={input} value={s.name} onChange={(e) => up({ name: e.target.value })} />
                        <input className={input} value={s.price} onChange={(e) => up({ price: e.target.value })} placeholder="$" />
                        <button className={btnGhost} onClick={() => set({ services: site.services.filter((_, j) => j !== i) })}>✕</button>
                      </div>
                      <input className={input} value={s.photo || ""} onChange={(e) => up({ photo: e.target.value })} placeholder="Photo URL" />
                      <input className={input} value={s.description || ""} onChange={(e) => up({ description: e.target.value })} placeholder="Short description" />
                      <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={!!s.priceIsSample} onChange={(e) => up({ priceIsSample: e.target.checked })} /> Sample price (shows &ldquo;confirm with shop&rdquo;)</label>
                    </div>
                  );
                })}
                <button className={btnGhost} onClick={() => set({ services: [...site.services, { id: uid(), name: "New service", price: "", priceIsSample: true }] })}>+ Add service</button>
              </>
            )}
            {tab === "photos" && (
              <>
                <p className="text-xs text-slate-500">Paste image links. Customer photos stay hidden until approved. File uploads are stubbed (see README).</p>
                <button className={btnGhost} onClick={() => set({ gallery: [{ id: uid(), url: "", source: "shop", status: "approved", addedAt: nowIso() }, ...site.gallery] })}>+ Add photo</button>
                {site.gallery.map((g, i) => {
                  const up = (p: Partial<GalleryItem>) => set({ gallery: site.gallery.map((x, j) => (j === i ? { ...x, ...p } : x)) });
                  return (
                    <div key={g.id} className={`${card} space-y-2 !p-3 ${g.status === "pending" ? "ring-2 ring-amber-400" : ""}`}>
                      <div className="flex items-center justify-between text-xs"><span>{g.source === "customer" ? "Customer photo" : "Shop photo"}{g.isSample ? " · sample" : ""}</span>
                        <span className="flex gap-1"><button className={btnGhost} onClick={() => up({ status: g.status === "approved" ? "pending" : "approved" })}>{g.status === "approved" ? "Hide" : "Approve"}</button><button className={btnGhost} onClick={() => set({ gallery: site.gallery.filter((_, j) => j !== i) })}>✕</button></span></div>
                      <input className={input} value={g.url} onChange={(e) => up({ url: e.target.value })} placeholder="Photo URL (after photo)" />
                      {pb.allowed.includes("beforeAfter") && <input className={input} value={g.beforeUrl || ""} onChange={(e) => up({ beforeUrl: e.target.value || undefined })} placeholder="Before photo URL (makes a before/after pair)" />}
                      <input className={input} value={g.caption || ""} onChange={(e) => up({ caption: e.target.value })} placeholder="Caption" />
                    </div>
                  );
                })}
              </>
            )}
            {tab === "reviews" && (
              <>
                <div className={`${card} space-y-2 !p-3`}>
                  <p className="text-sm font-semibold">Review buttons</p>
                  <input className={input} value={site.reviewLinks.google || ""} onChange={(e) => set({ reviewLinks: { ...site.reviewLinks, google: e.target.value || undefined } })} placeholder="Google review link (https://g.page/r/...)" />
                  <input className={input} value={site.reviewLinks.yelp || ""} onChange={(e) => set({ reviewLinks: { ...site.reviewLinks, yelp: e.target.value || undefined } })} placeholder="Yelp page link" />
                </div>
                <p className="text-xs text-slate-500">New reviews from the site arrive here as <b>pending</b>. Sample reviews hide automatically once one real review is approved.</p>
                {site.reviews.map((r, i) => {
                  const up = (p: Partial<Review>) => set({ reviews: site.reviews.map((x, j) => (j === i ? { ...x, ...p } : x)) });
                  return (
                    <div key={r.id} className={`${card} space-y-1 !p-3 ${r.status === "pending" ? "ring-2 ring-amber-400" : ""}`}>
                      <div className="flex items-center justify-between text-sm"><span><b>{"★".repeat(r.rating)}</b> {r.author} <span className="text-xs text-slate-500">· {r.source} · {r.status}</span></span>
                        <span className="flex gap-1"><button className={btnGhost} onClick={() => up({ status: r.status === "approved" ? "pending" : "approved" })}>{r.status === "approved" ? "Hide" : "Approve"}</button><button className={btnGhost} onClick={() => set({ reviews: site.reviews.filter((_, j) => j !== i) })}>✕</button></span></div>
                      <p className="text-sm text-slate-600">{r.text}</p>
                    </div>
                  );
                })}
              </>
            )}
            {tab === "team" && hasTeam && (
              <>
                {site.team.map((m, i) => {
                  const up = (p: Partial<TeamMember>) => set({ team: site.team.map((x, j) => (j === i ? { ...x, ...p } : x)) });
                  return (
                    <details key={m.slug} className={`${card} !p-3`} open={i === 0}>
                      <summary className="cursor-pointer font-semibold">{m.name}</summary>
                      <div className="mt-3 space-y-2">
                        <div className="grid grid-cols-2 gap-2"><input className={input} value={m.name} onChange={(e) => up({ name: e.target.value })} placeholder="Name" /><input className={input} value={m.role || ""} onChange={(e) => up({ role: e.target.value })} placeholder="Role" /></div>
                        <input className={input} value={m.photo || ""} onChange={(e) => up({ photo: e.target.value })} placeholder="Photo URL (blank = initials)" />
                        <textarea className={input} rows={3} value={m.bio || ""} onChange={(e) => up({ bio: e.target.value })} placeholder="Bio" />
                        <input className={input} value={m.specialties.join(", ")} onChange={(e) => up({ specialties: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) })} placeholder="Specialties, comma separated" />
                        <div className="grid grid-cols-2 gap-2"><input className={input} value={m.bookingUrl || ""} onChange={(e) => up({ bookingUrl: e.target.value || undefined })} placeholder="Personal booking link" /><input className={input} value={m.instagram || ""} onChange={(e) => up({ instagram: e.target.value || undefined })} placeholder="@instagram" /></div>
                        <ScheduleEditor value={m.schedule} onChange={(schedule) => up({ schedule, scheduleIsSample: false })} />
                        <div className="flex justify-between"><a className="text-xs text-indigo-600" target="_blank" href={`/p/${site.slug}/team/${m.slug}`}>Open page ↗</a><button className={btnGhost} onClick={() => set({ team: site.team.filter((_, j) => j !== i) })}>Remove</button></div>
                      </div>
                    </details>
                  );
                })}
                <button className={btnGhost} onClick={() => set({ team: [...site.team, { ...newTeamMember(), slug: slugify("member") + "-" + uid(3) }] })}>+ Add {pb.teamLabel?.replace(/s$/, "").toLowerCase() || "member"}</button>
              </>
            )}
            {tab === "hours" && <div className={card}><ScheduleEditor value={site.hours} onChange={(hours) => set({ hours })} /></div>}
            {tab === "payments" && (
              <>
                <p className="text-sm text-slate-600">Paste the shop&apos;s <b>own</b> payment link. We never handle cards. Any field filled in turns the Pay / Deposit / Tip button on.</p>
                <F l="Payment link (Square or Stripe Payment Link, PayPal.me…)"><input className={input} value={site.payment.linkUrl || ""} onChange={(e) => set({ payment: { ...site.payment, linkUrl: e.target.value || undefined } })} placeholder="https://square.link/u/..." /></F>
                <F l="Button text"><input className={input} value={site.payment.linkLabel || ""} onChange={(e) => set({ payment: { ...site.payment, linkLabel: e.target.value || undefined } })} placeholder="Pay / Leave a deposit / Tip" /></F>
                <div className="grid grid-cols-3 gap-2">
                  <F l="Zelle (email/phone)"><input className={input} value={site.payment.zelle || ""} onChange={(e) => set({ payment: { ...site.payment, zelle: e.target.value || undefined } })} /></F>
                  <F l="Cash App $tag"><input className={input} value={site.payment.cashapp || ""} onChange={(e) => set({ payment: { ...site.payment, cashapp: e.target.value || undefined } })} /></F>
                  <F l="Venmo @user"><input className={input} value={site.payment.venmo || ""} onChange={(e) => set({ payment: { ...site.payment, venmo: e.target.value || undefined } })} /></F>
                </div>
                <F l="Note under the button"><input className={input} value={site.payment.note || ""} onChange={(e) => set({ payment: { ...site.payment, note: e.target.value || undefined } })} placeholder="A $10 deposit holds your appointment." /></F>
              </>
            )}
            {tab === "loyalty" && <LoyaltyPanel site={site} onSettings={(loyalty) => setSite((s) => ({ ...s, loyalty }))} />}
            {tab === "options" && (
              <>
                <p className="text-sm text-slate-600"><span className="rounded-full bg-indigo-600 px-2 py-0.5 text-xs font-semibold text-white">Recommended: {pb.packages[["a", "b", "c"].indexOf(pb.recommended)].tier}</span> {pb.why}</p>
                {site.variants.map((v, i) => {
                  const up = (p: Partial<typeof v>) => set({ variants: site.variants.map((x, j) => (j === i ? { ...x, ...p } : x)) });
                  return (
                    <div key={v.id} className={`${card} space-y-2 !p-3 ${pv === v.id ? "ring-2 ring-indigo-400" : ""}`}>
                      <div className="flex items-center justify-between">
                        <button className="font-semibold" onClick={() => setPv(v.id)}>{v.tier} {site.defaultVariant === v.id && "★"}</button>
                        <div className="flex gap-1"><CopyButton text={`/p/${site.slug}?v=${v.id}`} absolute label="Copy link" />{site.defaultVariant !== v.id && <button className={btnGhost} onClick={() => set({ defaultVariant: v.id })}>Make default</button>}</div>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <select className={input} value={v.style} onChange={(e) => up({ style: e.target.value as StyleId })}>{STYLES.map((s) => <option key={s} value={s}>{styleLabel(s)}</option>)}</select>
                        <select className={input} value={v.layout} onChange={(e) => up({ layout: e.target.value as "single" | "multi" })}><option value="single">One page</option><option value="multi">Multi-page</option></select>
                        <input className={input} value={v.priceHint} onChange={(e) => up({ priceHint: e.target.value })} />
                        <input className={input} value={v.monthlyHint} onChange={(e) => up({ monthlyHint: e.target.value })} />
                      </div>
                      <div className="grid grid-cols-2 gap-x-3 gap-y-1">
                        {MODULES.filter((m) => pb.allowed.includes(m) && m !== "loyalty").map((m: ModuleId) => (
                          <label key={m} className="flex items-center gap-1.5 text-xs"><input type="checkbox" checked={v.modules[m]} onChange={(e) => up({ modules: { ...v.modules, [m]: e.target.checked } })} />{MODULE_LABELS[m]}</label>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </>
            )}
            {tab === "publish" && (
              <>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={site.published} onChange={(e) => set({ published: e.target.checked })} /> Published (public link works)</label>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={site.showcase} onChange={(e) => set({ showcase: e.target.checked })} /> Show in portfolio (/work)</label>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!site.demo} onChange={(e) => set({ demo: e.target.checked })} /> Label as &ldquo;Concept demo&rdquo; in portfolio</label>
                <F l="Owner app PIN"><div className="flex gap-2"><input className={input} value={site.pin || ""} onChange={(e) => set({ pin: e.target.value })} /><button className={btnGhost} onClick={() => set({ pin: newCode() })}>New</button></div></F>
                <div className={`${card} space-y-2 !p-3 text-sm`}>
                  <p>Owner app: <a className="text-indigo-600" target="_blank" href={`/p/${site.slug}/admin`}>/p/{site.slug}/admin</a></p>
                  <p>Phone app: <a className="text-indigo-600" target="_blank" href={`/p/${site.slug}/app`}>/p/{site.slug}/app</a></p>
                  <p>Check-in QR poster: <a className="text-indigo-600" target="_blank" href={`/dashboard/sites/${site.slug}/qr`}>print</a></p>
                </div>
                <div className={`${card} space-y-2 !p-3 text-sm`}>
                  <p className="font-semibold">Works on Vercel with no database</p>
                  <p className="text-slate-600">Download this JSON and commit it as <code>content/sites/{site.slug}.json</code>. Private data (bookings, loyalty members, owner PIN, counter code) is stripped from the file, so it is safe in a public repo.</p>
                  <button className={btn} onClick={download}>Download site JSON</button>
                </div>
                <button className="text-sm text-rose-600 underline" onClick={async () => { if (confirm("Delete this site?")) { await fetch(`/api/sites/${site.slug}`, { method: "DELETE" }); window.location.href = "/dashboard/sites"; } }}>Delete site</button>
              </>
            )}
          </div>
        </div>
        <div className="min-w-0 bg-slate-200 p-4">
          <div className="mb-2 flex items-center justify-between text-xs text-slate-600">
            <span>Live preview · {site.variants.find((v) => v.id === pv)?.tier}</span>
            <div className="flex gap-1">{site.variants.map((v) => <button key={v.id} onClick={() => setPv(v.id)} className={`rounded px-2 py-1 ${pv === v.id ? "bg-slate-900 text-white" : "bg-white"}`}>{v.tier}</button>)}</div>
          </div>
          <div className="h-[calc(100vh-140px)] overflow-y-auto rounded-xl bg-white shadow-xl [transform:translateZ(0)]">
            <SiteShell ctx={preview}><SiteHome ctx={preview} /></SiteShell>
          </div>
        </div>
      </div>
    </div>
  );
}

function LoyaltyPanel({ site, onSettings }: { site: Site; onSettings: (l: Site["loyalty"]) => void }) {
  const [members, setMembers] = useState<LoyaltyMember[]>(site.members || []);
  const [needed, setNeeded] = useState(site.loyalty.punchesNeeded);
  const [reward, setReward] = useState(site.loyalty.reward);
  const [code, setCode] = useState(site.loyalty.code || "");
  const [phone, setPhone] = useState("");
  const [msg, setMsg] = useState("");
  async function act(action: string, body: Record<string, unknown> = {}) {
    const r = await fetch(`/api/sites/${site.slug}/loyalty`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, ...body }) });
    const j = await r.json();
    if (!r.ok) return setMsg(j.error || "Failed");
    setMembers(j.members); onSettings(j.loyalty); setCode(j.loyalty.code || ""); setMsg("Saved ✓"); setTimeout(() => setMsg(""), 1200);
  }
  const live = site.features.loyalty;
  return (
    <div className="space-y-4">
      {!live && <p className="rounded-md bg-amber-50 p-2 text-xs text-amber-800">The punch card is off for this business (optional add-on). Turn on &ldquo;Punch card&rdquo; under Basics → Features, then Save.</p>}
      <div className={`${card} space-y-2 !p-3`}>
        <div className="grid grid-cols-[90px_1fr] gap-2">
          <F l="Punches"><input type="number" min={2} max={50} className={input} value={needed} onChange={(e) => setNeeded(Number(e.target.value))} /></F>
          <F l="Reward"><input className={input} value={reward} onChange={(e) => setReward(e.target.value)} /></F>
        </div>
        <F l="Counter code (shown at the shop)"><div className="flex gap-2"><input className={`${input} font-mono tracking-widest`} value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} /><button className={btnGhost} onClick={() => setCode(newCode())}>New</button></div></F>
        <div className="flex items-center gap-2"><button className={btn} onClick={() => act("settings", { punchesNeeded: needed, reward, code })}>Save loyalty settings</button><a className={btnGhost} target="_blank" href={`/dashboard/sites/${site.slug}/qr`}>Print QR</a><span className="text-xs text-slate-500">{msg}</span></div>
      </div>
      <div className={`${card} !p-3`}>
        <div className="mb-2 flex gap-2"><input className={input} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Add a punch by phone #" /><button className={btnGhost} onClick={() => { act("punch", { phone }); setPhone(""); }}>+1</button></div>
        <p className="mb-1 text-sm font-semibold">Members ({members.length})</p>
        {members.length === 0 ? <p className="text-xs text-slate-500">No check-ins yet.</p> : (
          <ul className="divide-y divide-slate-100 text-sm">
            {members.map((m) => (
              <li key={m.phone} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span><b>{fmtPhone(m.phone)}</b> <span className="text-slate-500">{m.punches}/{site.loyalty.punchesNeeded}{m.rewardsRedeemed ? ` · ${m.rewardsRedeemed} redeemed` : ""}</span>{m.pending > 0 && <span className="ml-1 text-amber-600">· {m.pending} to confirm</span>}</span>
                <span className="flex gap-1">
                  {m.pending > 0 && <><button className={btnGhost} onClick={() => act("confirm", { phone: m.phone })}>Confirm</button><button className={btnGhost} onClick={() => act("reject", { phone: m.phone })}>Reject</button></>}
                  {m.punches >= site.loyalty.punchesNeeded && <button className={btnPrimary} onClick={() => act("redeem", { phone: m.phone })}>Redeem reward</button>}
                  <button className={btnGhost} onClick={() => confirm("Remove this member?") && act("remove", { phone: m.phone })}>✕</button>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
