import { useState } from 'react';
import { useConsoleStore } from '../../core/store';
import type { FxChannel, FxWaveform } from '../../core/types';

const inputClass = 'w-full rounded border border-slate-700 bg-[#0B0D10] px-2 py-1 font-mono text-xs text-slate-200 outline-none focus:border-sky-500';
const labelClass = 'text-[10px] uppercase tracking-wider text-slate-500';

const WAVEFORMS: FxWaveform[] = ['sine', 'cosine', 'triangle', 'pwm'];
const CHANNELS: FxChannel[] = ['dimmer', 'pan', 'tilt', 'zoom', 'color'];

export function ShowPanel() {
  const patch = useConsoleStore((s) => s.show.patch);
  const fx = useConsoleStore((s) => s.show.fx ?? []);
  const atmosphere = useConsoleStore((s) => s.show.atmosphere);
  const selection = useConsoleStore((s) => s.selection);
  const setSelection = useConsoleStore((s) => s.setSelection);
  const selectByMode = useConsoleStore((s) => s.selectByMode);
  const addFx = useConsoleStore((s) => s.addFx);
  const updateFx = useConsoleStore((s) => s.updateFx);
  const removeFx = useConsoleStore((s) => s.removeFx);
  const setAtmosphere = useConsoleStore((s) => s.setAtmosphere);
  const flyBarScenes = useConsoleStore((s) => s.show.flyBarScenes ?? []);
  const scenicElements = useConsoleStore((s) => s.show.stage.scenicElements ?? []);
  const activeCueId = useConsoleStore((s) => s.activeCueId);
  const cues = useConsoleStore((s) => s.show.cues);
  const updateCue = useConsoleStore((s) => s.updateCue);
  const addFlyBarScene = useConsoleStore((s) => s.addFlyBarScene);
  const updateFlyBarScene = useConsoleStore((s) => s.updateFlyBarScene);
  const removeFlyBarScene = useConsoleStore((s) => s.removeFlyBarScene);
  const machineryPaused = useConsoleStore((s) => s.machineryPaused);
  const machineryEmergencyStopped = useConsoleStore((s) => s.machineryEmergencyStopped);
  const setMachineryPaused = useConsoleStore((s) => s.setMachineryPaused);
  const setMachineryEmergencyStop = useConsoleStore((s) => s.setMachineryEmergencyStop);

  const [waveform, setWaveform] = useState<FxWaveform>('sine');
  const [channel, setChannel] = useState<FxChannel>('pan');
  const [size, setSize] = useState(35);
  const [speed, setSpeed] = useState(0.5);
  const [speedUnit, setSpeedUnit] = useState<'hz' | 'bpm'>('hz');
  const [phase, setPhase] = useState(20);

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto p-3 text-xs">
      <section>
        <h2 className="mb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-sky-400">
          Selección · {selection.length} focos
        </h2>
        <div className="grid grid-cols-4 gap-1">
          {(['odd', 'even', 'wings', 'all'] as const).map((mode) => (
            <button
              key={mode}
              onClick={() => selectByMode(mode)}
              className="rounded border border-slate-700 bg-[#1A1E25] py-1.5 text-[10px] uppercase tracking-wider text-slate-300 hover:border-sky-500/60 hover:text-sky-300"
            >
              {mode}
            </button>
          ))}
        </div>
        <div className="mt-2 grid max-h-28 grid-cols-2 gap-1 overflow-y-auto">
          {patch.map((entry) => {
            const active = selection.includes(entry.id);
            return (
              <label
                key={entry.id}
                className={`flex cursor-pointer items-center gap-1.5 rounded border px-2 py-1.5 font-mono text-[10px] ${
                  active
                    ? 'border-sky-500/40 bg-sky-500/15 text-sky-200'
                    : 'border-slate-800 bg-[#0B0D10] text-slate-400'
                }`}
              >
                <input
                  type="checkbox"
                  checked={active}
                  onChange={() => setSelection(
                    active
                      ? selection.filter((id) => id !== entry.id)
                      : [...selection, entry.id],
                  )}
                  className="accent-sky-400"
                />
                {entry.label ?? entry.id}
              </label>
            );
          })}
        </div>
      </section>

      <section>
        <h2 className="mb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-sky-400">
          FX Engine
        </h2>
        <div className="flex flex-col gap-1.5">
          {fx.map((item) => (
            <div key={item.id} className="rounded border border-slate-800 bg-[#14171D] p-2">
              <div className="mb-1.5 flex items-center justify-between">
                <label className="flex cursor-pointer items-center gap-1.5 font-mono text-[11px] text-slate-200">
                  <input
                    type="checkbox"
                    checked={item.enabled}
                    onChange={(e) => updateFx(item.id, { enabled: e.target.checked })}
                    className="accent-sky-400"
                  />
                  {item.waveform} → {item.channel}
                </label>
                <button onClick={() => removeFx(item.id)} className="text-[10px] text-slate-500 hover:text-rose-300">✕</button>
              </div>
              <div className="grid grid-cols-3 gap-1.5 text-[10px] text-slate-400">
                <label>Size
                  <input type="number" step="1" value={item.size} onChange={(e) => updateFx(item.id, { size: Number(e.target.value) })} className={inputClass} />
                </label>
                <label>Speed ({item.speedUnit})
                  <input type="number" step="0.1" value={item.speed} onChange={(e) => updateFx(item.id, { speed: Number(e.target.value) })} className={inputClass} />
                </label>
                <label>Phase (°)
                  <input type="number" step="5" value={item.phase} onChange={(e) => updateFx(item.id, { phase: Number(e.target.value) })} className={inputClass} />
                </label>
              </div>
            </div>
          ))}
          {fx.length === 0 && <p className="text-[11px] text-slate-500">Sin efectos activos.</p>}
        </div>

        <div className="mt-2 grid grid-cols-2 gap-1.5 rounded border border-slate-800 bg-[#14171D] p-2">
          <label className={labelClass}>Onda
            <select value={waveform} onChange={(e) => setWaveform(e.target.value as FxWaveform)} className={inputClass}>
              {WAVEFORMS.map((w) => <option key={w} value={w}>{w}</option>)}
            </select>
          </label>
          <label className={labelClass}>Canal
            <select value={channel} onChange={(e) => setChannel(e.target.value as FxChannel)} className={inputClass}>
              {CHANNELS.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>
          <label className={labelClass}>Size
            <input type="number" value={size} onChange={(e) => setSize(Number(e.target.value))} className={inputClass} />
          </label>
          <label className={labelClass}>Speed
            <input type="number" step="0.1" value={speed} onChange={(e) => setSpeed(Number(e.target.value))} className={inputClass} />
          </label>
          <label className={labelClass}>Unidad
            <select value={speedUnit} onChange={(e) => setSpeedUnit(e.target.value as 'hz' | 'bpm')} className={inputClass}>
              <option value="hz">Hz</option>
              <option value="bpm">BPM</option>
            </select>
          </label>
          <label className={labelClass}>Phase (°)
            <input type="number" step="5" value={phase} onChange={(e) => setPhase(Number(e.target.value))} className={inputClass} />
          </label>
          <button
            onClick={() => addFx({
              id: `fx-${Date.now().toString(36)}`,
              name: `${waveform} ${channel}`,
              waveform,
              channel,
              size,
              speed,
              speedUnit,
              phase,
              fixtureIds: [],
              enabled: true,
            })}
            className="col-span-2 rounded bg-sky-500/20 py-1.5 text-[11px] font-medium text-sky-300 ring-1 ring-sky-500/40 hover:bg-sky-500/30"
          >
            + Añadir FX a selección
          </button>
        </div>
      </section>

      <section>
        <h2 className="mb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-sky-400">
          Varas · Automatización
        </h2>
        <div className="mb-2 grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => setMachineryPaused(!machineryPaused)}
            className={`rounded border py-1.5 text-[10px] ${
              machineryPaused
                ? 'border-amber-400/50 bg-amber-500/15 text-amber-200'
                : 'border-slate-700 text-slate-400'
            }`}
          >
            {machineryPaused ? 'Reanudar' : 'Pausar'}
          </button>
          <button
            type="button"
            onClick={() => setMachineryEmergencyStop(!machineryEmergencyStopped)}
            className={`rounded border py-1.5 text-[10px] ${
              machineryEmergencyStopped
                ? 'border-rose-400/70 bg-rose-500/20 text-rose-200'
                : 'border-rose-800/60 text-rose-400'
            }`}
          >
            {machineryEmergencyStopped ? 'Rearmar' : 'Emergencia'}
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            const bar = scenicElements.find((element) => element.kind === 'fly_bar');
            const number = flyBarScenes.length + 1;
            addFlyBarScene({
              id: `fly-scene-${Date.now().toString(36)}`,
              name: `Escena vara ${number}`,
              targets: bar
                ? [{
                    barId: bar.id,
                    targetElevation: bar.elevation ?? 6,
                    duration: 3,
                    delay: 0,
                    easing: 's-curve',
                  }]
                : [],
            });
          }}
          className="mb-2 w-full rounded bg-sky-500/20 py-1.5 text-[10px] font-medium text-sky-300 ring-1 ring-sky-500/40"
        >
          + Escena de varas
        </button>

        <div className="flex max-h-32 flex-col gap-1 overflow-y-auto">
          {flyBarScenes.map((scene) => (
            <div key={scene.id} className="rounded border border-slate-800 bg-[#14171D] p-2">
              <div className="flex items-center justify-between">
                <input
                  value={scene.name}
                  onChange={(event) => updateFlyBarScene(scene.id, { name: event.target.value })}
                  className="min-w-0 flex-1 rounded border border-slate-700 bg-[#0B0D10] px-1.5 py-1 font-mono text-[10px] text-slate-200"
                />
                <button
                  type="button"
                  onClick={() => removeFlyBarScene(scene.id)}
                  className="ml-2 text-[10px] text-slate-500 hover:text-rose-300"
                >
                  ✕
                </button>
              </div>
              {scene.targets.map((target, index) => (
                <div key={`${scene.id}-${target.barId}-${index}`} className="mt-1 grid grid-cols-2 gap-1">
                  <label className={labelClass}>Altura
                    <input
                      type="number"
                      min={0}
                      step={0.25}
                      value={target.targetElevation}
                      onChange={(event) => updateFlyBarScene(scene.id, {
                        targets: scene.targets.map((item, targetIndex) =>
                          targetIndex === index
                            ? { ...item, targetElevation: Number(event.target.value) }
                            : item,
                        ),
                      })}
                      className={inputClass}
                    />
                  </label>
                  <label className={labelClass}>Fade (s)
                    <input
                      type="number"
                      min={0}
                      step={0.1}
                      value={target.duration}
                      onChange={(event) => updateFlyBarScene(scene.id, {
                        targets: scene.targets.map((item, targetIndex) =>
                          targetIndex === index
                            ? { ...item, duration: Math.max(0, Number(event.target.value)) }
                            : item,
                        ),
                      })}
                      className={inputClass}
                    />
                  </label>
                </div>
              ))}
            </div>
          ))}
        </div>

        {activeCueId && (
          <div className="mt-2 grid grid-cols-2 gap-1.5">
            <label className={labelClass}>Escena vinculada
              <select
                value={cues.find((cue) => cue.id === activeCueId)?.flyBarSceneId ?? ''}
                onChange={(event) => updateCue(activeCueId, { flyBarSceneId: event.target.value || undefined })}
                className={inputClass}
              >
                <option value="">Ninguna</option>
                {flyBarScenes.map((scene) => (
                  <option key={scene.id} value={scene.id}>{scene.name}</option>
                ))}
              </select>
            </label>
            <label className={labelClass}>Disparo
              <select
                value={cues.find((cue) => cue.id === activeCueId)?.machineryTrigger ?? 'simultaneous'}
                onChange={(event) => updateCue(activeCueId, { machineryTrigger: event.target.value as 'simultaneous' | 'follow' | 'confirm' })}
                className={inputClass}
              >
                <option value="simultaneous">Disparo conjunto</option>
                <option value="follow">Seguir a la cue</option>
                <option value="confirm">Esperar confirmación</option>
              </select>
            </label>
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-sky-400">
          Atmósfera
        </h2>
        <div className="flex flex-col gap-2 rounded border border-slate-800 bg-[#14171D] p-2">
          <label className={labelClass}>Haze · {Math.round((atmosphere?.hazeDensity ?? 0.35) * 100)}%
            <input
              type="range" min={0} max={1} step={0.01}
              value={atmosphere?.hazeDensity ?? 0.35}
              onChange={(e) => setAtmosphere({ hazeDensity: Number(e.target.value) })}
              className="w-full accent-sky-400"
            />
          </label>
          <label className={labelClass}>Luz ambiental · {Math.round((atmosphere?.ambientIntensity ?? 0.22) * 100)}%
            <input
              type="range" min={0} max={1} step={0.01}
              value={atmosphere?.ambientIntensity ?? 0.22}
              onChange={(e) => setAtmosphere({ ambientIntensity: Number(e.target.value) })}
              className="w-full accent-sky-400"
            />
          </label>
        </div>
      </section>
    </div>
  );
}
