import { createFileRoute } from "@tanstack/react-router";
import { GuideView } from "@/components/guide-view";
import { useForgeReady } from "@/components/hydrate";
import { Shell } from "@/components/shell";
import { isProfile } from "@/lib/hardware/profiles";
import type { ProfileId, Resolution } from "@/lib/hardware/types";

type Search = { profil?: ProfileId; ziel?: Resolution; budget?: number };

export const Route = createFileRoute("/schritte")({
  validateSearch: ({ profil, ziel, budget }: Record<string, unknown>): Search => ({
    profil: typeof profil === "string" && isProfile(profil) ? profil : undefined,
    ziel: ziel === "1080" || ziel === "1440" || ziel === "4k" ? ziel : String(ziel) === "1080" || String(ziel) === "1440" ? (String(ziel) as Resolution) : undefined,
    budget: Number(budget) > 0 && Number(budget) < 1e6 ? Number(budget) : undefined,
  }),
  component: Page,
});

function Page() {
  const ready = useForgeReady();
  const { profil, ziel, budget } = Route.useSearch();
  return <Shell title="Schritt für Schritt">{ready ? <GuideView key={`${profil}${ziel}${budget}`} profile={profil} resolution={ziel} budget={budget} /> : <p className="mx-auto max-w-6xl px-4 py-10 text-sm text-muted">Build wird geladen …</p>}</Shell>;
}
