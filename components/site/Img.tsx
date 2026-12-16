/* eslint-disable @next/next/no-img-element */
import { initials } from "@/lib/util";

export default function Img({ src, alt, className, fallbackName }: { src?: string; alt: string; className?: string; fallbackName?: string }) {
  if (!src)
    return (
      <div className={`flex items-center justify-center bg-gradient-to-br from-[var(--accent)] to-neutral-900 text-white ${className || ""}`}>
        {fallbackName ? <span className="text-4xl font-bold opacity-90">{initials(fallbackName)}</span> : <span className="text-xs uppercase tracking-widest opacity-70">Photo coming</span>}
      </div>
    );
  return <img src={src} alt={alt} loading="lazy" className={`object-cover ${className || ""}`} />;
}
