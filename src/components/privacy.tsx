import { useState, type ReactNode } from "react";
import { ShieldCheck } from "lucide-react";
import { Sheet } from "./ui";

const link = "text-accent underline-offset-4 hover:underline";

const FACTS: { title: string; text: ReactNode }[] = [
  { title: "Kein Konto, keine Werbung, kein Tracking", text: "Forge setzt keine Cookies und zählt keine Besucher. Schriften, Bilder und 3D-Modelle kommen von derselben Adresse wie die Seite." },
  { title: "Deine Builds bleiben bei dir", text: "Dein PC, Builds, Racks, eigene Preise und zuletzt angesehene Teile speichert dein Browser auf deinem Gerät. Wenn du die Websitedaten im Browser löschst, sind sie weg. Mit „In Datei sichern“ behältst du eine Kopie. Safari räumt nach sieben Tagen ohne Besuch von selbst auf, außer Forge liegt auf dem Home-Bildschirm." },
  { title: "Erkannte Grafikkarte", text: "Auf „Mein PC“ liest Forge, welche Grafikkarte dein Browser für 3D-Seiten nennt, und schlägt sie dir vor. Der Name bleibt auf deinem Gerät." },
  { title: "Läuft auch ohne Internet", text: "Nach dem ersten Besuch bleibt eine Kopie der Seite und der angesehenen Bilder im Browser. Mit „App installieren“ oder „Zum Home-Bildschirm“ startet Forge wie ein eigenes Programm." },
  { title: "Geteilte Links", text: "Ein Link enthält die ganze Zusammenstellung. Wer ihn bekommt, sieht sie. Der Teil hinter dem # wird beim Öffnen nicht an einen Server geschickt." },
  { title: "Was der Hoster sieht", text: <>Die Seite liegt bei GitHub Pages. GitHub erfährt beim Aufruf deine IP-Adresse und speichert sie zur Sicherheit. Näheres steht in der <a className={link} href="https://docs.github.com/de/site-policy/privacy-policies/github-general-privacy-statement" target="_blank" rel="noreferrer">Datenschutzerklärung von GitHub</a>.</> },
  { title: "Fotos und Links nach außen", text: "Einige Teile haben ein echtes Foto. Es wird erst von Wikimedia geladen, wenn du auf „Foto“ tippst. Links zu Herstellern und Preisvergleichen öffnen deren Seiten, dort gelten deren Regeln." },
];

/** Knopf in der Fußzeile: was mit Daten passiert, in einfachen Worten. */
export function Privacy() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="btn" onClick={() => setOpen(true)}><ShieldCheck className="size-4" />Datenschutz</button>
      <Sheet centered open={open} onClose={() => setOpen(false)} title="Datenschutz" kicker="Was mit deinen Daten passiert">
        <dl className="min-h-0 flex-1 divide-y divide-line overflow-y-auto overscroll-contain px-4 sm:px-6">
          {FACTS.map(({ title, text }) => (
            <div key={title} className="space-y-1 py-4">
              <dt className="font-medium">{title}</dt>
              <dd className="max-w-prose text-muted">{text}</dd>
            </div>
          ))}
        </dl>
      </Sheet>
    </>
  );
}
