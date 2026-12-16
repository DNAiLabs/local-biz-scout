"use client";
import { useEffect, useRef, useState } from "react";
import { faqEngine, quickReplies, type ChatContext, type ChatLink } from "@/lib/chat";

type Msg = { from: "bot" | "me"; text: string; links?: ChatLink[] };

export default function ChatBubble({ ctx }: { ctx: ChatContext }) {
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([{ from: "bot", text: `Hi! Ask me about ${ctx.site.businessName}: hours, location, prices and more.` }]);
  const [text, setText] = useState("");
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs, open]);

  async function ask(q: string) {
    if (!q.trim()) return;
    const r = await faqEngine.answer(q, ctx);
    setMsgs((m) => [...m, { from: "me", text: q }, { from: "bot", text: r.text, links: r.links }]);
    setText("");
  }

  return (
    <div className="fixed bottom-20 right-4 z-40 sm:bottom-6">
      {open && (
        <div className="mb-3 flex h-[460px] w-[min(92vw,360px)] flex-col overflow-hidden rounded-2xl bg-white text-slate-900 shadow-2xl ring-1 ring-black/10">
          <div className="flex items-center justify-between bg-[var(--accent)] px-4 py-3 text-white">
            <div><p className="text-sm font-semibold">{ctx.site.businessName}</p><p className="text-xs opacity-80">Quick answers · no waiting</p></div>
            <button aria-label="Close chat" onClick={() => setOpen(false)} className="text-xl leading-none">×</button>
          </div>
          <div className="flex-1 space-y-2 overflow-y-auto p-3 text-sm">
            {msgs.map((m, i) => (
              <div key={i} className={m.from === "me" ? "text-right" : ""}>
                <div className={`inline-block max-w-[85%] whitespace-pre-line rounded-2xl px-3 py-2 text-left ${m.from === "me" ? "bg-slate-900 text-white" : "bg-slate-100"}`}>{m.text}</div>
                {m.links && m.links.length > 0 && (
                  <div className="mt-1 flex flex-wrap gap-1">{m.links.map((l) => <a key={l.href + l.label} href={l.href} target={l.href.startsWith("http") ? "_blank" : undefined} rel="noopener noreferrer" className="rounded-full border border-[var(--accent)] px-2.5 py-1 text-xs font-medium text-[var(--accent)]">{l.label}</a>)}</div>
                )}
              </div>
            ))}
            <div ref={end} />
          </div>
          <div className="flex gap-1 overflow-x-auto border-t border-slate-100 px-2 py-2">
            {quickReplies(ctx).map((q) => <button key={q} onClick={() => ask(q)} className="whitespace-nowrap rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium hover:bg-slate-200">{q}</button>)}
          </div>
          <form onSubmit={(e) => { e.preventDefault(); ask(text); }} className="flex gap-2 border-t border-slate-100 p-2">
            <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Type a question…" className="min-w-0 flex-1 rounded-full border border-slate-300 px-3 py-2 text-sm outline-none" />
            <button className="rounded-full bg-[var(--accent)] px-3 text-sm font-semibold text-white">Send</button>
          </form>
        </div>
      )}
      <button onClick={() => setOpen(!open)} aria-label="Chat with us" className="ml-auto flex h-14 w-14 items-center justify-center rounded-full bg-[var(--accent)] text-2xl text-white shadow-xl ring-4 ring-white/20">
        {open ? "×" : "💬"}
      </button>
    </div>
  );
}
