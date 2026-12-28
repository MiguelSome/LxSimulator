import { useEffect } from 'react';
import { useConsoleStore } from '../core/store';
import type { CameraPreset } from '../core/types';
import { useConsoleController } from '../sequencer/SequencerBridge';

const PRESETS: CameraPreset[] = ['foh', 'top', 'side', 'stage'];

export function useKeyboardShortcuts(onExport: () => void): void {
  const controller = useConsoleController();

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'SELECT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }

      const state = useConsoleStore.getState();
      const mod = event.metaKey || event.ctrlKey;

      if (mod && event.key.toLowerCase() === 'z') {
        event.preventDefault();
        if (event.shiftKey) state.redo();
        else state.undo();
        return;
      }
      if (mod && event.key.toLowerCase() === 's') {
        event.preventDefault();
        onExport();
        return;
      }
      if (mod) return;

      switch (event.key.toLowerCase()) {
        case 'b':
          state.setBuilderActive(!state.builderActive);
          break;
        case 'w':
          state.setWorkLightEnabled(!state.workLightEnabled);
          break;
        case ' ':
        case 'g':
          event.preventDefault();
          controller.nextCue();
          break;
        case 'l':
          controller.locate();
          break;
        case 'c':
          controller.clear();
          break;
        case 'r':
          controller.recordCue();
          break;
        case 'b':
          state.setMode(state.mode === 'build' ? 'show' : 'build');
          break;
        case '1':
        case '2':
        case '3':
        case '4':
          state.setCameraPreset(PRESETS[Number(event.key) - 1]!);
          break;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [controller, onExport]);
}
