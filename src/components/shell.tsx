import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

const item = "flex min-h-11 items-center rounded-md px-3";

export function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh">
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
          </nav>
        </div>
      </header>
      {children}
    </div>
  );
}
