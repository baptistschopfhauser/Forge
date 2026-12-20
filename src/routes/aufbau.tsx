import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { AssemblyView } from "@/components/assembly-view";
import { useForgeReady } from "@/components/hydrate";
import { Shell } from "@/components/shell";

export const Route = createFileRoute("/aufbau")({
  validateSearch: ({ schritt }: Record<string, unknown>): { schritt?: number } => ({ schritt: Number(schritt) > 1 ? Math.floor(Number(schritt)) : undefined }),
  component: Page,
});

function Page() {
  const ready = useForgeReady();
  const navigate = useNavigate();
  const { schritt = 1 } = Route.useSearch();
  return (
    <Shell title="Bauanleitung">
      {ready ? <AssemblyView at={schritt - 1} onStep={(at) => void navigate({ to: "/aufbau", search: { schritt: at ? at + 1 : undefined }, replace: true, resetScroll: false })} /> : <p className="mx-auto max-w-6xl px-4 py-10 text-sm text-muted">Build wird geladen …</p>}
    </Shell>
  );
}
