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
  type ScenicElement,
  type Stage,
  type StagePreset,
  type FlyBarScene,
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
  stageRevision: number;
  history: ShowHistory;
  mode: ConsoleMode;
  selection: string[];
  modelSelection: string | null;
  trussSelection: string | null;
  scenicSelection: string | null;
  builderPlacement: string | null;
  builderGridSize: 1 | 0.5 | 0.25;
  builderActive: boolean;
  /** Atributos modificados en el programador (sin valores por defecto); el motor 3D interpola. */
  programmer: FixtureStatePatch;
  /** Ediciones pendientes del programador conservadas por foco al cambiar la selección. */
  fixtureProgrammer: Record<string, FixtureStatePatch>;
  activeCueId: string | null;
  cameraPreset: CameraPreset;
  showGrid: boolean;
  showAxes: boolean;
  showSelectionRings: boolean;
  workLightEnabled: boolean;
  machineryPaused: boolean;
  machineryEmergencyStopped: boolean;

  setMode: (mode: ConsoleMode) => void;
  setCameraPreset: (preset: CameraPreset) => void;
  toggleViewportOption: (option: 'showGrid' | 'showAxes' | 'showSelectionRings') => void;
  setWorkLightEnabled: (enabled: boolean) => void;
  setSelection: (ids: string[]) => void;
  selectByMode: (mode: SelectionMode) => void;
  setProgrammer: (patch: FixtureStatePatch) => void;
  setFixtureProgrammer: (id: string, patch: FixtureStatePatch) => void;
  clearProgrammer: () => void;
  setActiveCue: (cueId: string | null) => void;
  goToCue: (index: number) => void;
  nextCue: () => void;
  previousCue: () => void;
  setAtmosphere: (patch: Partial<NonNullable<ShowFile['atmosphere']>>) => void;

  addTruss: (truss: Truss) => void;
  setTrussSelection: (id: string | null) => void;
  updateTruss: (id: string, patch: Partial<Truss>) => void;
  removeTruss: (id: string) => void;
  setScenicSelection: (id: string | null) => void;
  setBuilderPlacement: (catalogId: string | null) => void;
  setBuilderGridSize: (size: 1 | 0.5 | 0.25) => void;
  setBuilderActive: (active: boolean) => void;
  addScenicElement: (element: ScenicElement) => void;
  updateScenicElement: (id: string, patch: Partial<ScenicElement>) => void;
  removeScenicElement: (id: string) => void;
  duplicateScenicElement: (id: string) => void;
  setStagePreset: (preset: StagePreset) => void;
  updateStage: (patch: Partial<Stage>) => void;
  addFlyBarScene: (scene: FlyBarScene) => void;
  updateFlyBarScene: (id: string, patch: Partial<FlyBarScene>) => void;
  removeFlyBarScene: (id: string) => void;
  setMachineryPaused: (paused: boolean) => void;
  setMachineryEmergencyStop: (stopped: boolean) => void;
  addFixture: (entry: PatchEntry) => void;
  addFixtureDefinition: (id: string, definition: import('./types').FixtureDefinition) => void;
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

function commonFixtureState(
  ids: readonly string[],
  states: Record<string, FixtureStatePatch>,
): FixtureStatePatch {
  if (ids.length === 0) return {};
  const keys = new Set(Object.keys(states[ids[0]!] ?? {}));
  for (const id of ids.slice(1)) {
    for (const key of [...keys]) {
      if (!Object.prototype.hasOwnProperty.call(states[id] ?? {}, key)) keys.delete(key);
    }
  }
  const common: FixtureStatePatch = {};
  for (const key of keys) {
    const typedKey = key as keyof FixtureStatePatch;
    const first = (states[ids[0]!] ?? {})[typedKey];
    if (ids.every((id) => (states[id] ?? {})[typedKey] === first)) {
      Object.assign(common, { [typedKey]: first });
    }
  }
  return common;
}

export const useConsoleStore = create<ConsoleState>((set, get) => ({
  show: createDefaultShow(),
  stageRevision: 0,
  history: { past: [], future: [] },
  mode: 'build',
  selection: ['fix-01'],
  modelSelection: null,
  trussSelection: null,
  scenicSelection: null,
  builderPlacement: null,
  builderActive: false,
  builderGridSize: 0.5,
  programmer: {},
  fixtureProgrammer: {},
  activeCueId: 'cue-1',
  cameraPreset: 'foh',
  showGrid: true,
  showAxes: false,
  showSelectionRings: true,
  workLightEnabled: false,
  machineryPaused: false,
  machineryEmergencyStopped: false,

  setMode: (mode) => set({ mode }),
  setCameraPreset: (cameraPreset) => set({ cameraPreset }),
  toggleViewportOption: (option) => set((state) => ({ [option]: !state[option] })),
  setWorkLightEnabled: (workLightEnabled) => set({ workLightEnabled }),

  setSelection: (ids) => {
    const valid = new Set(get().show.patch.map((f) => f.id));
    set((state) => {
      const selection = ids.filter((id) => valid.has(id));
      const activeCue = state.show.cues.find((cue) => cue.id === state.activeCueId);
      const states: Record<string, FixtureStatePatch> = {};
      for (const id of selection) {
        states[id] = {
          ...(activeCue?.states[id] ?? {}),
          ...(state.fixtureProgrammer[id] ?? {}),
        };
      }
      const programmer = commonFixtureState(selection, states);
      return {
        selection,
        modelSelection: null,
        trussSelection: null,
        scenicSelection: null,
        builderPlacement: null,
        programmer,
      };
    });
  },

  setModelSelection: (id) =>
    set((state) => ({
      modelSelection: id && state.show.models?.some((m) => m.id === id) ? id : null,
      selection: [],
      trussSelection: null,
      programmer: {},
      fixtureProgrammer: state.fixtureProgrammer,
    })),

  setTrussSelection: (id) =>
    set((state) => ({
      trussSelection: id && state.show.stage.trusses.some((truss) => truss.id === id) ? id : null,
      selection: [],
      modelSelection: null,
      scenicSelection: null,
      builderPlacement: null,
      programmer: {},
      fixtureProgrammer: {},
    })),

  selectByMode: (mode) => {
    const ids = get().show.patch.map((f) => f.id);
    let selection: string[];
    if (mode === 'all') {
      selection = ids;
    } else {
      const middle = Math.floor(ids.length / 2);
      selection = ids.filter((_, i) => {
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
    }
    set((state) => {
      const activeCue = state.show.cues.find((cue) => cue.id === state.activeCueId);
      const states: Record<string, FixtureStatePatch> = {};
      for (const id of selection) {
        states[id] = { ...(activeCue?.states[id] ?? {}) };
      }
      return {
        selection,
        modelSelection: null,
        programmer: commonFixtureState(selection, states),
      };
    });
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
      const states: Record<string, FixtureStatePatch> = {};
      for (const id of state.selection) {
        states[id] = { ...(activeCue?.states[id] ?? {}) };
      }
      const programmer = commonFixtureState(state.selection, states);
      return { activeCueId, programmer, fixtureProgrammer: {} };
    }),

  goToCue: (index) =>
    set((state) => {
      const cue = state.show.cues[Math.max(0, Math.min(state.show.cues.length - 1, index))];
      if (!cue) return {};
      const states: Record<string, FixtureStatePatch> = {};
      for (const id of state.selection) {
        states[id] = { ...(cue.states[id] ?? {}) };
      }
      return {
        activeCueId: cue.id,
        programmer: commonFixtureState(state.selection, states),
        fixtureProgrammer: {},
      };
    }),

  nextCue: () =>
    set((state) => {
      if (state.show.cues.length === 0) return {};
      const current = state.show.cues.findIndex((cue) => cue.id === state.activeCueId);
      const nextIndex = current < 0 ? 0 : Math.min(state.show.cues.length - 1, current + 1);
      const cue = state.show.cues[nextIndex];
      if (!cue) return {};
      const activeCue = cue;
      const states: Record<string, FixtureStatePatch> = {};
      for (const id of state.selection) {
        states[id] = { ...(activeCue.states[id] ?? {}) };
      }
      return {
        activeCueId: activeCue.id,
        programmer: commonFixtureState(state.selection, states),
        fixtureProgrammer: {},
      };
    }),

  previousCue: () =>
    set((state) => {
      if (state.show.cues.length === 0) return {};
      const current = state.show.cues.findIndex((cue) => cue.id === state.activeCueId);
      const previousIndex = Math.max(0, current < 0 ? 0 : current - 1);
      const cue = state.show.cues[previousIndex];
      if (!cue) return {};
      const states: Record<string, FixtureStatePatch> = {};
      for (const id of state.selection) {
        states[id] = { ...(cue.states[id] ?? {}) };
      }
      return {
        activeCueId: cue.id,
        programmer: commonFixtureState(state.selection, states),
        fixtureProgrammer: {},
      };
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
    set((state) => ({
      ...commitShow(state, {
      ...state.show,
      stage: { ...state.show.stage, trusses: [...state.show.stage.trusses, truss] },
      }),
      trussSelection: truss.id,
      stageRevision: state.stageRevision + 1,
      selection: [],
      modelSelection: null,
      programmer: {},
    })),

  updateTruss: (id, patch) =>
    set((state) => {
      return {
        ...commitShow(state, {
        ...state.show,
        stage: {
          ...state.show.stage,
          trusses: state.show.stage.trusses.map((truss) =>
            truss.id === id ? { ...truss, ...patch } : truss,
          ),
        },
      }),
        stageRevision: state.stageRevision + 1,
      };
    }),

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
      trussSelection: state.trussSelection === id ? null : state.trussSelection,
      stageRevision: state.stageRevision + 1,
    })),

  setScenicSelection: (id) =>
    set((state) => ({
      scenicSelection: id &&
        (state.show.stage.scenicElements ?? []).some((element) => element.id === id)
        ? id
        : null,
      builderPlacement: null,
      trussSelection: null,
      modelSelection: null,
      selection: [],
      programmer: {},
      fixtureProgrammer: {},
    })),

  setBuilderPlacement: (catalogId) =>
    set({ builderPlacement: catalogId, scenicSelection: null, trussSelection: null, modelSelection: null }),

  setBuilderGridSize: (builderGridSize) => set({ builderGridSize }),
  setBuilderActive: (builderActive) =>
    set((state) => ({
      builderActive,
      mode: builderActive ? 'build' : state.mode,
      ...(builderActive
        ? {
            workLightEnabled: true,
            trussSelection: null,
            selection: [],
            modelSelection: null,
          }
        : {
            builderPlacement: null,
          }),
    })),

  addScenicElement: (element) =>
    set((state) => ({
      ...commitShow(state, {
        ...state.show,
        stage: {
          ...state.show.stage,
          scenicElements: [...(state.show.stage.scenicElements ?? []), element],
        },
      }),
      scenicSelection: element.id,
      builderPlacement: null,
      stageRevision: state.stageRevision + 1,
    })),

  updateScenicElement: (id, patch) =>
    set((state) => {
      const elements = (state.show.stage.scenicElements ?? []).map((element) =>
        element.id === id ? { ...element, ...patch } : element,
      );
      const updated = elements.find((element) => element.id === id);
      if (updated?.kind === 'fly_bar' && patch.position) {
        const previous = (state.show.stage.scenicElements ?? []).find((element) => element.id === id);
        if (previous) {
          const updatedPosition = updated.position;
          const previousPosition = previous.position;
          const delta = [
            updatedPosition[0] - previousPosition[0],
            updatedPosition[1] - previousPosition[1],
            updatedPosition[2] - previousPosition[2],
          ] as [number, number, number];
          for (const element of elements) {
            if (element.parentId === id) {
              element.position = [
                element.position[0] + delta[0],
                element.position[1] + delta[1],
                element.position[2] + delta[2],
              ];
            }
          }
        }
      }
      return {
        ...commitShow(state, {
          ...state.show,
          stage: { ...state.show.stage, scenicElements: elements },
        }),
        stageRevision: state.stageRevision + 1,
      };
    }),

  removeScenicElement: (id) =>
    set((state) => ({
      ...commitShow(state, {
        ...state.show,
        stage: {
          ...state.show.stage,
          scenicElements: (state.show.stage.scenicElements ?? []).filter((element) => element.id !== id),
        },
      }),
      scenicSelection: state.scenicSelection === id ? null : state.scenicSelection,
      stageRevision: state.stageRevision + 1,
    })),

  duplicateScenicElement: (id) =>
    set((state) => {
      const source = (state.show.stage.scenicElements ?? []).find((element) => element.id === id);
      if (!source) return {};
      const copy: ScenicElement = {
        ...source,
        id: `scenic-${Date.now().toString(36)}`,
        name: `${source.name} copia`,
        position: [source.position[0] + 0.5, source.position[1], source.position[2] + 0.5],
      };
      return {
        ...commitShow(state, {
          ...state.show,
          stage: {
            ...state.show.stage,
            scenicElements: [...(state.show.stage.scenicElements ?? []), copy],
          },
        }),
        scenicSelection: copy.id,
        stageRevision: state.stageRevision + 1,
      };
    }),

  setStagePreset: (preset) =>
    set((state) => {
      const presets = {
        small: { width: 10, depth: 7, height: 6, embouchureHeight: 6 },
        standard: { width: 14, depth: 10, height: 8, embouchureHeight: 8 },
        large: { width: 18, depth: 14, height: 12, embouchureHeight: 12 },
      } as const;
      const dimensions = preset === 'custom'
        ? {
            width: state.show.stage.width,
            depth: state.show.stage.depth,
            height: state.show.stage.height,
            embouchureHeight: state.show.stage.embouchureHeight ?? state.show.stage.height,
          }
        : presets[preset];
      const scenicElements = (state.show.stage.scenicElements ?? []).map((element) => {
        const halfWidth = dimensions.width / 2;
        const halfDepth = dimensions.depth / 2;
        return {
          ...element,
          position: [
            Math.max(-halfWidth, Math.min(halfWidth, element.position[0])) as number,
            element.position[1],
            Math.max(-halfDepth, Math.min(halfDepth, element.position[2])) as number,
          ] as [number, number, number],
        };
      });
      return {
        ...commitShow(state, {
          ...state.show,
          stage: {
            ...state.show.stage,
            ...dimensions,
            preset,
            scenicElements,
          },
        }),
        stageRevision: state.stageRevision + 1,
      };
    }),

  updateStage: (patch) =>
    set((state) => {
      const next = { ...state.show.stage, ...patch, preset: 'custom' as StagePreset };
      const halfWidth = next.width / 2;
      const halfDepth = next.depth / 2;
      const scenicElements = (next.scenicElements ?? []).map((element) => ({
        ...element,
        position: [
          Math.max(-halfWidth, Math.min(halfWidth, element.position[0])) as number,
          element.position[1],
          Math.max(-halfDepth, Math.min(halfDepth, element.position[2])) as number,
        ] as [number, number, number],
      }));
      return {
        ...commitShow(state, {
          ...state.show,
          stage: { ...next, scenicElements },
        }),
        stageRevision: state.stageRevision + 1,
      };
    }),

  addFlyBarScene: (scene) =>
    set((state) => ({
      ...commitShow(state, {
        ...state.show,
        flyBarScenes: [...(state.show.flyBarScenes ?? []), scene],
      }),
    })),

  updateFlyBarScene: (id, patch) =>
    set((state) => ({
      ...commitShow(state, {
        ...state.show,
        flyBarScenes: (state.show.flyBarScenes ?? []).map((scene) =>
          scene.id === id ? { ...scene, ...patch } : scene,
        ),
      }),
    })),

  removeFlyBarScene: (id) =>
    set((state) => ({
      ...commitShow(state, {
        ...state.show,
        flyBarScenes: (state.show.flyBarScenes ?? []).filter((scene) => scene.id !== id),
      }),
    })),

  setMachineryPaused: (machineryPaused) => set({ machineryPaused }),
  setMachineryEmergencyStop: (machineryEmergencyStopped) =>
    set({ machineryEmergencyStopped }),

  addFixture: (entry) =>
    set((state) => ({
      ...commitShow(state, { ...state.show, patch: [...state.show.patch, entry] }),
      selection: [entry.id],
    })),

  addFixtureDefinition: (id, definition) =>
    set((state) => commitShow(state, {
      ...state.show,
      fixtureDefinitions: {
        ...state.show.fixtureDefinitions,
        [id]: definition,
      },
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
      stageRevision: 0,
      selection: [],
      modelSelection: null,
      trussSelection: null,
      scenicSelection: null,
      builderPlacement: null,
      activeCueId: null,
      programmer: {},
      fixtureProgrammer: {},
      workLightEnabled: false,
      machineryPaused: false,
      machineryEmergencyStopped: false,
    });
  },

  resetShow: () =>
    set({
      show: cloneShow(createDefaultShow()),
      history: { past: [], future: [] },
      stageRevision: 0,
      selection: ['fix-01'],
      modelSelection: null,
      trussSelection: null,
      scenicSelection: null,
      builderPlacement: null,
      builderActive: false,
      activeCueId: 'cue-1',
      programmer: {},
      fixtureProgrammer: {},
      cameraPreset: 'foh',
      workLightEnabled: false,
      machineryPaused: false,
      machineryEmergencyStopped: false,
    }),
}));

/** Factoría para añadir un foco desde el modo Construcción. */
export function createPatchEntry(options: {
  definitionId: string;
  trussId: string | null;
  offsetX: number;
  offsetZ?: number;
  mount?: FixtureMount;
  fixtureModeId?: string;
  label?: string;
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
    ...(options.fixtureModeId ? { fixtureModeId: options.fixtureModeId } : {}),
    ...(options.label ? { label: options.label } : {}),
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
