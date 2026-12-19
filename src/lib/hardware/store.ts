import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { templateById, type Template } from "./templates";
import { clearSlot, emptyBuild, install, retarget, toggleOwned } from "./mutate";
import { partIds } from "./estimate";
import { DEFAULT_ENERGY, SERVER_ENERGY, type Energy } from "./power";
import type { SharedBuild } from "./share";
import type { Build, ProfileId, Resolution, Side, SlotKey } from "./types";

type State = {
  builds: Build[];
  activeId: string;
  hydrated: boolean;
  history: Build[];
  setHydrated: (value: boolean) => void;
  touch: (recipe: (build: Build) => Build) => void;
  installPart: (slot: SlotKey, id: string, from?: string) => void;
  removePart: (slot: SlotKey, index?: number) => void;
  setProfile: (profile: ProfileId) => void;
  setResolution: (resolution: Resolution) => void;
  rename: (name: string) => void;
  openFresh: (start?: Partial<Pick<Build, "profile" | "resolution" | "budget">>) => void;
  spawnFrom: (source: SharedBuild) => void;
  ensureTemplate: (id: string) => void;
  activate: (id: string) => void;
  removeBuild: (id: string) => void;
  applySwaps: (swaps: { slot: SlotKey; id: string; from: string }[]) => void;
  undo: () => void;
  setBudget: (value: number | undefined) => void;
  setRadiatorSide: (side: Side) => void;
  toggleOwned: (id: string) => void;
  /** Stromannahmen, getrennt für Rechner und Dauerläufer. */
  energy: Record<"pc" | "server", Energy>;
  setEnergy: (kind: "pc" | "server", patch: Partial<Energy>) => void;
};

const FIRST = "build-local";
const newId = () => `b-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
const content = ({ name, parts }: Pick<Build, "name" | "parts">) => JSON.stringify([name, parts]);

function replaceActive(state: State, next: Build): Pick<State, "builds"> {
  return { builds: state.builds.map((build) => (build.id === state.activeId ? next : build)) };
}

export const useForge = create<State>()(
  persist(
    (set, get) => ({
      builds: [emptyBuild(FIRST, "Neuer Build")],
      activeId: FIRST,
      hydrated: false,
      history: [],
      energy: { pc: DEFAULT_ENERGY, server: SERVER_ENERGY },
      setEnergy: (kind, patch) => set((state) => ({ energy: { ...state.energy, [kind]: { ...state.energy[kind], ...patch } } })),
      setRadiatorSide: (side) => get().touch((build) => retarget(build, { radiatorSide: side })),
      toggleOwned: (id) => get().touch((build) => toggleOwned(build, id)),
      setHydrated: (value) => set({ hydrated: value }),
      touch: (recipe) => {
        const current = get().builds.find((build) => build.id === get().activeId) ?? get().builds[0];
        set((state) => ({
          history: [...state.history, current].slice(-30),
          ...replaceActive(state, recipe(current)),
        }));
      },
      installPart: (slot, id, from) => get().touch((build) => install(build, slot, id, from)),
      removePart: (slot, index) => get().touch((build) => clearSlot(build, slot, index)),
      setProfile: (profile) => get().touch((build) => retarget(build, { profile })),
      setResolution: (resolution) => get().touch((build) => retarget(build, { resolution })),
      // Ohne touch: Sonst füllt jeder Tastendruck die Rückgängig-Liste.
      rename: (name) => set((state) => ({ builds: state.builds.map((build) => (build.id === state.activeId ? retarget(build, { name }) : build)) })),
      openFresh: (start = {}) => {
        // Ein noch leerer Build wird weiterbenutzt, ein begonnener nie überschrieben.
        const empty = get().builds.find((build) => partIds(build).length === 0);
        const build = retarget(empty ?? emptyBuild(newId()), start);
        set((state) => ({ builds: [build, ...state.builds.filter((item) => item.id !== build.id)], activeId: build.id, history: [] }));
      },
      spawnFrom: (source) => {
        const same = get().builds.find((build) => content(build) === content(source));
        const build: Build = { ...same, ...source, id: same?.id ?? newId(), updatedAt: Date.now() };
        set((state) => ({ builds: [build, ...state.builds.filter((item) => item.id !== build.id)], activeId: build.id, history: [] }));
      },
      ensureTemplate: (id) => {
        const template: Template | undefined = templateById(id);
        if (!template) return;
        get().spawnFrom({ name: template.name, profile: template.profile, resolution: template.resolution, parts: structuredClone(template.parts) });
      },
      activate: (id) => set({ activeId: id, history: [] }),
      removeBuild: (id) => {
        const left = get().builds.filter((build) => build.id !== id);
        if (!left.length) {
          const fresh = emptyBuild(FIRST, "Neuer Build");
          set({ builds: [fresh], activeId: fresh.id, history: [] });
          return;
        }
        if (get().activeId === id) set({ builds: left, activeId: left[0].id, history: [] });
        else set({ builds: left });
      },
      applySwaps: (swaps) => {
        get().touch((build) => swaps.reduce((cursor, swap) => install(cursor, swap.slot, swap.id, swap.from), build));
      },
      undo: () => {
        const prev = get().history.at(-1);
        if (!prev || prev.id !== get().activeId) return;
        set((state) => ({
          history: state.history.slice(0, -1),
          builds: state.builds.map((build) => (build.id === state.activeId ? prev : build)),
        }));
      },
      setBudget: (value) => {
        const current = get().builds.find((build) => build.id === get().activeId) ?? get().builds[0];
        set((state) => replaceActive(state, { ...current, budget: value, updatedAt: Date.now() }));
      },
    }),
    {
      name: "forge-builds",
      storage: createJSONStorage(() =>
        typeof window === "undefined"
          ? { getItem: () => null, setItem: () => undefined, removeItem: () => undefined }
          : localStorage,
      ),
      skipHydration: true,
      version: 1,
      // Version 0 kannte nur ein Speicherkit je Build.
      migrate: (saved) => {
        const state = saved as Pick<State, "builds" | "activeId" | "energy">;
        return { ...state, builds: state.builds.map((build) => ({ ...build, parts: { ...build.parts, memory: [build.parts.memory ?? []].flat() } })) };
      },
      partialize: (state) => ({ builds: state.builds, activeId: state.activeId, energy: state.energy }),
    },
  ),
);

export function useActiveBuild() {
  return useForge((state) => state.builds.find((build) => build.id === state.activeId) ?? state.builds[0]);
}
