import { createFileRoute } from "@tanstack/react-router";
import { CatalogView } from "@/components/catalog-view";
import { useForgeReady } from "@/components/hydrate";
import { Shell } from "@/components/shell";

export const Route = createFileRoute("/katalog")({
  validateSearch: (search): { teil?: string } => ({
    teil: typeof search.teil === "string" && search.teil ? search.teil : undefined,
  }),
  component: Page,
});

function Page() {
  const ready = useForgeReady();
  const { teil } = Route.useSearch();
  return <Shell title="Katalog">{ready ? <CatalogView selectedId={teil} /> : <div className="mx-auto max-w-6xl px-4 py-10 text-sm text-muted">Katalog wird geladen …</div>}</Shell>;
}
