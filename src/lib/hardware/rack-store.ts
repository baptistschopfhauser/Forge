import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { fromTemplate, type RackPlan } from "./rack-plan";
import { RACK_TEMPLATES } from "./racks";

type State = {
  plan: RackPlan;
  history: RackPlan[];
  change: (next: Partial<RackPlan>) => void;
  rename: (name: string) => void;
  undo: () => void;
};

/** Das eine Rack, an dem gerade geplant wird. Eigene Server stehen weiter bei den Builds. */
export const useRack = create<State>()(
  persist(
    (set) => ({
      plan: fromTemplate(RACK_TEMPLATES[1]),
      history: [],
      change: (next) => set(({ plan, history }) => ({ plan: { ...plan, ...next }, history: [...history, plan].slice(-30) })),
      // Ohne Eintrag in der Liste, sonst füllt sie jeder Tastendruck.
      rename: (name) => set(({ plan }) => ({ plan: { ...plan, name } })),
      undo: () => set(({ plan, history }) => ({ plan: history.at(-1) ?? plan, history: history.slice(0, -1) })),
    }),
    {
      name: "forge-rack",
      storage: createJSONStorage(() =>
        typeof window === "undefined"
          ? { getItem: () => null, setItem: () => undefined, removeItem: () => undefined }
          : localStorage,
      ),
      skipHydration: true,
      version: 1,
      partialize: ({ plan }) => ({ plan }),
    },
  ),
);
