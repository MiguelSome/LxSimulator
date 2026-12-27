import { useCallback, useEffect, useRef, useState } from 'react';
import { Vector3 } from 'three';
import { serializeShowFile } from '../core/serialization';
import { useConsoleStore } from '../core/store';
import type { CameraPreset } from '../core/types';
import { Viewport3D } from '../engine3d/Viewport3D';
import { worldToPatchOffsets } from '../engine3d/coordinates';
import type { LxViewport } from '../engine3d/LxViewport';
import { SequencerBridge, useConsoleController } from '../sequencer/SequencerBridge';
import { BuildPanel } from './panels/BuildPanel';
import { CueList } from './panels/CueList';
import { ProgrammerPanel } from './panels/ProgrammerPanel';
import { ShowPanel } from './panels/ShowPanel';
import { useKeyboardShortcuts } from './useKeyboardShortcuts';
import { BuildDock } from '../builder/BuildDock';
import { BuilderGizmos } from '../builder/BuilderGizmos';
import { createScenicElement, SCENIC_CATALOG } from '../builder/catalog';
import { resolvePlacement } from '../builder/snapEngine';
import type { ScenicElement } from '../core/types';

const CAMERA_BUTTONS: Array<{ preset: CameraPreset; key: string; label: string }> = [
  { preset: 'foh', key: '1', label: 'FOH' },
  { preset: 'top', key: '2', label: 'Planta' },
  { preset: 'side', key: '3', label: 'Lateral' },
  { preset: 'stage', key: '4', label: 'Escenario' },
];

function ConsoleContent({ onViewportReady }: { onViewportReady: (viewport: LxViewport | null) => void }) {
  const [leftOpen, setLeftOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [builderGhost, setBuilderGhost] = useState<ScenicElement | null>(null);
  const [builderGhostValid, setBuilderGhostValid] = useState(true);
  const [builderGhostPosition, setBuilderGhostPosition] = useState<[number, number, number] | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const mode = useConsoleStore((s) => s.mode);
  const setMode = useConsoleStore((s) => s.setMode);
  const show = useConsoleStore((s) => s.show);
  const history = useConsoleStore((s) => s.history);
  const undo = useConsoleStore((s) => s.undo);
  const redo = useConsoleStore((s) => s.redo);
  const loadShow = useConsoleStore((s) => s.loadShow);
  const resetShow = useConsoleStore((s) => s.resetShow);
  const cameraPreset = useConsoleStore((s) => s.cameraPreset);
  const setCameraPreset = useConsoleStore((s) => s.setCameraPreset);
  const showGrid = useConsoleStore((s) => s.showGrid);
  const showAxes = useConsoleStore((s) => s.showAxes);
  const showSelectionRings = useConsoleStore((s) => s.showSelectionRings);
  const toggleViewportOption = useConsoleStore((s) => s.toggleViewportOption);
  const workLightEnabled = useConsoleStore((s) => s.workLightEnabled);
  const setWorkLightEnabled = useConsoleStore((s) => s.setWorkLightEnabled);
  const activeCueId = useConsoleStore((s) => s.activeCueId);
  const selection = useConsoleStore((s) => s.selection);
  const scenicSelection = useConsoleStore((s) => s.scenicSelection);
  const builderPlacement = useConsoleStore((s) => s.builderPlacement);
  const builderGridSize = useConsoleStore((s) => s.builderGridSize);
  const setBuilderPlacement = useConsoleStore((s) => s.setBuilderPlacement);
  const setBuilderGridSize = useConsoleStore((s) => s.setBuilderGridSize);
  const removeScenicElement = useConsoleStore((s) => s.removeScenicElement);
  const duplicateScenicElement = useConsoleStore((s) => s.duplicateScenicElement);
  const modelSelection = useConsoleStore((s) => s.modelSelection);
  const controller = useConsoleController();

  useEffect(() => {
    setLeftOpen(mode === 'build');
  }, [mode]);

  const exportShow = useCallback(() => {
    const blob = new Blob([serializeShowFile(useConsoleStore.getState().show)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'lx-simulator-show.json';
    link.click();
    URL.revokeObjectURL(url);
  }, []);

  useKeyboardShortcuts(exportShow);

  const selectedId = mode === 'build' && selection.length === 1 ? selection[0] : undefined;
  const gizmoTarget = mode === 'build'
    ? (modelSelection ? controller.getModelRoot(modelSelection) : selectedId ? controller.getFixtureRoot(selectedId) : null)
    : null;
  const onGizmoMove = useCallback((position: Vector3) => {
    const state = useConsoleStore.getState();
    if (state.modelSelection) {
      const model = state.show.models?.find((item) => item.id === state.modelSelection);
      if (!model) return;
      const halfWidth = state.show.stage.width / 2;
      const halfDepth = state.show.stage.depth / 2;
      state.updateModel(model.id, {
        position: [
          Math.max(-halfWidth, Math.min(halfWidth, position.x)),
          0,
          Math.max(-halfDepth, Math.min(halfDepth, position.z)),
        ],
      });
      return;
    }
    const id = state.selection[0];
    const entry = state.show.patch.find((item) => item.id === id);
    if (!entry) return;
    const offsets = worldToPatchOffsets(position, entry, state.show.stage.trusses);
    state.updatePatchEntry(entry.id, offsets);
  }, []);

  const onModelPick = useCallback((id: string | null) => {
    if (useConsoleStore.getState().mode !== 'build') return;
    if (id) useConsoleStore.getState().setModelSelection(id);
  }, []);

  const onFixturePick = useCallback((id: string, additive: boolean) => {
    const state = useConsoleStore.getState();
    if (additive) {
      state.setSelection(
        state.selection.includes(id)
          ? state.selection.filter((fixtureId) => fixtureId !== id)
          : [...state.selection, id],
      );
    } else {
      state.setSelection([id]);
    }
  }, []);

  const onTrussPick = useCallback((id: string) => {
    useConsoleStore.getState().setTrussSelection(id);
  }, []);

  const onAimTarget = useCallback((position: Vector3) => {
    const state = useConsoleStore.getState();
    if (state.selection.length === 0) return;
    const target = new Vector3(
      Math.max(-state.show.stage.width / 2, Math.min(state.show.stage.width / 2, position.x)),
      0,
      Math.max(-state.show.stage.depth / 2, Math.min(state.show.stage.depth / 2, position.z)),
    );
    for (const id of state.selection) {
      const aim = controller.aimFixture(id, target);
      if (aim) state.setFixtureProgrammer(id, aim);
    }
  }, [controller]);

  const onBuilderFloorMove = useCallback((position: Vector3) => {
    const state = useConsoleStore.getState();
    const catalogItem = SCENIC_CATALOG.find((item) => item.id === state.builderPlacement);
    if (!catalogItem) return;
    const occupied = (state.show.stage.scenicElements ?? []).map((element) => ({
      x: element.position[0],
      z: element.position[2],
      width: element.width,
      depth: element.depth,
      rotationY: element.rotationY,
    }));
    const resolved = resolvePlacement(
      position.x,
      position.z,
      {
        x: position.x,
        z: position.z,
        width: catalogItem.width,
        depth: catalogItem.depth,
        rotationY: 0,
      },
      state.builderGridSize,
      state.show.stage.width,
      state.show.stage.depth,
      occupied,
    );
    const element = createScenicElement(catalogItem, [resolved.x, 0, resolved.z]);
    setBuilderGhost(element);
    setBuilderGhostValid(resolved.valid);
    setBuilderGhostPosition([resolved.x, 0, resolved.z]);
  }, []);

  const onBuilderPlace = useCallback((position: Vector3) => {
    const state = useConsoleStore.getState();
    const catalogItem = SCENIC_CATALOG.find((item) => item.id === state.builderPlacement);
    if (!catalogItem) return;
    const occupied = (state.show.stage.scenicElements ?? []).map((element) => ({
      x: element.position[0],
      z: element.position[2],
      width: element.width,
      depth: element.depth,
      rotationY: element.rotationY,
    }));
    const resolved = resolvePlacement(
      position.x,
      position.z,
      {
        x: position.x,
        z: position.z,
        width: catalogItem.width,
        depth: catalogItem.depth,
        rotationY: 0,
      },
      state.builderGridSize,
      state.show.stage.width,
      state.show.stage.depth,
      occupied,
    );
    if (!resolved.valid) return;
    state.addScenicElement(createScenicElement(catalogItem, [resolved.x, 0, resolved.z]));
  }, []);

  const onScenicPick = useCallback((id: string) => {
    useConsoleStore.getState().setScenicSelection(id);
  }, []);

  const onScenicMove = useCallback((id: string, position: Vector3) => {
    const state = useConsoleStore.getState();
    const element = (state.show.stage.scenicElements ?? []).find((item) => item.id === id);
    if (!element) return;
    const occupied = (state.show.stage.scenicElements ?? [])
      .filter((item) => item.id !== id)
      .map((item) => ({
        x: item.position[0],
        z: item.position[2],
        width: item.width,
        depth: item.depth,
        rotationY: item.rotationY,
      }));
    const resolved = resolvePlacement(
      position.x,
      position.z,
      { x: position.x, z: position.z, width: element.width, depth: element.depth, rotationY: element.rotationY },
      state.builderGridSize,
      state.show.stage.width,
      state.show.stage.depth,
      occupied,
    );
    if (!resolved.valid) return;
    state.updateScenicElement(id, { position: [resolved.x, element.position[1], resolved.z] });
  }, []);

  const onScenicRotate = useCallback((degrees: number) => {
    const state = useConsoleStore.getState();
    if (!state.scenicSelection) return;
    const element = (state.show.stage.scenicElements ?? []).find((item) => item.id === state.scenicSelection);
    if (!element) return;
    const rotationY = ((element.rotationY + degrees) % 360 + 360) % 360;
    state.updateScenicElement(element.id, { rotationY });
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'SELECT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) return;
      const state = useConsoleStore.getState();
      if (event.key.toLowerCase() === 'r') {
        event.preventDefault();
        onScenicRotate(45);
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'd') {
        event.preventDefault();
        if (state.scenicSelection) state.duplicateScenicElement(state.scenicSelection);
      }
      if (event.key === 'Delete' || event.key === 'Backspace') {
        event.preventDefault();
        if (state.scenicSelection) state.removeScenicElement(state.scenicSelection);
      }
      if (event.key === 'Escape') {
        state.setBuilderPlacement(null);
        setBuilderGhost(null);
        setBuilderGhostPosition(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onScenicRotate]);

  useEffect(() => {
    if (!builderPlacement) {
      setBuilderGhost(null);
      setBuilderGhostPosition(null);
    }
  }, [builderPlacement]);

  const activeCue = show.cues.find((cue) => cue.id === activeCueId);

  return (
    <div className="flex h-full w-full flex-col overflow-hidden bg-[#0B0D10] text-slate-200">
      <header className="flex h-11 shrink-0 items-center gap-2 border-b border-slate-800 bg-[#14171D] px-3">
        <div className="mr-2 text-xs font-bold tracking-[0.22em] text-sky-400">LX SIMULATOR</div>

        <div className="flex rounded border border-slate-700 bg-[#0B0D10] p-0.5">
          {(['build', 'show'] as const).map((item) => (
            <button
              key={item}
              onClick={() => setMode(item)}
              className={`rounded px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider transition ${
                mode === item ? 'bg-sky-500/20 text-sky-300' : 'text-slate-500 hover:text-slate-300'
              }`}
            >
              {item === 'build' ? 'Construcción' : 'Show'}
            </button>
          ))}
          <span className="self-center px-1 font-mono text-[9px] text-slate-600">B</span>
        </div>

        <div className="h-5 w-px bg-slate-800" />

        <button onClick={() => undo()} disabled={history.past.length === 0} className="rounded px-2 py-1 text-xs text-slate-400 hover:bg-slate-800 disabled:opacity-30" title="Undo (Ctrl+Z)">↶</button>
        <button onClick={() => redo()} disabled={history.future.length === 0} className="rounded px-2 py-1 text-xs text-slate-400 hover:bg-slate-800 disabled:opacity-30" title="Redo (Ctrl+Shift+Z)">↷</button>

        <div className="h-5 w-px bg-slate-800" />

        <button onClick={exportShow} className="rounded border border-slate-700 px-2 py-1 text-[10px] uppercase tracking-wider text-slate-300 hover:border-sky-500/60">Guardar JSON</button>
        <button onClick={() => fileInputRef.current?.click()} className="rounded border border-slate-700 px-2 py-1 text-[10px] uppercase tracking-wider text-slate-300 hover:border-sky-500/60">Cargar JSON</button>
        <button onClick={() => { resetShow(); setError(null); }} className="rounded border border-slate-700 px-2 py-1 text-[10px] uppercase tracking-wider text-slate-500 hover:text-slate-200">Reset</button>
        <button
          onClick={() => setWorkLightEnabled(!workLightEnabled)}
          className={`rounded border px-2 py-1 text-[10px] uppercase tracking-wider transition ${
            workLightEnabled
              ? 'border-amber-400/60 bg-amber-400/15 text-amber-200'
              : 'border-slate-700 text-slate-400 hover:border-slate-500 hover:text-slate-200'
          }`}
          title="Luz de Trabajo (W)"
        >
          Luz de Trabajo <span className="ml-1 font-mono opacity-60">W</span>
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            try {
              loadShow(await file.text());
              setError(null);
            } catch (err) {
              setError(err instanceof Error ? err.message : 'Error al cargar el archivo');
            }
            e.target.value = '';
          }}
        />

        <div className="ml-auto flex items-center gap-1">
          {CAMERA_BUTTONS.map((item) => (
            <button
              key={item.preset}
              onClick={() => setCameraPreset(item.preset)}
              className={`rounded px-2 py-1 text-[10px] transition ${
                cameraPreset === item.preset
                  ? 'bg-sky-500/20 text-sky-300 ring-1 ring-sky-500/40'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
              }`}
            >
              <span className="mr-1 font-mono opacity-60">{item.key}</span>{item.label}
            </button>
          ))}
          <div className="mx-1 h-5 w-px bg-slate-800" />
          {([
            ['showGrid', 'Rejilla', showGrid],
            ['showAxes', 'Ejes', showAxes],
            ['showSelectionRings', 'Aros', showSelectionRings],
          ] as const).map(([option, label, enabled]) => (
            <button
              key={option}
              onClick={() => toggleViewportOption(option)}
              className={`rounded px-2 py-1 text-[10px] transition ${
                enabled
                  ? 'bg-slate-700/60 text-slate-100'
                  : 'text-slate-500 hover:text-slate-300'
              }`}
            >
              {label}
            </button>
          ))}
          <div className="mx-1 h-5 w-px bg-slate-800" />
          <button onClick={() => setLeftOpen((v) => !v)} className={`rounded px-2 py-1 text-[10px] ${leftOpen ? 'text-sky-300' : 'text-slate-500'} hover:bg-slate-800`} title="Panel izquierdo">◧</button>
          <button onClick={() => setRightOpen((v) => !v)} className={`rounded px-2 py-1 text-[10px] ${rightOpen ? 'text-sky-300' : 'text-slate-500'} hover:bg-slate-800`} title="Panel derecho">◨</button>
        </div>
      </header>

      {error && (
        <div className="flex shrink-0 items-center justify-between border-b border-rose-800/50 bg-rose-500/10 px-3 py-1 text-[11px] text-rose-300">
          <span>{error}</span>
          <button onClick={() => setError(null)}>✕</button>
        </div>
      )}

      <div className="relative min-h-0 flex-1">
        <Viewport3D
          onViewportReady={onViewportReady}
          gizmoTarget={gizmoTarget}
          onGizmoMove={onGizmoMove}
          onModelPick={onModelPick}
          onFixturePick={onFixturePick}
          onTrussPick={onTrussPick}
          onAimTarget={onAimTarget}
          builderPlacementActive={mode === 'build' && Boolean(builderPlacement)}
          builderGhost={builderGhost}
          builderGhostValid={builderGhostValid}
          onBuilderFloorMove={onBuilderFloorMove}
          onBuilderPlace={onBuilderPlace}
          onScenicPick={onScenicPick}
          onScenicMove={onScenicMove}
        />

        {leftOpen && (
          <aside className="absolute bottom-0 left-0 top-0 z-10 w-64 border-r border-slate-800 bg-[#14171D]/95 backdrop-blur">
            {mode === 'build' ? <BuildPanel /> : <ShowPanel />}
          </aside>
        )}
        {rightOpen && (
          <aside className="absolute bottom-0 right-0 top-0 z-10 w-60 border-l border-slate-800 bg-[#14171D]/95 backdrop-blur">
            <ProgrammerPanel />
          </aside>
        )}

        {mode === 'build' && (
          <div className="pointer-events-none absolute bottom-2 left-[264px] right-[248px] z-20 h-24 rounded-xl border border-slate-700 bg-[#14171D]/95 shadow-2xl backdrop-blur">
            <BuildDock
              placement={builderPlacement}
              gridSize={builderGridSize}
              onPlacement={setBuilderPlacement}
              onGridSize={setBuilderGridSize}
              onDuplicate={() => {
                if (scenicSelection) duplicateScenicElement(scenicSelection);
              }}
              onDelete={() => {
                if (scenicSelection) removeScenicElement(scenicSelection);
              }}
              onRotate={onScenicRotate}
            />
          </div>
        )}

        {mode === 'build' && (
          <BuilderGizmos
            ghost={builderGhost}
            valid={builderGhostValid}
            position={builderGhostPosition}
            width={builderGhost?.width}
            height={builderGhost?.height}
            depth={builderGhost?.depth}
          />
        )}

        <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded border border-slate-800 bg-[#0B0D10]/80 px-3 py-1 font-mono text-[10px] text-slate-400 backdrop-blur">
          Cue activo: <span className="text-amber-300">{activeCue ? `${activeCue.number} · ${activeCue.name}` : '—'}</span>
          <span className="mx-2 text-slate-700">|</span>
          {show.patch.length} focos · {show.stage.trusses.length} trusses · {(show.models ?? []).length} intérpretes
          <span className="mx-2 text-slate-700">|</span>
          G/espacio Go · L Locate · C Clear · R Record · 1-4 Vistas
        </div>
      </div>

      <footer className="h-14 shrink-0">
        <CueList />
      </footer>
    </div>
  );
}

export function ConsoleUI() {
  const [viewport, setViewport] = useState<LxViewport | null>(null);
  return (
    <SequencerBridge viewport={viewport}>
      <ConsoleContent onViewportReady={setViewport} />
    </SequencerBridge>
  );
}
