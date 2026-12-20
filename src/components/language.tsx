/** Sprache der gebauten Seite: Englisch oben, Deutsch unter de/. Der Entwicklungsserver hat keine zweite Adresse. */
const LANG = import.meta.env.VITE_LANG as "de" | "en" | undefined;
const HOME = import.meta.env.VITE_HOME as string;

/** Wechselt zur anderen Sprache und bleibt auf derselben Seite. Builds und Racks liegen für beide im selben Speicher. */
export function Language({ className }: { className?: string }) {
  if (!LANG) return null;
  const next = LANG === "de" ? "en" : "de";
  const other = LANG === "de" ? HOME.slice(0, -3) : `${HOME}de/`;
  return (
    <a lang={next} hrefLang={next} href={other} className={className}
      onClick={(event) => {
        event.preventDefault();
        try { localStorage.setItem("forge-lang", next); } catch { /* Ohne Speicher gilt die Wahl nur für diesen Besuch. */ }
        location.href = other + location.pathname.slice(HOME.length) + location.search;
      }}>
      {LANG === "de" ? "English" : "Deutsch"}
    </a>
  );
}
