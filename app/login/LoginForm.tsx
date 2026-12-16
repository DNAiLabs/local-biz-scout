"use client";
import { useState } from "react";

export default function LoginForm({ next }: { next: string }) {
  const [pw, setPw] = useState(""); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-950 p-6">
      <form
        className="w-full max-w-sm space-y-4 rounded-2xl bg-white p-8 shadow-2xl"
        onSubmit={async (e) => {
          e.preventDefault(); setBusy(true); setErr("");
          const r = await fetch("/api/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password: pw }) });
          if (r.ok) window.location.href = next;
          else { setErr((await r.json().catch(() => ({}))).error || "Sign-in failed"); setBusy(false); }
        }}
      >
        <div><div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-600 font-bold text-white">LB</div><h1 className="text-2xl font-semibold">Local Biz Scout</h1><p className="text-sm text-slate-500">Private dashboard</p></div>
        <input type="password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="Password" autoFocus className="w-full rounded-md border border-slate-300 px-3 py-2" />
        <button disabled={busy} className="w-full rounded-md bg-slate-900 py-2 font-semibold text-white disabled:opacity-60">{busy ? "Signing in…" : "Sign in"}</button>
        {err && <p className="text-sm text-red-600">{err}</p>}
      </form>
    </div>
  );
}
