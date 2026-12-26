import { useEffect, useRef } from 'react';
import { useConsoleStore } from '../core/store';
import { LxViewport } from './LxViewport';

interface Viewport3DProps {
  onViewportReady?: (viewport: LxViewport | null) => void;
}

/** Puente entre el estado objetivo (Zustand) y el bucle 3D imperativo. */
export function Viewport3D({ onViewportReady }: Viewport3DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<LxViewport | null>(null);
  const readyCallbackRef = useRef(onViewportReady);
  readyCallbackRef.current = onViewportReady;

  const show = useConsoleStore((s) => s.show);
  const cameraPreset = useConsoleStore((s) => s.cameraPreset);
  const showGrid = useConsoleStore((s) => s.showGrid);
  const showAxes = useConsoleStore((s) => s.showAxes);
  const showSelectionRings = useConsoleStore((s) => s.showSelectionRings);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const state = useConsoleStore.getState();
    const viewport = new LxViewport(container, state.show, {
      showGrid: state.showGrid,
      showAxes: state.showAxes,
      showSelectionRings: state.showSelectionRings,
    });
    viewportRef.current = viewport;
    viewport.onUserCameraMove = () => useConsoleStore.getState().setCameraPreset('free');
    readyCallbackRef.current?.(viewport);
    return () => {
      readyCallbackRef.current?.(null);
      viewport.dispose();
      viewportRef.current = null;
    };
  }, []);

  useEffect(() => {
    viewportRef.current?.syncStage(show, { showGrid, showAxes, showSelectionRings });
  }, [show, showGrid, showAxes, showSelectionRings]);

  useEffect(() => {
    viewportRef.current?.setCameraPreset(cameraPreset, useConsoleStore.getState().show.stage);
  }, [cameraPreset]);

  return <div ref={containerRef} className="absolute inset-0" />;
}
