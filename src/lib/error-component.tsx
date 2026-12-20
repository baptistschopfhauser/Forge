import type { ReactNode } from "react";
import type { ErrorComponentProps } from "@tanstack/react-router";

function Notice({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
      <h1 className="text-3xl font-medium">{title}</h1>
      {children}
    </main>
  );
}

// Ein gewöhnlicher Link lädt die Seite neu und räumt damit auch einen kaputten Zustand weg.
const HOME = (import.meta.env.VITE_HOME as string | undefined) ?? "/";

export function AppErrorComponent({ error }: ErrorComponentProps) {
  return (
    <Notice title="Hier ist etwas schiefgegangen">
      <p className="text-muted">Deine Builds sind noch gespeichert. Meistens hilft es, die Seite neu zu laden.</p>
      <div className="flex flex-wrap justify-center gap-2">
        <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>Seite neu laden</button>
        <a href={HOME} className="btn">Zur Startseite</a>
      </div>
      {error instanceof Error && error.message && <p className="font-mono text-xs break-words text-muted">{error.message}</p>}
    </Notice>
  );
}

export function NotFound() {
  return (
    <Notice title="Diese Seite gibt es nicht">
      <p className="text-muted">Der Link ist alt oder hat einen Tippfehler.</p>
      <a href={HOME} className="btn btn-primary">Zur Startseite</a>
    </Notice>
  );
}
