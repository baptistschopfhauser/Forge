import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { RackPlan } from "./rack-plan";

export const EMPTY_RACK: RackPlan = { name: "Neues Rack", cabinet: "", items: [] };
export type SavedRack = RackPlan & { id: string };

type State = {
  /** Das Rack, an dem gerade geplant wird. */
  plan: SavedRack;
  /** Alle anderen gespeicherten Racks, das zuletzt benutzte zuerst. */
  shelf: SavedRack[];
  history: SavedRack[];
  change: (next: Partial<RackPlan>) => void;
  /** Setzt dasselbe Gerät auf jede der Höhen. */
  add: (ref: string, spots: number[]) => void;
  /** Nimmt das zuletzt eingesetzte Stück wieder heraus. */
  drop: (ref: string) => void;
  rename: (name: string) => void;
  undo: () => void;
  /** Öffnet ein weiteres Rack, das bisherige bleibt gespeichert. Gibt es den Inhalt schon, öffnet sich dieses. */
  put: (next: RackPlan) => void;
  /** Legt ein Rack dazu, ohne es zu öffnen. Gibt zurück, ob es neu war. */
  adopt: (next: RackPlan) => boolean;
  open: (id: string) => void;
  remove: (id: string) => void;
};

const newId = () => `rack-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
const content = ({ name, cabinet, items }: RackPlan) => JSON.stringify([name, cabinet, items.map(({ ref, pos, disks }) => [ref, pos, disks?.id, disks?.count])]);
/** Ein Rack ohne Schrank ist nur die Auswahlseite und wird nicht aufgehoben. */
export const savedRacks = ({ plan, shelf }: Pick<State, "plan" | "shelf">) => (plan.cabinet ? [plan, ...shelf] : shelf);

/** Alle Racks. Eigene Server darin stehen weiter bei den Builds. */
export const useRack = create<State>()(
  persist(
    (set, get) => {
      const show = (plan: SavedRack) => set((state) => ({ plan, shelf: savedRacks(state).filter((rack) => rack.id !== plan.id), history: [] }));
      const twin = (next: RackPlan) => (next.cabinet ? savedRacks(get()).find((rack) => content(rack) === content(next)) : undefined);
      return {
        plan: { ...EMPTY_RACK, id: "rack-local" },
        shelf: [],
        history: [],
        change: (next) => set(({ plan, history }) => ({ plan: { ...plan, ...next }, history: [...history, plan].slice(-30) })),
        add: (ref, spots) => {
          const stamp = Date.now();
          get().change({ items: [...get().plan.items, ...spots.map((pos) => ({ key: `r-${stamp}-${pos}`, ref, pos }))] });
        },
        drop: (ref) => {
          const { items } = get().plan;
          const last = items.map((item) => item.ref).lastIndexOf(ref);
          if (last >= 0) get().change({ items: items.filter((_, index) => index !== last) });
        },
        // Ohne Eintrag in der Liste, sonst füllt sie jeder Tastendruck.
        rename: (name) => set(({ plan }) => ({ plan: { ...plan, name } })),
        undo: () => set(({ plan, history }) => ({ plan: history.at(-1) ?? plan, history: history.slice(0, -1) })),
        put: (next) => show(twin(next) ?? { ...next, id: newId() }),
        adopt: (next) => {
          if (twin(next)) return false;
          set(({ shelf }) => ({ shelf: [...shelf, { ...next, id: newId() }] }));
          return true;
        },
        open: (id) => {
          const rack = get().shelf.find((item) => item.id === id);
          if (rack) show(rack);
        },
        remove: (id) => {
          const { plan, shelf } = get();
          if (plan.id !== id) set({ shelf: shelf.filter((rack) => rack.id !== id) });
          else set({ plan: shelf[0] ?? { ...EMPTY_RACK, id: newId() }, shelf: shelf.slice(1), history: [] });
        },
      };
    },
    {
      name: "forge-rack",
      storage: createJSONStorage(() =>
        typeof window === "undefined"
          ? { getItem: () => null, setItem: () => undefined, removeItem: () => undefined }
          : localStorage,
      ),
      skipHydration: true,
      version: 2,
      // Bis Version 1 gab es genau ein Rack ohne Kennung.
      migrate: (saved) => ({ plan: { ...EMPTY_RACK, ...(saved as { plan?: RackPlan }).plan, id: "rack-local" }, shelf: [], history: [] }),
      partialize: ({ plan, shelf, history }) => ({ plan, shelf, history }),
    },
  ),
);
