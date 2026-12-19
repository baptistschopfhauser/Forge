import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useForgeReady } from "@/components/hydrate";
import { RackView } from "@/components/rack-view";
import { Shell } from "@/components/shell";
import { fromTemplate } from "@/lib/hardware/rack-plan";
import { useRack } from "@/lib/hardware/rack-store";
import { RACK_TEMPLATES } from "@/lib/hardware/racks";

export const Route = createFileRoute("/rack")({
  validateSearch: (search): { vorlage?: string } => ({ vorlage: typeof search.vorlage === "string" ? search.vorlage : undefined }),
  component: Page,
});

function Page() {
  const builds = useForgeReady();
  const [rack, setRack] = useState(false);
  const { vorlage } = Route.useSearch();
  const navigate = useNavigate();

  useEffect(() => void Promise.resolve(useRack.persist.rehydrate()).finally(() => setRack(true)), []);
  useEffect(() => {
    if (!rack || !vorlage) return;
    const template = RACK_TEMPLATES.find((item) => item.id === vorlage);
    if (template) useRack.getState().change(fromTemplate(template));
    // Aus der Adresse nehmen, sonst setzt ein Neuladen das bearbeitete Rack zurück.
    void navigate({ to: "/rack", search: {}, replace: true });
  }, [rack, vorlage, navigate]);

  return <Shell>{builds && rack ? <RackView /> : <p className="mx-auto max-w-6xl px-4 py-10 text-sm text-muted">Rack wird geladen …</p>}</Shell>;
}
