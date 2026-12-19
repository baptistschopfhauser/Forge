import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useForgeReady, useRackReady } from "@/components/hydrate";
import { RackView } from "@/components/rack-view";
import { Shell } from "@/components/shell";
import { landRack } from "@/lib/hardware/backup";
import { fromTemplate } from "@/lib/hardware/rack-plan";
import { EMPTY_RACK, useRack } from "@/lib/hardware/rack-store";
import { RACK_TEMPLATES } from "@/lib/hardware/racks";
import { decodeRack } from "@/lib/hardware/share";

const text = (value: unknown) => (typeof value === "string" ? value : undefined);

export const Route = createFileRoute("/rack")({
  validateSearch: (search): { r?: string; vorlage?: string; neu?: string } => ({ r: text(search.r), vorlage: text(search.vorlage), neu: search.neu ? "1" : undefined }),
  component: Page,
});

function Page() {
  const builds = useForgeReady();
  const rack = useRackReady();
  const { r, vorlage, neu } = Route.useSearch();
  const navigate = useNavigate();
  const [broken, setBroken] = useState(false);

  useEffect(() => {
    // Auf beide Speicher warten: Geteilte Racks bringen eigene Server mit.
    if (!builds || !rack || !(r || vorlage || neu)) return;
    const { plan, put } = useRack.getState();
    const shared = r ? decodeRack(r) : undefined;
    setBroken(!!r && !shared);
    const template = RACK_TEMPLATES.find((item) => item.id === vorlage);
    if (shared) put(landRack(shared));
    else if (template) put(fromTemplate(template));
    else if (neu && plan.cabinet) put(EMPTY_RACK);
    // Aus der Adresse nehmen, sonst setzt ein Neuladen das bearbeitete Rack zurück.
    void navigate({ to: "/rack", search: {}, replace: true });
  }, [builds, rack, r, vorlage, neu, navigate]);

  return <Shell title="Rackplaner">{broken && <p role="alert" className="border-b border-line bg-surface px-4 py-3 text-center text-sm text-warn">Dieser Link ist unvollständig oder beschädigt. Deine Racks sind unverändert.</p>}{builds && rack ? <RackView /> : <p className="mx-auto max-w-6xl px-4 py-10 text-sm text-muted">Rack wird geladen …</p>}</Shell>;
}
