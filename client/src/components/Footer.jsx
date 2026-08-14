
import Logomark from "../assets/ile-imo-logomark.svg?react"

const linkGroups = [
  { heading: "Product", links: ["How it works", "Connected sources", "Citations"] },
  { heading: "Company", links: ["About", "Contact"] },
  { heading: "Legal", links: ["Privacy", "Terms"] },
]

export default function Footer() {
  return (
    <footer className="bg-paper border-t border-ink/10 px-12 py-16">
      <div className="max-w-5xl mx-auto flex flex-col md:flex-row gap-12 md:gap-24">
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-4">
            <Logomark className="w-8 h-8" />
            <span className="font-serif text-lg text-ink">Ilé-ìmọ</span>
          </div>
          <p className="text-sm text-ink/60 max-w-xs leading-relaxed">
            Your scattered class materials, answered in one place, cited back to the exact source.
          </p>
        </div>

        <nav aria-label="Footer navigation" className="flex gap-12 md:gap-16">
          {linkGroups.map((group) => (
            <div key={group.heading}>
              <p className="text-xs uppercase tracking-wider text-ink/40 mb-3">{group.heading}</p>
              <ul className="list-none p-0 m-0 flex flex-col gap-2">
                {group.links.map((link) => (
                  <li key={link}>
                    <a href="#" className="text-sm text-ink/70 no-underline hover:text-sage transition-colors">
                      {link}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>

      <div className="max-w-5xl mx-auto mt-16 pt-8 border-t border-ink/10 flex flex-col sm:flex-row justify-between gap-4">
        <p className="text-xs text-ink/40">© {new Date().getFullYear()} Ilé-ìmọ</p>
        <p className="text-xs text-ink/40">Built as a learning project</p>
      </div>
    </footer>
  )
}