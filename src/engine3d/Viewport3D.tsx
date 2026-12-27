import { useEffect, useRef } from 'react';
import type { Object3D, Vector3 } from 'three';
import type { ScenicElement } from '../core/types';
import { useConsoleStore } from '../core/store';
import { LxViewport } from './LxViewport';

interface Viewport3DProps {
  onViewportReady?: (viewport: LxViewport | null) => void;
  gizmoTarget?: Object3D | null;
  onGizmoMove?: (position: Vector3) => void;
  onModelPick?: (id: string | null) => void;
  onFixturePick?: (id: string, additive: boolean) => void;
  onTrussPick?: (id: string) => void;
  onAimTarget?: (position: Vector3) => void;
  builderPlacementActive?: boolean;
  builderGhost?: ScenicElement | null;
  builderGhostValid?: boolean;
  onBuilderFloorMove?: (position: Vector3) => void;
  onBuilderPlace?: (position: Vector3) => void;
  onScenicPick?: (id: string) => void;
  onScenicMove?: (id: string, position: Vector3) => void;
}

/** Puente entre el estado objetivo (Zustand) y el bucle 3D imperativo. */
export function Viewport3D({
  onViewportReady,
  gizmoTarget = null,
  onGizmoMove,
  onModelPick,
  onFixturePick,
  onTrussPick,
  onAimTarget,
  builderPlacementActive = false,
  builderGhost = null,
  builderGhostValid = true,
  onBuilderFloorMove,
  onBuilderPlace,
  onScenicPick,
  onScenicMove,
}: Viewport3DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<LxViewport | null>(null);
  const readyCallbackRef = useRef(onViewportReady);
  readyCallbackRef.current = onViewportReady;

  const show = useConsoleStore((s) => s.show);
  const stageRevision = useConsoleStore((s) => s.stageRevision);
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
  }, [show, stageRevision, showGrid, showAxes, showSelectionRings]);

  useEffect(() => {
    viewportRef.current?.setCameraPreset(cameraPreset, useConsoleStore.getState().show.stage);
  }, [cameraPreset]);

  useEffect(() => {
    viewportRef.current?.setGizmoTarget(gizmoTarget, onGizmoMove);
  }, [gizmoTarget, onGizmoMove]);

  useEffect(() => {
    viewportRef.current?.setModelPickCallback(onModelPick);
  }, [onModelPick]);

  useEffect(() => {
    viewportRef.current?.setFixturePickCallback(onFixturePick);
  }, [onFixturePick]);

  useEffect(() => {
    viewportRef.current?.setTrussPickCallback(onTrussPick);
  }, [onTrussPick]);

  useEffect(() => {
    viewportRef.current?.setAimTargetCallback(onAimTarget);
  }, [onAimTarget]);

  useEffect(() => {
    viewportRef.current?.setBuilderCallbacks(builderPlacementActive, {
      floorMove: onBuilderFloorMove,
      place: onBuilderPlace,
      scenicPick: onScenicPick,
      scenicMove: onScenicMove,
    });
  }, [builderPlacementActive, onBuilderFloorMove, onBuilderPlace, onScenicPick, onScenicMove]);

  useEffect(() => {
    viewportRef.current?.setScenicGhost(builderGhost, builderGhostValid);
  }, [builderGhost, builderGhostValid]);

  return <div ref={containerRef} className="absolute inset-0" />;
}
