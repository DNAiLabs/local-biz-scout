export default function Stars({ n, className = "" }: { n: number; className?: string }) {
  const full = Math.round(n);
  return (
    <span className={`tracking-tight text-amber-400 ${className}`} aria-label={`${n} out of 5 stars`}>
      {"★★★★★".slice(0, full)}
      <span className="opacity-30">{"★★★★★".slice(full)}</span>
    </span>
  );
}
