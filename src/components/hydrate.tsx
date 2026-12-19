import { useEffect, useState } from "react";
import { useRack } from "@/lib/hardware/rack-store";
import { useForge } from "@/lib/hardware/store";

export function useForgeReady() {
  const ready = useForge((state) => state.hydrated);
  const setHydrated = useForge((state) => state.setHydrated);
  useEffect(() => {
    let live = true;
    void Promise.resolve(useForge.persist.rehydrate()).finally(() => {
      if (live) setHydrated(true);
    });
    return () => {
      live = false;
    };
  }, [setHydrated]);
  return ready;
}

/** Vorher ist das Rack leer. Wer es dann schon ändert, überschreibt das gespeicherte. */
export function useRackReady() {
  const [ready, setReady] = useState(false);
  useEffect(() => void Promise.resolve(useRack.persist.rehydrate()).finally(() => setReady(true)), []);
  return ready;
}
