import { create } from 'zustand';
import { cloneShow, createDefaultShow, parseShowFile } from './serialization';
import {
  type CameraPreset,
  type ConsoleMode,
  type Cue,
  type FixtureMount,
  type FixtureStatePatch,
  type FxDefinition,
  type PatchEntry,
  type SelectionMode,
  type ShowFile,
  type StageModel,
  type Truss,
} from './types';

export interface ShowHistory {
  past: ShowFile[];
  future: ShowFile[];
}

export interface ConsoleState {
  show: ShowFile;
  history: ShowHistory;
  mode: ConsoleMode;
  selection: string[];
  modelSelection: string | null;
  /** Atributos modificados en el programador (sin valores por defecto); el motor 3D interpola. */
  programmer: FixtureStatePatch;
  /** Ediciones pendientes del programador conservadas por foco al cambiar la selección. */
  fixtureProgrammer: Record<string, FixtureStatePatch>;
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
  setFixtureProgrammer: (id: string, patch: FixtureStatePatch) => void;
  clearProgrammer: () => void;
  setActiveCue: (cueId: string | null) => void;
  setAtmosphere: (patch: Partial<NonNullable<ShowFile['atmosphere']>>) => void;

  addTruss: (truss: Truss) => void;
  removeTruss: (id: string) => void;
  addFixture: (entry: PatchEntry) => void;
  removeFixture: (id: string) => void;
  updatePatchEntry: (id: string, patch: Partial<PatchEntry>) => void;
  setModelSelection: (id: string | null) => void;
  addModel: (model: StageModel) => void;
  removeModel: (id: string) => void;
  updateModel: (id: string, patch: Partial<StageModel>) => void;

  addCue: (cue: Cue) => void;
  deleteCue: (id: string) => void;
  updateCue: (id: string, patch: Partial<Cue>) => void;
  addFx: (fx: FxDefinition) => void;
  updateFx: (id: string, patch: Partial<FxDefinition>) => void;
  removeFx: (id: string) => void;
  undo: () => void;
  redo: () => void;

  loadShow: (json: string) => void;
  resetShow: () => void;
}

const HISTORY_LIMIT = 50;

function commitShow(state: ConsoleState, show: ShowFile): Pick<ConsoleState, 'show' | 'history'> {
  return {
    show,
    history: {
      past: [...state.history.past, cloneShow(state.show)].slice(-HISTORY_LIMIT),
      future: [],
    },
  };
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
  history: { past: [], future: [] },
  mode: 'build',
  selection: ['fix-01'],
  modelSelection: null,
  programmer: {},
  fixtureProgrammer: {},
  activeCueId: 'cue-1',
  cameraPreset: 'foh',
  showGrid: true,
  showAxes: false,
  showSelectionRings: true,

  setMode: (mode) => set({ mode }),
  setCameraPreset: (cameraPreset) => set({ cameraPreset }),
  toggleViewportOption: (option) => set((state) => ({ [option]: !state[option] })),

  setSelection: (ids) => {
    const valid = new Set(get().show.patch.map((f) => f.id));
    set((state) => {
      const selection = ids.filter((id) => valid.has(id));
      const activeCue = state.show.cues.find((cue) => cue.id === state.activeCueId);
      const programmer = selection.length === 1
        ? {
            ...(activeCue?.states[selection[0]!]
              ?? state.fixtureProgrammer[selection[0]!]
              ?? {}),
          }
        : {};
      return { selection, modelSelection: null, programmer };
    });
  },

  setModelSelection: (id) =>
    set((state) => ({
      modelSelection: id && state.show.models?.some((m) => m.id === id) ? id : null,
      selection: [],
      programmer: {},
      fixtureProgrammer: state.fixtureProgrammer,
    })),

  selectByMode: (mode) => {
    const ids = get().show.patch.map((f) => f.id);
    if (mode === 'all') {
      set({ selection: ids, modelSelection: null });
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
    set({ selection, modelSelection: null });
  },

  setProgrammer: (patch) =>
    set((state) => {
      const programmer = { ...state.programmer, ...patch };
      const fixtureProgrammer = { ...state.fixtureProgrammer };
      const activeCue = state.show.cues.find((cue) => cue.id === state.activeCueId);
      let show = state.show;
      for (const id of state.selection) {
        fixtureProgrammer[id] = { ...(fixtureProgrammer[id] ?? {}), ...patch };
        if (activeCue) {
          show = {
            ...show,
            cues: show.cues.map((cue) => cue.id === activeCue.id
              ? {
                  ...cue,
                  states: {
                    ...cue.states,
                    [id]: { ...(cue.states[id] ?? {}), ...patch },
                  },
                }
              : cue),
          };
        }
      }
      return activeCue
        ? { ...commitShow(state, show), programmer, fixtureProgrammer }
        : { programmer, fixtureProgrammer };
    }),

  setFixtureProgrammer: (id, patch) =>
    set((state) => {
      const fixtureProgrammer = {
        ...state.fixtureProgrammer,
        [id]: { ...(state.fixtureProgrammer[id] ?? {}), ...patch },
      };
      const activeCue = state.show.cues.find((cue) => cue.id === state.activeCueId);
      if (!activeCue) {
        return {
          fixtureProgrammer,
          programmer: state.selection.includes(id)
            ? { ...state.programmer, ...patch }
            : state.programmer,
        };
      }
      const show = {
        ...state.show,
        cues: state.show.cues.map((cue) => cue.id === activeCue.id
          ? {
              ...cue,
              states: {
                ...cue.states,
                [id]: { ...(cue.states[id] ?? {}), ...patch },
              },
            }
          : cue),
      };
      return {
        ...commitShow(state, show),
        fixtureProgrammer,
        programmer: state.selection.includes(id)
          ? { ...state.programmer, ...patch }
          : state.programmer,
      };
    }),

  clearProgrammer: () =>
    set({ programmer: {}, fixtureProgrammer: {} }),

  setActiveCue: (activeCueId) =>
    set((state) => {
      const activeCue = state.show.cues.find((cue) => cue.id === activeCueId);
      const programmer = state.selection.length === 1
        ? { ...(activeCue?.states[state.selection[0]!] ?? {}) }
        : {};
      return { activeCueId, programmer, fixtureProgrammer: {} };
    }),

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
    set((state) => commitShow(state, {
      ...state.show,
      stage: { ...state.show.stage, trusses: [...state.show.stage.trusses, truss] },
    })),

  removeTruss: (id) =>
    set((state) => ({
      ...commitShow(state, {
        ...state.show,
        stage: {
          ...state.show.stage,
          trusses: state.show.stage.trusses.filter((t) => t.id !== id),
        },
        patch: state.show.patch.filter((f) => f.trussId !== id),
      }),
      selection: state.selection.filter(
        (sel) => state.show.patch.find((f) => f.id === sel)?.trussId !== id,
      ),
    })),

  addFixture: (entry) =>
    set((state) => ({
      ...commitShow(state, { ...state.show, patch: [...state.show.patch, entry] }),
      selection: [entry.id],
    })),

  removeFixture: (id) =>
    set((state) => ({
      ...commitShow(state, {
        ...state.show,
        patch: state.show.patch.filter((f) => f.id !== id),
      }),
      selection: state.selection.filter((sel) => sel !== id),
      fixtureProgrammer: Object.fromEntries(
        Object.entries(state.fixtureProgrammer).filter(([fixtureId]) => fixtureId !== id),
      ),
    })),

  updatePatchEntry: (id, patch) =>
    set((state) => commitShow(state, {
      ...state.show,
      patch: state.show.patch.map((entry) => (entry.id === id ? { ...entry, ...patch } : entry)),
    })),

  addModel: (model) =>
    set((state) => ({
      ...commitShow(state, { ...state.show, models: [...(state.show.models ?? []), model] }),
      modelSelection: model.id,
      selection: [],
      programmer: {},
    })),

  removeModel: (id) =>
    set((state) => ({
      ...commitShow(state, {
        ...state.show,
        models: (state.show.models ?? []).filter((model) => model.id !== id),
      }),
      modelSelection: state.modelSelection === id ? null : state.modelSelection,
    })),

  updateModel: (id, patch) =>
    set((state) => commitShow(state, {
      ...state.show,
      models: (state.show.models ?? []).map((model) => (model.id === id ? { ...model, ...patch } : model)),
    })),

  addCue: (cue) =>
    set((state) => commitShow(state, {
      ...state.show,
      cues: [...state.show.cues, cue],
    })),

  deleteCue: (id) =>
    set((state) => ({
      ...commitShow(state, {
        ...state.show,
        cues: state.show.cues.filter((c) => c.id !== id),
      }),
      activeCueId: state.activeCueId === id ? null : state.activeCueId,
    })),

  updateCue: (id, patch) =>
    set((state) => commitShow(state, {
      ...state.show,
      cues: state.show.cues.map((cue) => (cue.id === id ? { ...cue, ...patch } : cue)),
    })),

  addFx: (fx) =>
    set((state) => commitShow(state, {
      ...state.show,
      fx: [...(state.show.fx ?? []), fx],
    })),

  updateFx: (id, patch) =>
    set((state) => commitShow(state, {
      ...state.show,
      fx: (state.show.fx ?? []).map((fx) => (fx.id === id ? { ...fx, ...patch } : fx)),
    })),

  removeFx: (id) =>
    set((state) => commitShow(state, {
      ...state.show,
      fx: (state.show.fx ?? []).filter((fx) => fx.id !== id),
    })),

  undo: () =>
    set((state) => {
      const previous = state.history.past.at(-1);
      if (!previous) return {};
      return {
        show: previous,
        history: {
          past: state.history.past.slice(0, -1),
          future: [cloneShow(state.show), ...state.history.future].slice(0, HISTORY_LIMIT),
        },
      };
    }),

  redo: () =>
    set((state) => {
      const next = state.history.future[0];
      if (!next) return {};
      return {
        show: next,
        history: {
          past: [...state.history.past, cloneShow(state.show)].slice(-HISTORY_LIMIT),
          future: state.history.future.slice(1),
        },
      };
    }),

  loadShow: (json) => {
    const show = parseShowFile(json);
    set({
      show,
      history: { past: [], future: [] },
      selection: [],
      modelSelection: null,
      activeCueId: null,
      programmer: {},
      fixtureProgrammer: {},
    });
  },

  resetShow: () =>
    set({
      show: cloneShow(createDefaultShow()),
      history: { past: [], future: [] },
      selection: ['fix-01'],
      modelSelection: null,
      activeCueId: 'cue-1',
      programmer: {},
      fixtureProgrammer: {},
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

/** Factoría para colocar un maniquí de intérprete en el escenario. */
export function createStageModel(existing: StageModel[]): StageModel {
  let n = 1;
  while (existing.some((model) => model.id === `actor-${String(n).padStart(2, '0')}`)) n += 1;
  const slot = (existing.length % 5) - 2; // reparte a lo ancho del centro
  return {
    id: `actor-${String(n).padStart(2, '0')}`,
    name: `Intérprete ${n}`,
    position: [slot * 1.5, 0, 0],
    height: 1.75,
    rotationY: 0,
  };
}
