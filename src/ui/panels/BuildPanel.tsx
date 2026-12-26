import { useState } from 'react';
import { createPatchEntry, createStageModel, useConsoleStore } from '../../core/store';
import type { FixtureMount, TrussProfile } from '../../core/types';

const inputClass = 'w-full rounded border border-slate-700 bg-[#0B0D10] px-2 py-1 font-mono text-xs text-slate-200 outline-none focus:border-sky-500';
const labelClass = 'text-[10px] uppercase tracking-wider text-slate-500';

export function BuildPanel() {
  const show = useConsoleStore((s) => s.show);
  const selection = useConsoleStore((s) => s.selection);
  const setSelection = useConsoleStore((s) => s.setSelection);
  const models = useConsoleStore((s) => s.show.models ?? []);
  const modelSelection = useConsoleStore((s) => s.modelSelection);
  const setModelSelection = useConsoleStore((s) => s.setModelSelection);
  const addModel = useConsoleStore((s) => s.addModel);
  const removeModel = useConsoleStore((s) => s.removeModel);
  const updateModel = useConsoleStore((s) => s.updateModel);
  const addTruss = useConsoleStore((s) => s.addTruss);
  const removeTruss = useConsoleStore((s) => s.removeTruss);
  const addFixture = useConsoleStore((s) => s.addFixture);
  const removeFixture = useConsoleStore((s) => s.removeFixture);
  const updatePatchEntry = useConsoleStore((s) => s.updatePatchEntry);

  const [trussY, setTrussY] = useState(6.5);
  const [trussZ, setTrussZ] = useState(0);
  const [trussLength, setTrussLength] = useState(10);
  const [trussProfile, setTrussProfile] = useState<TrussProfile>('triangle');

  const [definitionId, setDefinitionId] = useState('beam-230');
  const [trussId, setTrussId] = useState<string>('truss-front');
  const [offsetX, setOffsetX] = useState(0);
  const [mount, setMount] = useState<FixtureMount>('down');

  const selectedEntry = selection.length === 1
    ? show.patch.find((entry) => entry.id === selection[0])
    : undefined;
  const selectedModel = models.find((model) => model.id === modelSelection);

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto p-3 text-xs">
      <section>
        <h2 className="mb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-sky-400">
          Rigging · Trusses
        </h2>
        <div className="flex flex-col gap-1">
          {show.stage.trusses.map((truss) => (
            <div key={truss.id} className="flex items-center justify-between rounded bg-[#1A1E25] px-2 py-1.5">
              <div>
                <div className="font-mono text-[11px] text-slate-200">{truss.id}</div>
                <div className="text-[10px] text-slate-500">
                  [{truss.position.join(', ')}] · {truss.length}m · {truss.profile ?? 'triangle'}
                </div>
              </div>
              <button
                onClick={() => removeTruss(truss.id)}
                className="rounded px-1.5 py-0.5 text-[10px] text-slate-500 hover:bg-rose-500/20 hover:text-rose-300"
              >
                ✕
              </button>
            </div>
          ))}
        </div>
        <div className="mt-2 grid grid-cols-3 gap-1.5 rounded border border-slate-800 bg-[#14171D] p-2">
          <label className={labelClass}>Altura Y
            <input type="number" step="0.5" value={trussY} onChange={(e) => setTrussY(Number(e.target.value))} className={inputClass} />
          </label>
          <label className={labelClass}>Prof. Z
            <input type="number" step="0.5" value={trussZ} onChange={(e) => setTrussZ(Number(e.target.value))} className={inputClass} />
          </label>
          <label className={labelClass}>Longitud
            <input type="number" step="0.5" value={trussLength} onChange={(e) => setTrussLength(Number(e.target.value))} className={inputClass} />
          </label>
          <label className={`${labelClass} col-span-2`}>Perfil
            <select value={trussProfile} onChange={(e) => setTrussProfile(e.target.value as TrussProfile)} className={inputClass}>
              <option value="triangle">Triangular</option>
              <option value="square">Cuadrado</option>
            </select>
          </label>
          <button
            onClick={() => addTruss({
              id: `truss-${Date.now().toString(36)}`,
              position: [0, trussY, trussZ],
              length: Math.max(1, trussLength),
              rotation: [0, 0, 0],
              profile: trussProfile,
            })}
            className="self-end rounded bg-sky-500/20 px-2 py-1.5 text-[11px] font-medium text-sky-300 ring-1 ring-sky-500/40 hover:bg-sky-500/30"
          >
            + Truss
          </button>
        </div>
      </section>

      <section>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-[10px] font-semibold uppercase tracking-[0.18em] text-sky-400">
            Patch · {show.patch.length} focos
          </h2>
        </div>
        <div className="flex max-h-48 flex-col gap-0.5 overflow-y-auto">
          {show.patch.map((entry) => {
            const active = selection.includes(entry.id);
            return (
              <div
                key={entry.id}
                onClick={(e) => {
                  if (e.shiftKey) {
                    setSelection(active ? selection.filter((id) => id !== entry.id) : [...selection, entry.id]);
                  } else {
                    setSelection([entry.id]);
                  }
                }}
                className={`flex cursor-pointer items-center justify-between rounded px-2 py-1 font-mono text-[11px] transition ${
                  active ? 'bg-sky-500/20 text-sky-200 ring-1 ring-sky-500/40' : 'text-slate-400 hover:bg-[#1A1E25]'
                }`}
              >
                <span className="truncate">{entry.label ?? entry.id}</span>
                <span className="flex items-center gap-2 text-[10px] text-slate-500">
                  <span>U{entry.universe}:{entry.dmxAddress}</span>
                  <button
                    onClick={(e) => { e.stopPropagation(); removeFixture(entry.id); }}
                    className="hover:text-rose-300"
                  >
                    ✕
                  </button>
                </span>
              </div>
            );
          })}
        </div>
        <div className="mt-2 grid grid-cols-2 gap-1.5 rounded border border-slate-800 bg-[#14171D] p-2">
          <label className={`${labelClass} col-span-2`}>Definición
            <select value={definitionId} onChange={(e) => setDefinitionId(e.target.value)} className={inputClass}>
              {Object.entries(show.fixtureDefinitions).map(([id, def]) => (
                <option key={id} value={id}>{id} · {def.type}</option>
              ))}
            </select>
          </label>
          <label className={labelClass}>Anclaje
            <select value={trussId} onChange={(e) => setTrussId(e.target.value)} className={inputClass}>
              <option value="">Suelo</option>
              {show.stage.trusses.map((truss) => (
                <option key={truss.id} value={truss.id}>{truss.id}</option>
              ))}
            </select>
          </label>
          <label className={labelClass}>Offset X (m)
            <input type="number" step="0.5" value={offsetX} onChange={(e) => setOffsetX(Number(e.target.value))} className={inputClass} />
          </label>
          <label className={labelClass}>Montaje
            <select value={mount} onChange={(e) => setMount(e.target.value as FixtureMount)} className={inputClass}>
              <option value="down">Colgado</option>
              <option value="up">Hacia arriba</option>
            </select>
          </label>
          <button
            onClick={() => addFixture(createPatchEntry({
              definitionId,
              trussId: trussId || null,
              offsetX,
              mount,
              existing: show.patch,
            }))}
            className="self-end rounded bg-sky-500/20 px-2 py-1.5 text-[11px] font-medium text-sky-300 ring-1 ring-sky-500/40 hover:bg-sky-500/30"
          >
            + Foco
          </button>
        </div>
      </section>

      {selectedEntry && (
        <section>
          <h2 className="mb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-sky-400">
            Propiedades · {selectedEntry.id}
          </h2>
          <div className="grid grid-cols-2 gap-1.5 rounded border border-slate-800 bg-[#14171D] p-2">
            <label className={labelClass}>Offset X (m)
              <input type="number" step="0.25" value={selectedEntry.offsetX} onChange={(e) => updatePatchEntry(selectedEntry.id, { offsetX: Number(e.target.value) })} className={inputClass} />
            </label>
            <label className={labelClass}>Offset Y (m)
              <input type="number" step="0.25" value={selectedEntry.offsetY ?? 0} onChange={(e) => updatePatchEntry(selectedEntry.id, { offsetY: Number(e.target.value) })} className={inputClass} />
            </label>
            <label className={labelClass}>Offset Z (m)
              <input type="number" step="0.25" value={selectedEntry.offsetZ ?? 0} onChange={(e) => updatePatchEntry(selectedEntry.id, { offsetZ: Number(e.target.value) })} className={inputClass} />
            </label>
            <label className={labelClass}>Universo
              <input type="number" min={1} value={selectedEntry.universe} onChange={(e) => updatePatchEntry(selectedEntry.id, { universe: Number(e.target.value) })} className={inputClass} />
            </label>
            <label className={labelClass}>Dirección DMX
              <input type="number" min={1} max={503} value={selectedEntry.dmxAddress} onChange={(e) => updatePatchEntry(selectedEntry.id, { dmxAddress: Number(e.target.value) })} className={inputClass} />
            </label>
            <label className={labelClass}>Montaje
              <select value={selectedEntry.mount ?? 'down'} onChange={(e) => updatePatchEntry(selectedEntry.id, { mount: e.target.value as FixtureMount })} className={inputClass}>
                <option value="down">Colgado</option>
                <option value="up">Hacia arriba</option>
              </select>
            </label>
          </div>
        </section>
      )}

      <section>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-[10px] font-semibold uppercase tracking-[0.18em] text-sky-400">
            Intérpretes · {models.length}
          </h2>
          <button
            onClick={() => addModel(createStageModel(models))}
            className="rounded bg-sky-500/20 px-2 py-1.5 text-[10px] font-medium text-sky-300 ring-1 ring-sky-500/40 hover:bg-sky-500/30"
          >
            + Intérprete
          </button>
        </div>

        <div className="flex max-h-32 flex-col gap-0.5 overflow-y-auto">
          {models.map((model) => (
            <div
              key={model.id}
              onClick={() => setModelSelection(modelSelection === model.id ? null : model.id)}
              className={`flex cursor-pointer items-center justify-between rounded px-2 py-1 font-mono text-[11px] transition ${
                modelSelection === model.id
                  ? 'bg-sky-500/20 text-sky-200 ring-1 ring-sky-500/40'
                  : 'text-slate-400 hover:bg-[#1A1E25]'
              }`}
            >
              <span className="truncate">{model.name}</span>
              <button
                onClick={(event) => {
                  event.stopPropagation();
                  removeModel(model.id);
                }}
                className="px-1 text-slate-500 hover:text-rose-300"
                aria-label={`Eliminar ${model.name}`}
              >
                ✕
              </button>
            </div>
          ))}
        </div>

        {selectedModel && (
          <div className="mt-2 grid grid-cols-2 gap-1.5 rounded border border-slate-800 bg-[#14171D] p-2">
            <label className={`${labelClass} col-span-2`}>Nombre
              <input
                type="text"
                value={selectedModel.name}
                onChange={(event) => updateModel(selectedModel.id, { name: event.target.value })}
                className={inputClass}
              />
            </label>
            <label className={labelClass}>Posición X (m)
              <input
                type="number"
                step="0.25"
                value={selectedModel.position[0]}
                onChange={(event) => updateModel(selectedModel.id, {
                  position: [
                    Math.max(-show.stage.width / 2, Math.min(show.stage.width / 2, Number(event.target.value))),
                    0,
                    selectedModel.position[2],
                  ],
                })}
                className={inputClass}
              />
            </label>
            <label className={labelClass}>Posición Z (m)
              <input
                type="number"
                step="0.25"
                value={selectedModel.position[2]}
                onChange={(event) => updateModel(selectedModel.id, {
                  position: [
                    selectedModel.position[0],
                    0,
                    Math.max(-show.stage.depth / 2, Math.min(show.stage.depth / 2, Number(event.target.value))),
                  ],
                })}
                className={inputClass}
              />
            </label>
            <label className={labelClass}>Altura (m)
              <input
                type="number"
                min="0.5"
                max="3"
                step="0.05"
                value={selectedModel.height}
                onChange={(event) => updateModel(selectedModel.id, {
                  height: Math.min(3, Math.max(0.5, Number(event.target.value))),
                })}
                className={inputClass}
              />
            </label>
            <label className={labelClass}>Rotación Y (°)
              <input
                type="number"
                step="15"
                value={selectedModel.rotationY ?? 0}
                onChange={(event) => updateModel(selectedModel.id, {
                  rotationY: Number(event.target.value),
                })}
                className={inputClass}
              />
            </label>
          </div>
        )}
      </section>
    </div>
  );
}
