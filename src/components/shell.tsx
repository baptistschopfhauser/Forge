import { Link } from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { CHANGELOG } from "@/lib/changelog";
import { PRICE_DATE } from "@/lib/hardware/market";
import { Backup } from "./backup";
import { Language } from "./language";
import { Privacy } from "./privacy";
import { WhatsNew } from "./whats-new";

const item = "flex min-h-11 items-center rounded-md px-2 whitespace-nowrap sm:px-3";
const REPO = "https://github.com/baptistschopfhauser/Forge";
const footLink = "flex min-h-11 items-center text-muted hover:text-fg";

function Footer({ bar }: { bar: boolean }) {
  return (
    <footer className={cn("no-print mt-12 border-t border-line bg-surface text-sm", bar && "pb-24 lg:pb-0")}>
      <div className="mx-auto grid max-w-[96rem] gap-x-10 gap-y-6 px-3 py-8 sm:px-5 lg:grid-cols-[1fr_auto_1fr]">
        <div className="max-w-prose space-y-2 text-muted">
          <p className="font-medium text-fg">Forge prüft, ob deine Teile zusammenpassen.</p>
          <p>Richtpreise, Stand {PRICE_DATE}. Maße, Preise und Leistung sind ohne Gewähr, vor dem Kauf zählt das Datenblatt des Herstellers.</p>
          <p>Dein PC, deine Builds und Racks bleiben in diesem Browser gespeichert. Mit einer Datei nimmst du sie auf ein anderes Gerät mit.</p>
        </div>
        <nav aria-label="Fußzeile" className="grid auto-cols-fr grid-flow-col grid-rows-4 content-start gap-x-8">
          <Link to="/mein-pc" className={footLink}>Mein PC</Link>
          <Link to="/katalog" className={footLink}>Katalog</Link>
          <Link to="/bauen" className={footLink}>Konfigurator</Link>
          <Link to="/rack" className={footLink}>Rackplaner</Link>
          <a href={REPO} target="_blank" rel="noreferrer" className={footLink}>Quellcode</a>
          <a href={`${REPO}/issues`} target="_blank" rel="noreferrer" className={footLink}>Fehler melden</a>
          <Language className={footLink} />
        </nav>
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2"><WhatsNew /><Privacy /></div>
          <Backup />
        </div>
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
export function Shell({ title, children, bar = false }: { title?: string; children: ReactNode; bar?: boolean }) {
  useEffect(() => {
    document.title = title ? `${title} – Forge` : "Forge: PC, NAS und Rack zusammenstellen und prüfen";
  }, [title]);
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="no-print sticky top-0 z-40 border-b border-line bg-canvas/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[96rem] items-center gap-2 px-3 sm:gap-4 sm:px-5">
          <Link to="/" className="flex min-h-11 items-center gap-2.5" aria-label="Forge, Startseite">
            <svg viewBox="0 0 16 24" className="h-7 w-auto" aria-hidden>
              <rect width="16" height="24" rx="2.5" className="fill-line" />
              <rect x="2" y="2" width="7" height="20" rx="1" className="fill-canvas" />
              <rect x="10" y="2" width="4" height="20" rx="1" className="fill-accent" />
            </svg>
            <span className="text-lg font-semibold tracking-tight">Forge</span>
          </Link>
          <nav className="ml-auto flex items-center text-sm sm:gap-1">
            <Link to="/mein-pc" className={item} activeProps={{ className: "bg-surface-2 text-fg" }} inactiveProps={{ className: "text-muted hover:text-fg" }}>Mein PC</Link>
            <Link to="/katalog" className={item} activeProps={{ className: "bg-surface-2 text-fg" }} inactiveProps={{ className: "text-muted hover:text-fg" }}>Katalog</Link>
            <Link to="/bauen" className={item} activeProps={{ className: "bg-surface-2 text-fg" }} inactiveProps={{ className: "text-muted hover:text-fg" }}>Konfigurator</Link>
            <Link to="/rack" className={item} activeProps={{ className: "bg-surface-2 text-fg" }} inactiveProps={{ className: "text-muted hover:text-fg" }}>Rack</Link>
            <Language className={cn(item, "hidden text-muted hover:text-fg sm:flex")} />
          </nav>
        </div>
      </header>
      <div className="flex-1">{children}</div>
      <Footer bar={bar} />
    </div>
  );
}
