import { useMemo, useState, type FormEvent } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { PARTS } from "@/lib/hardware/catalog";
import { auditBuild, verdict } from "@/lib/hardware/compatibility";
import { totalPrice } from "@/lib/hardware/estimate";
import { PRICE_DATE } from "@/lib/hardware/market";
import { isHeadlessProfile, isProfile, profileOf, PROFILES } from "@/lib/hardware/profiles";
import type { RigFocus } from "@/lib/hardware/rig-layout";
import { encodeBuild } from "@/lib/hardware/share";
import { eur } from "@/lib/hardware/specs";
import { cn } from "@/lib/cn";
import { suggestBuild, suggestStorage, STORAGE_FIRST, SUGGESTABLE, type Loss } from "@/lib/hardware/suggest";
import { TEMPLATES, type Template } from "@/lib/hardware/templates";
import type { Build, ProfileId, Resolution } from "@/lib/hardware/types";
import { BuildImage } from "./build-image";
import { Chassis } from "./chassis";
import { OwnedParts } from "./owned-parts";
import { RESOLUTIONS } from "./performance-panel";
import { RackTemplates } from "./rack-start";
import { CARDS, Segmented, StatusIcon } from "./ui";

const asBuild = (template: Template): Build => ({ ...template, updatedAt: 0 });
const EXAMPLE = asBuild(TEMPLATES[0]);
const LOSSES = [{ id: "0", label: "Keine" }, { id: "1", label: "Eine" }, { id: "2", label: "Zwei" }] as const;
/** Klein ist bei den kompakten Rechnern schon Teil des Zwecks. */
const WISHES = [{ id: "quiet", label: "Leise" }, { id: "white", label: "Weiß" }, { id: "small", label: "Klein" }] as const;
/** Vergleiche, an denen die meisten Fehlkäufe hängen. */
const SHOWN = ["Sockel", "Länge der Grafikkarte", "Kühlerhöhe", "Platz über dem RAM", "Dauerlast", "Lastspitzen", "PCIe-Stromstecker", "Kühlleistung"];

export function HomeView() {
  const checks = useMemo(() => auditBuild(EXAMPLE), []);
  const result = verdict(checks);
  const [focus, setFocus] = useState<RigFocus>("all");
  return (
    <main>
      <section className="mx-auto grid max-w-[96rem] items-center gap-8 px-3 pt-8 pb-12 sm:px-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:gap-12 lg:pt-12">
        <div className="min-w-0">
          <h1 className="max-w-lg text-4xl leading-[1.08] font-medium tracking-tight sm:text-5xl">Erst prüfen, ob alles passt. Dann bestellen.</h1>
          <p className="mt-4 max-w-lg text-lg text-muted">Forge vergleicht Sockel, Maße, Strom und Anschlüsse deiner PC-Teile und zeigt dir den fertigen Rechner in 3D.</p>
          <StartForm />
          <p className="mt-4 max-w-xl text-muted">Du hast schon einen PC? <Link to="/bauen" search={{ pc: "1" }} className="inline-block min-h-11 content-center text-fg underline underline-offset-4">Zeig, welche Aufrüstung am meisten bringt</Link></p>
        </div>
        <div className="min-w-0">
          <Chassis build={EXAMPLE} checks={checks} focus={focus} onFocus={setFocus} poster={EXAMPLE.id} />
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 px-1 text-sm">
            <span className="flex items-center gap-2"><StatusIcon severity={result.severity} />{EXAMPLE.name}: {result.counts.ok + result.counts.info} Prüfungen bestanden</span>
            <Link to="/bauen/$vorlage" params={{ vorlage: EXAMPLE.id }} className="min-h-11 content-center underline underline-offset-4">Diesen Rechner anpassen</Link>
          </div>
        </div>
      </section>

      <section className="border-y border-line bg-surface">
        <div className="mx-auto grid max-w-[96rem] gap-8 px-3 py-12 sm:px-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
          <div>
            <h2 className="text-2xl font-medium">Zahlen statt Bauchgefühl</h2>
            <p className="mt-3 max-w-md text-muted">Zu jedem Punkt siehst du, was gebraucht wird, was da ist und woher die Angabe stammt. Das hier sind echte Ergebnisse für den Rechner oben.</p>
            <Link to="/bauen" search={{ demo: "clash" }} className="btn mt-5">Beispiel mit Konflikten öffnen</Link>
          </div>
          <dl className="grid gap-x-8 sm:grid-cols-2">
            {SHOWN.map((label) => checks.find((check) => check.label === label)).map((check) => check && (
              <div key={check.id} className="flex gap-3 border-t border-line py-3">
                <StatusIcon severity={check.severity} className="mt-1" />
                <div className="min-w-0"><dt>{check.label}</dt><dd className="text-sm text-muted">{check.need} gebraucht, {check.have} verfügbar</dd></div>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="mx-auto max-w-[96rem] px-3 py-12 sm:px-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-2xl font-medium">Fertige Vorlagen</h2>
          <p className="text-sm text-muted">Richtpreise, Stand {PRICE_DATE}</p>
        </div>
        <ul className={`${CARDS} 2xl:grid-cols-4`}>
          {TEMPLATES.map((template) => (
            <li key={template.id}>
              <Link to="/bauen/$vorlage" params={{ vorlage: template.id }} className="panel group flex h-full flex-col overflow-hidden transition-colors hover:border-muted">
                <BuildImage id={template.id} />
                <span className="flex flex-1 flex-col p-4">
                  <span className="flex items-baseline justify-between gap-3"><span className="text-lg font-medium">{template.name}</span><span className="font-mono text-sm">{eur(totalPrice(asBuild(template)))}</span></span>
                  <span className="mt-1 text-sm text-muted">{template.blurb}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>

        <div className="mt-14 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl font-medium">Ein ganzes Rack planen</h2>
            <p className="mt-2 max-w-2xl text-muted">Such dir ein Rack aus und füll es mit Servern, Switch, NAS und USV. Forge prüft Höheneinheiten, Einbautiefe, Gewicht, Steckdosen und ob die USV reicht.</p>
          </div>
          <Link to="/rack" search={{ neu: "1" }} className="btn">Rack auswählen</Link>
        </div>
        <RackTemplates />
        <p className="mt-8 text-muted">
          Lieber erst stöbern? Im <Link to="/katalog" className="text-fg underline underline-offset-4">Katalog</Link> stehen {PARTS.length.toLocaleString("de")} Teile mit 3D-Modell und Datenblatt.
        </p>
      </section>
    </main>
  );
}

function StartForm() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState<ProfileId>("gaming");
  const [resolution, setResolution] = useState<Resolution>("1440");
  const [budget, setBudget] = useState("2000");
  const [space, setSpace] = useState("12");
  const [loss, setLoss] = useState<(typeof LOSSES)[number]["id"]>("1");
  const [wishes, setWishes] = useState<Partial<Record<(typeof WISHES)[number]["id"], boolean>>>({});
  const [owned, setOwned] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const amount = Number(budget.replace(/\D/g, ""));
  const storage = STORAGE_FIRST.includes(profile);
  const guided = storage || SUGGESTABLE.includes(profile);
  const template = TEMPLATES.find((item) => item.profile === profile);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!guided) {
      void navigate({ to: "/bauen", search: template ? { vorlage: template.id } : { profil: profile } });
      return;
    }
    if (storage) {
      if (!Number(space)) return setMessage("Trag ein, wie viel Platz du brauchst, dann baut Forge einen Vorschlag.");
      const build = suggestStorage({ profile, space: Number(space), loss: Number(loss) as Loss });
      if (!build) return setMessage(`${Number(space).toLocaleString("de")} TB passen in kein einzelnes Gehäuse. Im Rackplaner verteilst du sie auf mehrere Geräte.`);
      void navigate({ to: "/bauen", search: { b: encodeBuild({ ...build, id: "", updatedAt: 0 }) } });
      return;
    }
    if (!amount) return setMessage("Trag ein Budget ein, dann baut Forge einen Vorschlag.");
    const build = suggestBuild({ profile, resolution, budget: amount, ...wishes, owned });
    if (!build && (owned.length || Object.values(wishes).some(Boolean))) return setMessage(`Mit diesen Wünschen findet Forge für ${eur(amount)} keinen passenden Rechner. Lass einen davon weg oder erhöhe das Budget.`);
    if (!build) return setMessage(`Für ${eur(amount)} gibt es derzeit keinen vollständigen Rechner mit neuen Teilen. Erhöhe das Budget oder stell ihn selbst zusammen und markiere, was du schon hast.`);
    void navigate({ to: "/bauen", search: { b: encodeBuild({ ...build, id: "", updatedAt: 0 }) } });
  };

  return (
    <form onSubmit={submit} className="panel mt-7 max-w-xl space-y-4 p-4 sm:p-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm text-muted">
          Wofür
          <select className="field mt-1 w-full px-3 text-base" value={profile} onChange={(event) => { if (isProfile(event.target.value)) setProfile(event.target.value); setMessage(""); }}>
            {PROFILES.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
          </select>
        </label>
        {storage && (
          <label className="text-sm text-muted">
            Nutzbarer Platz in TB
            <input inputMode="numeric" value={space} onChange={(event) => { setSpace(event.target.value.replace(/\D/g, "").slice(0, 4)); setMessage(""); }} className="field mt-1 w-full px-3 font-mono text-base" />
          </label>
        )}
        {guided && !storage && (
          <label className="text-sm text-muted">
            Budget in Euro
            <input inputMode="numeric" value={budget} onChange={(event) => { setBudget(event.target.value.replace(/\D/g, "").slice(0, 6)); setMessage(""); }} className="field mt-1 w-full px-3 font-mono text-base" />
          </label>
        )}
      </div>
      {!isHeadlessProfile(profile) && (
        <div className="text-sm text-muted">Auflösung deines Monitors<div className="mt-1"><Segmented label="Auflösung" value={resolution} onChange={setResolution} options={RESOLUTIONS} className="flex" /></div></div>
      )}
      {guided && !storage && (
        <>
          <div className="text-sm text-muted">
            Wünsche
            <div role="group" aria-label="Wünsche" className="mt-1 flex flex-wrap gap-2">
              {WISHES.filter(({ id }) => id !== "small" || (profile !== "sff" && profile !== "htpc")).map(({ id, label }) => (
                <button key={id} type="button" aria-pressed={!!wishes[id]} className={cn("min-h-11 flex-1 rounded-md border px-3 transition-colors", wishes[id] ? "border-fg bg-fg font-medium text-canvas" : "border-line hover:border-muted hover:text-fg")} onClick={() => { setWishes((state) => ({ ...state, [id]: !state[id] })); setMessage(""); }}>{label}</button>
              ))}
            </div>
          </div>
          <OwnedParts ids={owned} onChange={(ids) => { setOwned(ids); setMessage(""); }} />
        </>
      )}
      {storage && <div className="text-sm text-muted">Festplatten, die ausfallen dürfen<div className="mt-1"><Segmented label="Festplatten, die ausfallen dürfen" value={loss} onChange={setLoss} options={LOSSES} className="flex" /></div></div>}
      <p className="text-sm text-muted">{storage ? "Forge vergleicht Plattengrößen, Board und Gehäuse und nimmt, was samt Strom für drei Jahre am wenigsten kostet." : profileOf(profile).text}</p>
      <div className="flex flex-wrap gap-2">
        {profile === "server"
          ? <Link to="/rack" search={{ neu: "1" }} className="btn btn-primary flex-1">Rack auswählen</Link>
          : <button type="submit" className="btn btn-primary flex-1">{guided ? "Vorschlag bauen" : template ? "Mit Vorlage anfangen" : "Anfangen"}</button>}
        {SUGGESTABLE.includes(profile) && <Link to="/schritte" search={{ profil: profile, ziel: resolution, budget: amount || undefined }} className="btn flex-1">Schritt für Schritt wählen</Link>}
        <Link to="/bauen" search={{ neu: "1", profil: profile, ziel: resolution, budget: guided && !storage && amount ? amount : undefined }} className="btn flex-1">{profile === "server" ? "Nur einen Server bauen" : "Selbst zusammenstellen"}</Link>
      </div>
      {message && <p role="alert" className="text-sm text-warn">{message}</p>}
    </form>
  );
}
