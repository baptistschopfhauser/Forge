import { createFileRoute } from "@tanstack/react-router";
import { useForgeReady } from "@/components/hydrate";
import { MyPcView } from "@/components/my-pc-view";
import { Shell } from "@/components/shell";

export const Route = createFileRoute("/mein-pc")({ component: Page });

function Page() {
  const ready = useForgeReady();
  return <Shell title="Mein PC">{ready ? <MyPcView /> : <p className="mx-auto max-w-6xl px-4 py-10 text-sm text-muted">Dein PC wird geladen …</p>}</Shell>;
}
