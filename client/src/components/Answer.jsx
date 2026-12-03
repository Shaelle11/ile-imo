import { useState } from "react"
import ReactMarkdown from "react-markdown"
import remarkGfm from "remark-gfm"

// Fenced blocks and inline code, which must keep their [n] text as-is.
const CODE = /(```[\s\S]*?```|`[^`\n]*`)/
const MARKER = /\[(\d+)\]/g

// Turns [n] into a markdown link the renderer below shows as a citation marker.
function linkCitations(text, count) {
  return text
    .split(CODE)
    .map((part, i) =>
      i % 2 === 1 ? part : part.replace(MARKER, (m, n) => (Number(n) >= 1 && Number(n) <= count ? `[${n}](#cite-${n})` : m))
    )
    .join("")
}

// What opening the link does, in words, so people know where it will take them.
function openLabel(c) {
  switch (c.kind) {
    case "LineRange":
      return `Open at ${c.detail}`
    case "TimeRange":
      return `Play from ${c.detail.split("–")[0]}`
    case "Page":
      return `Open ${c.detail}`
    case "TextQuote":
      return "Open at passage"
    case "Comment":
      return "Open comment"
    default:
      return "Open"
  }
}

function CitationMarker({ citation }) {
  return (
    <span className="relative inline-block group align-baseline">
      <a
        href={citation.href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Source ${citation.index}: ${citation.label}, ${citation.detail}`}
        className="inline-flex items-center justify-center min-w-[1.25rem] h-5 px-1 mx-0.5 rounded-full bg-sage/20 text-[11px] font-medium text-ink no-underline hover:bg-sage hover:text-page transition-colors"
      >
        {citation.index}
      </a>
      <span
        role="tooltip"
        className="pointer-events-none invisible opacity-0 group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100 transition-opacity absolute z-20 left-1/2 -translate-x-1/2 bottom-full mb-2 w-72 rounded-lg bg-ink text-page p-3 shadow-lg text-left"
      >
        <span className="block text-xs font-medium truncate">{citation.label}</span>
        <span className="block text-[10px] text-page/60 mb-2">
          {[citation.source, citation.detail].filter(Boolean).join(" · ")}
        </span>
        {citation.excerpt && (
          <span className="block font-mono text-[10.5px] leading-snug text-page/80 whitespace-pre-wrap max-h-32 overflow-hidden">
            {citation.excerpt}
          </span>
        )}
      </span>
    </span>
  )
}

function SourceCard({ citation }) {
  const [open, setOpen] = useState(false)
  return (
    <li className="border border-ink/10 rounded-lg bg-page/60">
      <div className="flex items-center gap-3 px-3 py-2">
        <span className="shrink-0 w-5 h-5 rounded-full bg-sage/20 text-[11px] font-medium text-ink flex items-center justify-center">
          {citation.index}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm text-ink truncate m-0" title={citation.label}>
            {citation.label}
          </p>
          <p className="text-[11px] text-ink/45 truncate m-0">
            {citation.source && <>{citation.source} · </>}
            <span className="font-mono">{citation.detail}</span>
          </p>
        </div>
        {citation.excerpt && (
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            className="shrink-0 text-xs text-ink/50 hover:text-ink bg-transparent border-none cursor-pointer"
          >
            {open ? "Hide" : "Preview"}
          </button>
        )}
        {citation.href && (
          <a
            href={citation.href}
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 text-xs text-ink no-underline border border-ink/15 rounded-full px-3 py-1 hover:border-sage hover:text-sage transition-colors"
          >
            {openLabel(citation)} ↗
          </a>
        )}
      </div>
      {open && citation.excerpt && (
        <pre className="m-0 border-t border-ink/10 px-3 py-2 font-mono text-[11.5px] leading-snug text-ink/75 whitespace-pre-wrap overflow-x-auto max-h-64">
          {citation.excerpt}
        </pre>
      )}
    </li>
  )
}

export default function Answer({ text, citations = [] }) {
  const byIndex = new Map(citations.map((c) => [String(c.index), c]))

  const components = {
    a({ href, children }) {
      const n = href?.startsWith("#cite-") ? href.slice(6) : null
      if (n && byIndex.has(n)) return <CitationMarker citation={byIndex.get(n)} />
      return (
        <a href={href} target="_blank" rel="noopener noreferrer" className="text-sage underline">
          {children}
        </a>
      )
    },
    p: ({ children }) => <p className="mb-3 last:mb-0">{children}</p>,
    ul: ({ children }) => <ul className="list-disc pl-5 mb-3 space-y-1">{children}</ul>,
    ol: ({ children }) => <ol className="list-decimal pl-5 mb-3 space-y-1">{children}</ol>,
    h1: ({ children }) => <h3 className="text-base font-semibold mt-4 mb-2">{children}</h3>,
    h2: ({ children }) => <h3 className="text-base font-semibold mt-4 mb-2">{children}</h3>,
    h3: ({ children }) => <h4 className="text-sm font-semibold mt-3 mb-1.5">{children}</h4>,
    pre: ({ children }) => (
      <pre className="bg-ink/[0.06] rounded-lg p-3 mb-3 overflow-x-auto text-[13px] leading-snug">{children}</pre>
    ),
    code({ className, children }) {
      const block = /language-/.test(className || "") || String(children).includes("\n")
      return block ? (
        <code className="font-mono">{children}</code>
      ) : (
        <code className="font-mono text-[0.88em] bg-ink/[0.06] rounded px-1 py-0.5">{children}</code>
      )
    },
    table: ({ children }) => (
      <div className="overflow-x-auto mb-3">
        <table className="text-sm border-collapse">{children}</table>
      </div>
    ),
    th: ({ children }) => <th className="border-b border-ink/20 px-2 py-1 text-left font-medium">{children}</th>,
    td: ({ children }) => <td className="border-b border-ink/10 px-2 py-1 align-top">{children}</td>,
  }

  return (
    <div>
      <div className="text-[15px] text-ink leading-relaxed">
        <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
          {linkCitations(text, citations.length)}
        </ReactMarkdown>
      </div>

      {citations.length > 0 && (
        <div className="mt-4">
          <p className="text-[11px] uppercase tracking-wider text-ink/40 mb-2">Sources</p>
          <ul className="list-none p-0 m-0 flex flex-col gap-2">
            {citations.map((c) => (
              <SourceCard key={c.index} citation={c} />
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
