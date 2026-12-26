import { useConsoleStore } from '../../core/store';
import { useConsoleController } from '../../sequencer/SequencerBridge';
import { ColorPicker } from '../components/ColorPicker';
import { Encoder } from '../components/Encoder';
import { Fader } from '../components/Fader';

export function ProgrammerPanel() {
  const programmer = useConsoleStore((s) => s.programmer);
  const selection = useConsoleStore((s) => s.selection);
  const setProgrammer = useConsoleStore((s) => s.setProgrammer);
  const controller = useConsoleController();

  return (
    <div className="flex h-full flex-col gap-3 overflow-y-auto p-3 text-xs">
      <div className="flex items-center justify-between">
        <h2 className="text-[10px] font-semibold uppercase tracking-[0.18em] text-sky-400">
          Programmer
        </h2>
        <span className="font-mono text-[10px] text-slate-500">{selection.length} sel.</span>
      </div>

      <div className="flex justify-around rounded border border-slate-800 bg-[#14171D] py-2">
        <Encoder label="Pan" value={programmer.pan ?? 0} min={-270} max={270} step={1} unit="°" onChange={(pan) => setProgrammer({ pan })} />
        <Encoder label="Tilt" value={programmer.tilt ?? 0} min={-135} max={135} step={1} unit="°" onChange={(tilt) => setProgrammer({ tilt })} />
        <Encoder label="Zoom" value={programmer.zoom ?? 12} min={2} max={60} step={1} unit="°" onChange={(zoom) => setProgrammer({ zoom })} />
      </div>

      <div className="flex items-start justify-around rounded border border-slate-800 bg-[#14171D] py-2">
        <Fader label="Dimmer" value={programmer.dimmer ?? 0} accent="#38bdf8" format={(v) => `${Math.round(v * 100)}%`} onChange={(dimmer) => setProgrammer({ dimmer })} />
        <Fader label="Strobe" value={programmer.strobe ?? 0} min={0} max={20} step={0.5} accent="#f59e0b" format={(v) => `${v.toFixed(1)}Hz`} onChange={(strobe) => setProgrammer({ strobe })} />
      </div>

      <div className="rounded border border-slate-800 bg-[#14171D] p-2.5">
        <ColorPicker
          value={programmer.color ?? '#FFFFFF'}
          onChange={(color) => setProgrammer({ color })}
        />
      </div>

      <div className="grid grid-cols-2 gap-2">
        <button
          onClick={() => controller.locate()}
          className="rounded bg-amber-500/20 py-2 text-[11px] font-semibold uppercase tracking-wider text-amber-300 ring-1 ring-amber-500/40 hover:bg-amber-500/30"
        >
          Locate <span className="ml-1 opacity-60">L</span>
        </button>
        <button
          onClick={() => controller.clear()}
          className="rounded bg-rose-500/15 py-2 text-[11px] font-semibold uppercase tracking-wider text-rose-300 ring-1 ring-rose-500/40 hover:bg-rose-500/25"
        >
          Clear <span className="ml-1 opacity-60">C</span>
        </button>
      </div>
      <p className="text-[10px] leading-relaxed text-slate-500">
        Los atributos del programador se aplican solo a la selección y se superponen al cue activo.
      </p>
    </div>
  );
}
