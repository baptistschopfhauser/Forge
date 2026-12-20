import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { templateById, type Template } from "./templates";
import { blankParts, clearSlot, emptyBuild, install, retarget, toggleOwned } from "./mutate";
import { partIds } from "./estimate";
import { applyOwnPrices, type OwnPrices } from "./own-prices";
import { DEFAULT_ENERGY, SERVER_ENERGY, type Energy } from "./power";
import type { SharedBuild } from "./share";
import type { Build, ProfileId, Resolution, Side, SlotKey } from "./types";

type State = {
  builds: Build[];
  /** Der Rechner, der schon dasteht. Getrennt von den Builds, damit ihn beim Planen nichts verändert. */
  mine?: Build;
  setMine: (mine: Build | undefined) => void;
  activeId: string;
  hydrated: boolean;
  /** Luftstrom in jeder 3D-Ansicht. Nach dem Neuladen wieder aus. */
  airflow: boolean;
  setAirflow: (value: boolean) => void;
  /** Luft scheint durch alle Teile hindurch. Aus: zu sehen ist nur, was vor ihnen liegt. */
  airThrough: boolean;
  setAirThrough: (value: boolean) => void;
  history: Build[];
  setHydrated: (value: boolean) => void;
  touch: (recipe: (build: Build) => Build) => void;
  installPart: (slot: SlotKey, id: string, from?: string) => void;
  removePart: (slot: SlotKey, index?: number) => void;
  setProfile: (profile: ProfileId) => void;
  setResolution: (resolution: Resolution) => void;
  rename: (name: string) => void;
  openFresh: (start?: Partial<Pick<Build, "name" | "profile" | "resolution" | "budget">>) => void;
  /** Legt einen Build dazu, ohne ihn zu öffnen. Gibt es den Inhalt schon, kommt der vorhandene zurück. */
  adopt: (source: SharedBuild) => Build;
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
  /** Gemerkte Teile, zuletzt gemerkte vorn. */
  favorites: string[];
  toggleFavorite: (id: string) => void;
  /** Zuletzt angesehene Teile, über alle Arten. */
  recent: string[];
  look: (id: string) => void;
  prices: OwnPrices;
  setPrices: (prices: OwnPrices) => void;
  /** Ohne Preis gilt wieder der Richtpreis. */
  setPrice: (id: string, price: number | undefined) => void;
};

const FIRST = "build-local";
const newId = () => `b-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
/** Unabhängig davon, in welcher Reihenfolge die Teile eingebaut wurden. */
const content = ({ name, parts }: Pick<Build, "name" | "parts">) => JSON.stringify([name, Object.entries(parts).filter(([, value]) => value !== undefined).sort(([a], [b]) => a.localeCompare(b))]);

function replaceActive(state: State, next: Build): Pick<State, "builds"> {
  return { builds: state.builds.map((build) => (build.id === state.activeId ? next : build)) };
}

export const useForge = create<State>()(
  persist(
    (set, get) => ({
      builds: [emptyBuild(FIRST, "Neuer Build")],
      setMine: (mine) => set({ mine }),
      activeId: FIRST,
      hydrated: false,
      airflow: false,
      setAirflow: (airflow) => set({ airflow }),
      airThrough: true,
      setAirThrough: (airThrough) => set({ airThrough }),
      history: [],
      energy: { pc: DEFAULT_ENERGY, server: SERVER_ENERGY },
      favorites: [],
      toggleFavorite: (id) => set(({ favorites }) => ({ favorites: favorites.includes(id) ? favorites.filter((item) => item !== id) : [id, ...favorites] })),
      recent: [],
      look: (id) => set(({ recent }) => ({ recent: [id, ...recent.filter((item) => item !== id)].slice(0, 24) })),
      prices: {},
      setPrices: (prices) => {
        applyOwnPrices(prices);
        // Neue Objekte, damit jede Ansicht ihre Summe neu rechnet.
        set((state) => ({ prices, builds: state.builds.map((build) => ({ ...build })), mine: state.mine && { ...state.mine } }));
      },
      setPrice: (id, price) => {
        const { [id]: _, ...rest } = get().prices;
        get().setPrices(price === undefined ? rest : { ...rest, [id]: price });
      },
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
      adopt: (source) => {
        const same = get().builds.find((build) => content(build) === content(source));
        if (same) return same;
        const build: Build = { ...source, id: newId(), updatedAt: Date.now() };
        set((state) => ({ builds: [build, ...state.builds] }));
        return build;
      },
      spawnFrom: (source) => {
        const { id } = get().adopt(source);
        const build: Build = { ...source, id, updatedAt: Date.now() };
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
      version: 2,
      // Version 0 kannte nur ein Speicherkit je Build, Version 1 keine eigene Wasserkühlung.
      migrate: (saved) => {
        const state = saved as Pick<State, "builds" | "activeId" | "energy">;
        return { ...state, builds: state.builds.map((build) => ({ ...build, parts: { ...blankParts(), ...build.parts, memory: [build.parts.memory ?? []].flat() } })) };
      },
      partialize: (state) => ({ builds: state.builds, mine: state.mine, activeId: state.activeId, energy: state.energy, prices: state.prices, favorites: state.favorites, recent: state.recent }),
      merge: (saved, current) => {
        const state = { ...current, ...(saved as Partial<State>) };
        // Vor dem ersten Bild, sonst rechnen die Summen noch mit den Richtpreisen.
        applyOwnPrices(state.prices);
        return state;
      },
    },
  ),
);

export function useActiveBuild() {
  return useForge((state) => state.builds.find((build) => build.id === state.activeId) ?? state.builds[0]);
}
