/** Sprache der gebauten Seite: Englisch oben, Deutsch unter de/. Der Entwicklungsserver hat keine zweite Adresse. */
const LANG = import.meta.env.VITE_LANG as "de" | "en" | undefined;

/** Wechselt zur anderen Sprache und bleibt auf derselben Seite. Builds und Racks liegen für beide im selben Speicher. */
export function Language({ className }: { className?: string }) {
  if (!LANG) return null;
  const next = LANG === "de" ? "en" : "de";
  const address = LANG === "de" ? "../" : "de/";
  return (
    <a lang={next} hrefLang={next} href={address} className={className}
      onClick={(event) => {
        event.preventDefault();
        try { localStorage.setItem("forge-lang", next); } catch { /* Ohne Speicher gilt die Wahl nur für diesen Besuch. */ }
        location.href = address + location.hash;
      }}>
      {LANG === "de" ? "English" : "Deutsch"}
    </a>
  );
}
