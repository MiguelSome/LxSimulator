import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { useConsoleStore } from './core/store';
import type { CameraPreset } from './core/types';
import { Viewport3D } from './engine3d/Viewport3D';
import type { LxViewport } from './engine3d/LxViewport';
import { FixtureBridge } from './fixtures/FixtureBridge';
import './index.css';

const CAMERA_BUTTONS: Array<{ preset: CameraPreset; key: string; label: string }> = [
  { preset: 'foh', key: '1', label: 'FOH' },
  { preset: 'top', key: '2', label: 'Planta' },
  { preset: 'side', key: '3', label: 'Lateral' },
  { preset: 'stage', key: '4', label: 'Escenario' },
];

function PhaseOneShell() {
  const [viewport, setViewport] = useState<LxViewport | null>(null);
  const mode = useConsoleStore((s) => s.mode);
  const cameraPreset = useConsoleStore((s) => s.cameraPreset);
  const setCameraPreset = useConsoleStore((s) => s.setCameraPreset);
  const toggleViewportOption = useConsoleStore((s) => s.toggleViewportOption);
  const showGrid = useConsoleStore((s) => s.showGrid);
  const showAxes = useConsoleStore((s) => s.showAxes);
  const trusses = useConsoleStore((s) => s.show.stage.trusses.length);
  const fixtures = useConsoleStore((s) => s.show.patch.length);

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#0B0D10]">
      <Viewport3D onViewportReady={setViewport} />
      <FixtureBridge viewport={viewport} />

      <header className="pointer-events-none absolute left-4 top-4 flex items-center gap-3">
        <div className="pointer-events-auto rounded border border-slate-800 bg-[#14171D]/90 px-3 py-2 backdrop-blur">
          <div className="text-xs font-semibold tracking-[0.2em] text-sky-400">LX SIMULATOR</div>
          <div className="mt-0.5 text-[11px] text-slate-400">
            Fase 2 · Óptica · {trusses} truss · {fixtures} focos · Modo {mode}
          </div>
        </div>
      </header>

      <div className="absolute bottom-4 left-4 flex gap-1.5 rounded border border-slate-800 bg-[#14171D]/90 p-1.5 backdrop-blur">
        {CAMERA_BUTTONS.map((item) => (
          <button
            key={item.preset}
            onClick={() => setCameraPreset(item.preset)}
            className={`rounded px-2.5 py-1 text-xs transition ${
              cameraPreset === item.preset
                ? 'bg-sky-500/20 text-sky-300 ring-1 ring-sky-500/40'
                : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
            }`}
          >
            <span className="mr-1 font-mono text-[10px] opacity-60">{item.key}</span>
            {item.label}
          </button>
        ))}
        <div className="mx-1 w-px bg-slate-800" />
        <button
          onClick={() => toggleViewportOption('showGrid')}
          className={`rounded px-2.5 py-1 text-xs transition ${
            showGrid ? 'bg-slate-700/60 text-slate-100' : 'text-slate-500 hover:text-slate-300'
          }`}
        >
          Rejilla
        </button>
        <button
          onClick={() => toggleViewportOption('showAxes')}
          className={`rounded px-2.5 py-1 text-xs transition ${
            showAxes ? 'bg-slate-700/60 text-slate-100' : 'text-slate-500 hover:text-slate-300'
          }`}
        >
          Ejes
        </button>
      </div>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <PhaseOneShell />
  </StrictMode>,
);
