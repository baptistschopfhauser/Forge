import { CATEGORY_LABEL, CATEGORY_ORDER, getPart, PARTS, PARTS_BY } from "./catalog";
import { partIds, totalPrice } from "./estimate";
import { compareParts } from "./sorting";
import { blurb, eur, specRows } from "./specs";
import { TEMPLATES } from "./templates";
import type { Part } from "./types";

/** Was eine Seite zeigt, bevor die App startet: für Suchmaschinen, Linkvorschauen und langsame Leitungen. `hidden` bleibt aus der Sitemap. */
export type StaticPage = { path: string; title: string; about: string; body: string; hidden?: boolean };

const fullName = ({ brand, name }: Part) => `${brand} ${name}`;
/** Gebrauchte Teile aus den langen Listen öffnet die App über die Fehlerseite, eigene Dateien wären Tausende mehr. */
const hasPage = ({ id, gone }: Part) => !(gone && id.startsWith("line-"));
const partPath = ({ id }: Part) => `katalog/${id}`;
export const partTitle = (part: Part) => `${fullName(part)}: Daten, Maße und 3D-Modell`;

const safe = (value: string) => value.replace(/[&<>"]/g, (char) => `&#${char.charCodeAt(0)};`);
const heading = (kicker: string, title: string, text: string) => `<p class="text-sm text-muted">${safe(kicker)}</p><h1 class="text-3xl font-medium">${safe(title)}</h1><p class="mt-2 max-w-2xl text-muted">${safe(text)}</p>`;
const table = (rows: [label: string, html: string][]) => `<table class="mt-6 w-full max-w-2xl text-sm">${rows.map(([label, html]) => `<tr class="border-t border-line"><th scope="row" class="py-2 pr-3 text-left font-normal text-muted">${safe(label)}</th><td class="py-2">${html}</td></tr>`).join("")}</table>`;
const list = (title: string, items: string[]) => `<h2 class="mt-8 text-xl font-medium">${safe(title)}</h2><ul class="mt-2 text-sm">${items.map((item) => `<li>${item}</li>`).join("")}</ul>`;

/** Alle Seiten mit eigener Adresse. `home` ist der Ordner der Sprache, etwa „/Forge/de/“. */
export function staticPages(home: string): StaticPage[] {
  const link = (part: Part) => `<a class="underline underline-offset-4" href="${home}${partPath(part)}">${safe(fullName(part))}</a>`;
  const parts = CATEGORY_ORDER.flatMap((category) => {
    const sorted = PARTS_BY[category].filter(hasPage).sort((a, b) => a.price - b.price);
    return sorted.map((part, index): StaticPage => ({
      path: partPath(part),
      title: partTitle(part),
      about: `${fullName(part)}: ${blurb(part)}. Richtpreis ${eur(part.price)}. Forge zeigt das Teil in 3D und prüft, ob es in deinen PC passt.`,
      body: heading(CATEGORY_LABEL[category], fullName(part), blurb(part))
        + table([...specRows(part).map(([label, value]): [string, string] => [label, safe(value)]), ["Richtpreis", eur(part.price)]])
        // Nachbarn im Preis: So hängt jedes Teil an einem anderen und ist ohne Suche erreichbar.
        + list("Ähnlich teuer", sorted.slice(Math.max(0, index - 4), index + 5).filter((other) => other !== part).map(link)),
    }));
  });
  const builds = TEMPLATES.map((template): StaticPage => {
    const build = { ...template, updatedAt: 0 };
    const price = eur(totalPrice(build));
    return {
      path: `bauen/${template.id}`,
      title: `${template.name}: Teileliste für ${price}`,
      about: template.blurb,
      body: heading("Fertige Vorlagen", template.name, template.blurb)
        + table([...[...new Set(partIds(build))].flatMap((id): [string, string][] => { const part = getPart(id); return part ? [[CATEGORY_LABEL[part.category], link(part)]] : []; }), ["Richtpreis", price]]),
    };
  });
  const best = compareParts(undefined, "popular");
  return [
    { path: "", title: "Forge: PC, NAS und Rack zusammenstellen und prüfen", about: "Stell Gaming-PC, NAS, Server oder ein ganzes Rack zusammen. Forge prüft, ob alles passt, und zeigt es in 3D.", body: "" },
    {
      path: "katalog", title: `${PARTS.length.toLocaleString("de")} PC-Teile mit Maßen, Richtpreis und 3D-Modell`, about: "Prozessoren, Grafikkarten, Mainboards, Gehäuse und mehr mit Datenblatt. Forge prüft jedes Teil gegen deinen Rechner.",
      body: heading("Forge", "Katalog", "") + CATEGORY_ORDER.map((category) => list(CATEGORY_LABEL[category], PARTS_BY[category].filter(hasPage).sort(best).slice(0, 12).map(link))).join(""),
    },
    { path: "bauen", title: "PC zusammenstellen und prüfen, ob alles passt", about: "Sockel, Maße, Strom und Anschlüsse im Vergleich, dazu Bilder pro Sekunde, Lautstärke und Stromkosten.", body: "" },
    { path: "mein-pc", title: "PC aufrüsten: Was bringt am meisten?", about: "Trag ein, was in deinem PC steckt. Forge zeigt für dein Budget die neuen Teile, die passen, und wie viele Bilder pro Sekunde sie bringen.", body: "" },
    { path: "rack", title: "Rackplaner: Server, Switch, NAS und USV", about: "Füll ein Rack mit Geräten. Forge prüft Höheneinheiten, Einbautiefe, Gewicht, Steckdosen und ob die USV reicht.", body: "" },
    { path: "schritte", title: "PC Schritt für Schritt zusammenstellen", about: "Forge fragt ein Teil nach dem anderen ab und schlägt nur vor, was passt.", body: "" },
    { path: "aufbau", title: "Bauanleitung für deinen PC", about: "Jeder Handgriff mit 3D-Bild.", body: "", hidden: true },
    ...builds,
    ...parts,
  ];
}
