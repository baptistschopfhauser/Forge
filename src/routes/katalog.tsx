import { createFileRoute, useParams } from "@tanstack/react-router";
import { CatalogView } from "@/components/catalog-view";
import { useForgeReady } from "@/components/hydrate";
import { Shell } from "@/components/shell";
import { getPart } from "@/lib/hardware/catalog";
import { partTitle } from "@/lib/hardware/pages";

export const Route = createFileRoute("/katalog")({
  // `teil` in der Suche stammt aus älteren Links.
  validateSearch: (search): { teil?: string } => ({
    teil: typeof search.teil === "string" && search.teil ? search.teil : undefined,
  }),
  component: Page,
});

function Page() {
  const ready = useForgeReady();
  const { teil: id } = useParams({ strict: false });
  const { teil: old } = Route.useSearch();
  const part = getPart(id ?? old);
  return <Shell title={part ? partTitle(part) : "Katalog"}>{ready ? <CatalogView selectedId={part?.id} /> : <div className="mx-auto max-w-6xl px-4 py-10 text-sm text-muted">Katalog wird geladen …</div>}</Shell>;
}
