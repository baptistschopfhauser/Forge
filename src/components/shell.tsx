import { Link } from "@tanstack/react-router";
import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { CHANGELOG } from "@/lib/changelog";
import { PRICE_DATE } from "@/lib/hardware/market";

const item = "flex min-h-11 items-center rounded-md px-3";
const REPO = "https://github.com/baptistschopfhauser/Forge";
const footLink = "flex min-h-11 items-center text-muted hover:text-fg";

function Footer({ bar }: { bar: boolean }) {
  return (
    <footer className={cn("no-print mt-12 border-t border-line bg-surface text-sm", bar && "pb-24 lg:pb-0")}>
      <div className="mx-auto grid max-w-[96rem] gap-x-10 gap-y-6 px-3 py-8 sm:px-5 lg:grid-cols-[1fr_auto_1fr]">
        <div className="max-w-prose space-y-2 text-muted">
          <p className="font-medium text-fg">Forge prüft, ob deine Teile zusammenpassen.</p>
          <p>Richtpreise, Stand {PRICE_DATE}. Maße, Preise und Leistung sind ohne Gewähr, vor dem Kauf zählt das Datenblatt des Herstellers.</p>
          <p>Deine Builds und dein Rack bleiben in diesem Browser gespeichert.</p>
        </div>
        <nav aria-label="Fußzeile" className="grid grid-cols-2 content-start gap-x-8">
          <Link to="/katalog" className={footLink}>Katalog</Link>
          <a href={REPO} target="_blank" rel="noreferrer" className={footLink}>Quellcode</a>
          <Link to="/bauen" className={footLink}>Konfigurator</Link>
          <Link to="/rack" className={cn(footLink, "order-last")}>Rackplaner</Link>
          <a href={`${REPO}/issues`} target="_blank" rel="noreferrer" className={footLink}>Fehler melden</a>
        </nav>
        <details className="group min-w-0">
          <summary className="flex min-h-11 items-center justify-between gap-3 rounded-md border border-line px-3 hover:bg-surface-2">
            <span>Was ist neu</span>
            <ChevronDown aria-hidden className="size-4 text-muted group-open:rotate-180" />
          </summary>
          {CHANGELOG.map(({ version, date, notes }) => (
            <section key={version} className="mt-4">
              <h2 className="font-medium">Version <span className="font-mono">{version}</span> <span className="font-normal text-muted">· {date}</span></h2>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-muted">
                {notes.map((note) => <li key={note}>{note}</li>)}
              </ul>
            </section>
          ))}
        </details>
      </div>
      <div className="border-t border-line">
        <div className="mx-auto flex max-w-[96rem] flex-wrap items-center justify-between gap-x-6 gap-y-1 px-3 py-4 text-xs text-muted sm:px-5">
          <p>© 2026 baptistschopfhauser. Alle Rechte vorbehalten. Marken gehören ihren Inhabern.</p>
          <p>Version <span className="font-mono text-fg">{CHANGELOG[0].version}</span></p>
        </div>
      </div>
    </footer>
  );
}

/** `bar`: Die Seite hat auf kleinen Bildschirmen eine feste Leiste am unteren Rand. */
export function Shell({ children, bar = false }: { children: ReactNode; bar?: boolean }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="no-print sticky top-0 z-40 border-b border-line bg-canvas/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[96rem] items-center gap-4 px-3 sm:px-5">
          <Link to="/" className="flex min-h-11 items-center gap-2.5" aria-label="Forge, Startseite">
            <svg viewBox="0 0 16 24" className="h-7 w-auto" aria-hidden>
              <rect width="16" height="24" rx="2.5" className="fill-line" />
              <rect x="2" y="2" width="7" height="20" rx="1" className="fill-canvas" />
              <rect x="10" y="2" width="4" height="20" rx="1" className="fill-accent" />
            </svg>
            <span className="text-lg font-semibold tracking-tight">Forge</span>
          </Link>
          <nav className="ml-auto flex items-center gap-1 text-sm">
            <Link to="/katalog" className={item} activeProps={{ className: "bg-surface-2 text-fg" }} inactiveProps={{ className: "text-muted hover:text-fg" }}>Katalog</Link>
            <Link to="/bauen" className={item} activeProps={{ className: "bg-surface-2 text-fg" }} inactiveProps={{ className: "text-muted hover:text-fg" }}>Konfigurator</Link>
            <Link to="/rack" className={item} activeProps={{ className: "bg-surface-2 text-fg" }} inactiveProps={{ className: "text-muted hover:text-fg" }}>Rack</Link>
          </nav>
        </div>
      </header>
      <div className="flex-1">{children}</div>
      <Footer bar={bar} />
    </div>
  );
}
