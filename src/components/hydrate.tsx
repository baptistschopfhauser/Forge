import { useEffect } from "react";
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
