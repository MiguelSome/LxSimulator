import { useEffect } from 'react';
import { resolveFixtureState } from '../core/serialization';
import { useConsoleStore, type ConsoleState } from '../core/store';
import type { FixtureState } from '../core/types';
import type { LxViewport } from '../engine3d/LxViewport';
import { FixtureManager } from './FixtureManager';

/** Conecta el estado objetivo (Zustand) con el motor de luminarias sin suscripciones a 60 FPS. */
export function FixtureBridge({ viewport }: { viewport: LxViewport | null }) {
  useEffect(() => {
    if (!viewport) return;
    const manager = new FixtureManager(viewport);

    const sync = (state: ConsoleState) => {
      const cue = state.activeCueId
        ? state.show.cues.find((item) => item.id === state.activeCueId)
        : undefined;
      const selected = new Set(state.selection);
      const targets: Record<string, FixtureState> = {};
      for (const entry of state.show.patch) {
        const base = resolveFixtureState(cue?.states[entry.id] ?? {});
        targets[entry.id] = selected.has(entry.id) ? { ...base, ...state.programmer } : base;
      }
      manager.sync(state.show, state.selection, targets, state.showSelectionRings);
    };

    sync(useConsoleStore.getState());
    const unsubscribe = useConsoleStore.subscribe(sync);
    return () => {
      unsubscribe();
      manager.dispose();
    };
  }, [viewport]);

  return null;
}
