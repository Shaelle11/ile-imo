export default function CitationChip({ label, detail, href }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-2 border border-ink/15 rounded-full pl-3 pr-2.5 py-1 no-underline hover:border-sage transition-colors group"
    >
      <span className="text-xs text-ink/70 group-hover:text-ink transition-colors">{label}</span>
      <span className="font-mono text-[10px] text-ink/40 bg-ink/5 rounded-full px-1.5 py-0.5">
        {detail}
      </span>
    </a>
  )
}