import { create } from 'zustand';
import { cloneShow, createDefaultShow, parseShowFile, resolveFixtureState } from './serialization';
import {
  DEFAULT_FIXTURE_STATE,
  type CameraPreset,
  type ConsoleMode,
  type FixtureMount,
  type FixtureState,
  type FixtureStatePatch,
  type PatchEntry,
  type SelectionMode,
  type ShowFile,
  type Truss,
} from './types';

export interface ConsoleState {
  show: ShowFile;
  mode: ConsoleMode;
  selection: string[];
  /** Valores objetivo del programador; el motor 3D interpola internamente. */
  programmer: FixtureState;
  activeCueId: string | null;
  cameraPreset: CameraPreset;
  showGrid: boolean;
  showAxes: boolean;
  showSelectionRings: boolean;

  setMode: (mode: ConsoleMode) => void;
  setCameraPreset: (preset: CameraPreset) => void;
  toggleViewportOption: (option: 'showGrid' | 'showAxes' | 'showSelectionRings') => void;
  setSelection: (ids: string[]) => void;
  selectByMode: (mode: SelectionMode) => void;
  setProgrammer: (patch: FixtureStatePatch) => void;
  setActiveCue: (cueId: string | null) => void;
  setAtmosphere: (patch: Partial<NonNullable<ShowFile['atmosphere']>>) => void;

  addTruss: (truss: Truss) => void;
  removeTruss: (id: string) => void;
  addFixture: (entry: PatchEntry) => void;
  removeFixture: (id: string) => void;
  updatePatchEntry: (id: string, patch: Partial<PatchEntry>) => void;

  loadShow: (json: string) => void;
  resetShow: () => void;
}

function nextId(prefix: string, existing: string[]): string {
  let n = 1;
  while (existing.includes(`${prefix}-${String(n).padStart(2, '0')}`)) n += 1;
  return `${prefix}-${String(n).padStart(2, '0')}`;
}

function nextDmxAddress(patch: PatchEntry[]): number {
  return patch.reduce((max, entry) => Math.max(max, entry.dmxAddress), 0) + 10;
}

export const useConsoleStore = create<ConsoleState>((set, get) => ({
  show: createDefaultShow(),
  mode: 'build',
  selection: ['fix-01'],
  programmer: { ...DEFAULT_FIXTURE_STATE },
  activeCueId: null,
  cameraPreset: 'foh',
  showGrid: true,
  showAxes: false,
  showSelectionRings: true,

  setMode: (mode) => set({ mode }),
  setCameraPreset: (cameraPreset) => set({ cameraPreset }),
  toggleViewportOption: (option) => set((state) => ({ [option]: !state[option] })),

  setSelection: (ids) => {
    const valid = new Set(get().show.patch.map((f) => f.id));
    const selection = ids.filter((id) => valid.has(id));
    set({
      selection,
      programmer: selection.length > 0 ? { ...DEFAULT_FIXTURE_STATE } : { ...DEFAULT_FIXTURE_STATE },
    });
  },

  selectByMode: (mode) => {
    const ids = get().show.patch.map((f) => f.id);
    if (mode === 'all') {
      set({ selection: ids });
      return;
    }
    const middle = Math.floor(ids.length / 2);
    const selection = ids.filter((_, i) => {
      switch (mode) {
        case 'odd':
          return i % 2 === 0;
        case 'even':
          return i % 2 === 1;
        case 'wings':
          return i < middle || i >= ids.length - middle;
        case 'single':
          return false;
      }
    });
    set({ selection });
  },

  setProgrammer: (patch) =>
    set((state) => ({ programmer: { ...state.programmer, ...patch } })),

  setActiveCue: (activeCueId) => set({ activeCueId }),

  setAtmosphere: (patch) =>
    set((state) => ({
      show: {
        ...state.show,
        atmosphere: {
          hazeDensity: state.show.atmosphere?.hazeDensity ?? 0.35,
          ambientIntensity: state.show.atmosphere?.ambientIntensity ?? 0.22,
          ...patch,
        },
      },
    })),

  addTruss: (truss) =>
    set((state) => ({
      show: {
        ...state.show,
        stage: { ...state.show.stage, trusses: [...state.show.stage.trusses, truss] },
      },
    })),

  removeTruss: (id) =>
    set((state) => ({
      show: {
        ...state.show,
        stage: {
          ...state.show.stage,
          trusses: state.show.stage.trusses.filter((t) => t.id !== id),
        },
        patch: state.show.patch.filter((f) => f.trussId !== id),
      },
      selection: state.selection.filter(
        (sel) => state.show.patch.find((f) => f.id === sel)?.trussId !== id,
      ),
    })),

  addFixture: (entry) =>
    set((state) => ({
      show: { ...state.show, patch: [...state.show.patch, entry] },
      selection: [entry.id],
    })),

  removeFixture: (id) =>
    set((state) => ({
      show: { ...state.show, patch: state.show.patch.filter((f) => f.id !== id) },
      selection: state.selection.filter((sel) => sel !== id),
    })),

  updatePatchEntry: (id, patch) =>
    set((state) => ({
      show: {
        ...state.show,
        patch: state.show.patch.map((entry) => (entry.id === id ? { ...entry, ...patch } : entry)),
      },
    })),

  loadShow: (json) => {
    const show = parseShowFile(json);
    set({
      show,
      selection: [],
      activeCueId: null,
      programmer: resolveFixtureState({}),
    });
  },

  resetShow: () =>
    set({
      show: cloneShow(createDefaultShow()),
      selection: ['fix-01'],
      activeCueId: null,
      programmer: resolveFixtureState({}),
      cameraPreset: 'foh',
    }),
}));

/** Factoría para añadir un foco desde el modo Construcción. */
export function createPatchEntry(options: {
  definitionId: string;
  trussId: string | null;
  offsetX: number;
  offsetZ?: number;
  mount?: FixtureMount;
  existing: PatchEntry[];
}): PatchEntry {
  const { definitionId, trussId, offsetX, offsetZ, mount = 'down', existing } = options;
  return {
    id: nextId('fix', existing.map((e) => e.id)),
    definitionId,
    trussId,
    offsetX,
    ...(offsetZ !== undefined ? { offsetZ } : {}),
    universe: 1,
    dmxAddress: nextDmxAddress(existing),
    mount,
    label: definitionId.toUpperCase(),
  };
}
