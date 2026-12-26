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
  const show = useConsoleStore((s) => s.show);
  const selectedEntry = selection.length === 1
    ? show.patch.find((entry) => entry.id === selection[0])
    : undefined;
  const selectedDefinition = selectedEntry
    ? show.fixtureDefinitions[selectedEntry.definitionId]
    : undefined;

  return (
    <div className="flex h-full flex-col gap-3 overflow-y-auto p-3 text-xs">
      <div className="flex items-center justify-between">
        <h2 className="text-[10px] font-semibold uppercase tracking-[0.18em] text-sky-400">
          Programmer
        </h2>
        <span className="font-mono text-[10px] text-slate-500">{selection.length} sel.</span>
      </div>

      {selectedDefinition && (
        <>
          {(selectedDefinition.panRange > 0 || selectedDefinition.tiltRange > 0 || selectedDefinition.hasZoom) && (
            <div className="flex justify-around rounded border border-slate-800 bg-[#14171D] py-2">
              {selectedDefinition.panRange > 0 && (
                <Encoder
                  label="Pan"
                  value={programmer.pan ?? 0}
                  min={-selectedDefinition.panRange / 2}
                  max={selectedDefinition.panRange / 2}
                  step={1}
                  unit="°"
                  onChange={(pan) => setProgrammer({ pan })}
                />
              )}
              {selectedDefinition.tiltRange > 0 && (
                <Encoder
                  label="Tilt"
                  value={programmer.tilt ?? 0}
                  min={-selectedDefinition.tiltRange / 2}
                  max={selectedDefinition.tiltRange / 2}
                  step={1}
                  unit="°"
                  onChange={(tilt) => setProgrammer({ tilt })}
                />
              )}
              {selectedDefinition.hasZoom && (
                <Encoder
                  label="Zoom"
                  value={programmer.zoom ?? 12}
                  min={2}
                  max={60}
                  step={1}
                  unit="°"
                  onChange={(zoom) => setProgrammer({ zoom })}
                />
              )}
            </div>
          )}

          {(selectedDefinition.hasDimmer || selectedDefinition.hasStrobe) && (
            <div className="flex items-start justify-around rounded border border-slate-800 bg-[#14171D] py-2">
              {selectedDefinition.hasDimmer && (
                <Fader label="Dimmer" value={programmer.dimmer ?? 0} accent="#38bdf8" format={(v) => `${Math.round(v * 100)}%`} editScale={100} editUnit="%" editDecimals={0} onChange={(dimmer) => setProgrammer({ dimmer })} />
              )}
              {selectedDefinition.hasStrobe && (
                <Fader label="Strobe" value={programmer.strobe ?? 0} min={0} max={20} step={0.5} accent="#f59e0b" format={(v) => `${v.toFixed(1)}Hz`} editUnit="Hz" editDecimals={1} onChange={(strobe) => setProgrammer({ strobe })} />
              )}
            </div>
          )}

          {selectedDefinition.hasColorWheel && (
            <div className="rounded border border-slate-800 bg-[#14171D] p-2.5">
              <ColorPicker
                value={programmer.color ?? '#FFFFFF'}
                onChange={(color) => setProgrammer({ color })}
              />
            </div>
          )}

          {(selectedDefinition.hasGobo || selectedDefinition.hasGoboRotation || selectedDefinition.hasPrism || selectedDefinition.hasFrost || selectedDefinition.hasFocus || selectedDefinition.hasIris || selectedDefinition.hasShutter) && (
            <div className="grid grid-cols-2 gap-2 rounded border border-slate-800 bg-[#14171D] p-2">
              {selectedDefinition.hasGobo && (
                <label className="text-[10px] text-slate-400">Gobo
                  <input type="number" min={0} max={20} value={programmer.gobo ?? 0} onChange={(event) => setProgrammer({ gobo: Number(event.target.value) })} className="mt-1 w-full rounded border border-slate-700 bg-[#0B0D10] px-2 py-1 font-mono text-xs text-slate-200" />
                </label>
              )}
              {selectedDefinition.hasGoboRotation && (
                <label className="text-[10px] text-slate-400">Rotación gobo
                  <input type="number" value={programmer.goboRotation ?? 0} onChange={(event) => setProgrammer({ goboRotation: Number(event.target.value) })} className="mt-1 w-full rounded border border-slate-700 bg-[#0B0D10] px-2 py-1 font-mono text-xs text-slate-200" />
                </label>
              )}
              {selectedDefinition.hasPrism && (
                <label className="text-[10px] text-slate-400">Prisma
                  <input type="number" min={0} max={10} value={programmer.prism ?? 0} onChange={(event) => setProgrammer({ prism: Number(event.target.value) })} className="mt-1 w-full rounded border border-slate-700 bg-[#0B0D10] px-2 py-1 font-mono text-xs text-slate-200" />
                </label>
              )}
              {selectedDefinition.hasFrost && (
                <label className="text-[10px] text-slate-400">Frost
                  <input type="range" min={0} max={1} step={0.01} value={programmer.frost ?? 0} onChange={(event) => setProgrammer({ frost: Number(event.target.value) })} className="mt-2 w-full accent-sky-400" />
                </label>
              )}
              {selectedDefinition.hasFocus && (
                <label className="text-[10px] text-slate-400">Focus
                  <input type="range" min={0} max={1} step={0.01} value={programmer.focus ?? 1} onChange={(event) => setProgrammer({ focus: Number(event.target.value) })} className="mt-2 w-full accent-sky-400" />
                </label>
              )}
              {selectedDefinition.hasIris && (
                <label className="text-[10px] text-slate-400">Iris
                  <input type="range" min={0} max={1} step={0.01} value={programmer.iris ?? 1} onChange={(event) => setProgrammer({ iris: Number(event.target.value) })} className="mt-2 w-full accent-sky-400" />
                </label>
              )}
              {selectedDefinition.hasShutter && (
                <label className="text-[10px] text-slate-400">Shutter
                  <input type="range" min={0} max={1} step={0.01} value={programmer.shutter ?? 1} onChange={(event) => setProgrammer({ shutter: Number(event.target.value) })} className="mt-2 w-full accent-sky-400" />
                </label>
              )}
            </div>
          )}
        </>
      )}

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
