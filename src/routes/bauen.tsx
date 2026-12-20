import { useEffect, useState } from "react";
import { createFileRoute, useNavigate, useParams } from "@tanstack/react-router";
import { Shell } from "@/components/shell";
import { BuilderView, type Tab } from "@/components/builder-view";
import { useForgeReady } from "@/components/hydrate";
import { decodeBuild } from "@/lib/hardware/share";
import { isProfile } from "@/lib/hardware/profiles";
import { clashDemo } from "@/lib/hardware/templates";
import { useForge } from "@/lib/hardware/store";
import type { Resolution } from "@/lib/hardware/types";

type Search = { b?: string; vorlage?: string; profil?: string; ziel?: Resolution; budget?: number; demo?: string; neu?: string; pc?: string };

const text = (value: unknown) => (typeof value === "string" || typeof value === "number" ? String(value) : undefined);

export const Route = createFileRoute("/bauen")({
  validateSearch: (search: Record<string, unknown>): Search => {
    const ziel = text(search.ziel);
    const budget = Number(search.budget);
    return {
      b: text(search.b),
      vorlage: text(search.vorlage),
      profil: text(search.profil),
      ziel: ziel === "1080" || ziel === "1440" || ziel === "4k" ? ziel : undefined,
      budget: budget > 0 && budget < 1e6 ? budget : undefined,
      demo: text(search.demo),
      neu: text(search.neu),
      pc: text(search.pc),
    };
  },
  component: Page,
});

function Page() {
  const ready = useForgeReady();
  const { b, vorlage: old, profil, ziel, budget, demo, neu, pc } = Route.useSearch();
  const { vorlage = old } = useParams({ strict: false });
  const navigate = useNavigate();
  const [broken, setBroken] = useState(false);
  const [start, setStart] = useState<Tab>("teile");

  useEffect(() => {
    if (!ready || !(b || vorlage || profil || demo || neu || pc)) return;
    const forge = useForge.getState();
    const shared = b ? decodeBuild(b) : undefined;
    setBroken(!!b && !shared);
    if (shared) forge.spawnFrom(shared);
    else if (vorlage) forge.ensureTemplate(vorlage);
    else if (demo === "clash") forge.spawnFrom(clashDemo());
    else if (pc) {
      forge.openFresh({ name: "Mein PC", profile: "gaming" });
      setStart("upgrade");
    } else if (neu || profil) {
      forge.openFresh({ ...(profil && isProfile(profil) ? { profile: profil } : {}), ...(ziel ? { resolution: ziel } : {}), budget });
    }
    // Aus der Adresse nehmen, sonst setzt ein Neuladen den bearbeiteten Build zurück.
    void navigate({ to: "/bauen", search: {}, replace: true });
  }, [ready, b, vorlage, profil, ziel, budget, demo, neu, pc, navigate]);

  return <Shell title="Konfigurator" bar>{broken && <p role="alert" className="border-b border-line bg-surface px-4 py-3 text-center text-sm text-warn">Dieser Link ist unvollständig oder beschädigt. Du siehst deinen letzten Build.</p>}{ready ? <BuilderView key={start} start={start} /> : <p className="mx-auto max-w-6xl px-4 py-10 text-sm text-muted">Build wird geladen …</p>}</Shell>;
}
