import { createContext, useContext, useEffect, useRef, type ReactNode } from 'react';
import type { Object3D } from 'three';
import { useConsoleStore, type ConsoleState } from '../core/store';
import { DEFAULT_FIXTURE_STATE, type FixtureState } from '../core/types';
import type { LxViewport } from '../engine3d/LxViewport';
import { ModelManager } from '../engine3d/ModelManager';
import { FixtureManager } from '../fixtures/FixtureManager';
import { CueSequencer } from './sequencer';

export interface ConsoleController {
  goToCue: (index: number) => void;
  nextCue: () => void;
  previousCue: () => void;
  recordCue: (name?: string) => void;
  clear: () => void;
  locate: () => void;
  getSnapshot: () => Record<string, FixtureState>;
  getFixtureRoot: (id: string) => Object3D | null;
  aimFixture: (id: string, target: import('three').Vector3) => { pan: number; tilt: number } | null;
  getModelRoot: (id: string) => Object3D | null;
}

const ControllerContext = createContext<ConsoleController | null>(null);

export function useConsoleController(): ConsoleController {
  const controller = useContext(ControllerContext);
  if (!controller) throw new Error('useConsoleController debe usarse dentro de SequencerBridge');
  return controller;
}

/** Une el reloj del secuenciador, el motor de luminarias y el buffer DMX con la UI. */
export function SequencerBridge({
  viewport,
  children,
}: {
  viewport: LxViewport | null;
  children: ReactNode;
}) {
  const sequencerRef = useRef<CueSequencer | null>(null);
  const managerRef = useRef<FixtureManager | null>(null);
  const modelManagerRef = useRef<ModelManager | null>(null);
  const controllerRef = useRef<ConsoleController | null>(null);

  // El controlador existe desde el primer render: los paneles no dependen de que el viewport monte.
  if (!controllerRef.current) {
    controllerRef.current = {
      goToCue: (index) => {
        useConsoleStore.getState().goToCue(index);
      },
      nextCue: () => {
        useConsoleStore.getState().nextCue();
      },
      previousCue: () => {
        useConsoleStore.getState().previousCue();
      },
      recordCue: (name) => {
        const state = useConsoleStore.getState();
        const snapshot = sequencerRef.current?.getSnapshot() ?? {};
        if (state.activeCueId) {
          state.updateCue(state.activeCueId, { states: snapshot });
        } else {
          const number = state.show.cues.reduce((max, cue) => Math.max(max, cue.number), 0) + 1;
          const cue = {
            id: `cue-${Date.now()}`,
            name: name ?? `Cue ${number}`,
            number,
            fadeTime: 1,
            delay: 0,
            curve: 's-curve' as const,
            states: snapshot,
          };
          state.addCue(cue);
          state.setActiveCue(cue.id);
        }
      },
      clear: () => {
        const state = useConsoleStore.getState();
        state.setActiveCue(null);
        state.clearProgrammer();
      },
      locate: () => {
        const state = useConsoleStore.getState();
        if (state.selection.length === 0) {
          state.setSelection(state.show.patch.map((entry) => entry.id));
        }
        useConsoleStore.getState().setProgrammer({
          dimmer: 1,
          color: '#FFFFFF',
          pan: 0,
          tilt: 30,
          zoom: DEFAULT_FIXTURE_STATE.zoom,
          strobe: 0,
        });
      },
      getSnapshot: () => sequencerRef.current?.getSnapshot() ?? {},
      getFixtureRoot: (id) => managerRef.current?.getFixtureRoot(id) ?? null,
      aimFixture: (id, target) => managerRef.current?.aimFixture(id, target) ?? null,
      getModelRoot: (id) => modelManagerRef.current?.getModelRoot(id) ?? null,
    };
  }

  useEffect(() => {
    if (!viewport) return;
    const manager = new FixtureManager(viewport);
    const modelManager = new ModelManager(viewport.scene);
    const sequencer = new CueSequencer(useConsoleStore.getState().show);
    managerRef.current = manager;
    modelManagerRef.current = modelManager;
    sequencerRef.current = sequencer;

    const syncFromStore = (state: ConsoleState) => {
      sequencer.sync(
        state.show,
        state.selection,
        state.programmer,
        state.activeCueId,
        state.fixtureProgrammer,
      );
      viewport.setWorkLightEnabled(state.workLightEnabled);
      manager.setWorkLightMode(state.workLightEnabled);
      const activeCue = state.activeCueId
        ? state.show.cues.find((cue) => cue.id === state.activeCueId)
        : undefined;
      const machineryScene = activeCue?.flyBarSceneId
        ? (state.show.flyBarScenes ?? []).find((scene) => scene.id === activeCue.flyBarSceneId) ?? null
        : null;
      const shouldRunMachinery = activeCue?.machineryTrigger !== 'confirm';
      viewport.setMachineryScene(
        shouldRunMachinery ? machineryScene : null,
        state.machineryPaused,
        state.machineryEmergencyStopped,
      );
      manager.sync(state.show, state.selection, state.showSelectionRings);
      modelManager.sync(state.show.models ?? [], state.modelSelection, state.showSelectionRings);
    };
    syncFromStore(useConsoleStore.getState());
    const unsubscribe = useConsoleStore.subscribe(syncFromStore);

    const removeFrame = viewport.addFrameCallback((deltaTime, elapsedTime) => {
      const states = sequencer.tick(deltaTime, elapsedTime);
      const { selection, showSelectionRings } = useConsoleStore.getState();
      manager.setTargets(states, selection, showSelectionRings);
    });

    return () => {
      unsubscribe();
      removeFrame();
      manager.dispose();
      modelManager.dispose();
      managerRef.current = null;
      modelManagerRef.current = null;
      sequencerRef.current = null;
    };
  }, [viewport]);

  return (
    <ControllerContext.Provider value={controllerRef.current}>
      {children}
    </ControllerContext.Provider>
  );
}
