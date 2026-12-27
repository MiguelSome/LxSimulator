import { useState } from 'react';
import { useConsoleStore } from '../../core/store';
import { SCENIC_CATALOG } from '../../builder/catalog';

const inputClass =
  'w-full rounded border border-slate-700 bg-[#0B0D10] px-2 py-1 font-mono text-xs text-slate-200 outline-none focus:border-sky-500';
const labelClass = 'text-[10px] uppercase tracking-wider text-slate-500';

export function ScenicPanel() {
  const show = useConsoleStore((state) => state.show);
  const scenicSelection = useConsoleStore((state) => state.scenicSelection);
  const builderPlacement = useConsoleStore((state) => state.builderPlacement);
  const builderGridSize = useConsoleStore((state) => state.builderGridSize);
  const setBuilderPlacement = useConsoleStore((state) => state.setBuilderPlacement);
  const setBuilderGridSize = useConsoleStore((state) => state.setBuilderGridSize);
  const updateScenicElement = useConsoleStore((state) => state.updateScenicElement);
  const duplicateScenicElement = useConsoleStore((state) => state.duplicateScenicElement);
  const removeScenicElement = useConsoleStore((state) => state.removeScenicElement);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('Todas');

  const selected = (show.stage.scenicElements ?? []).find(
    (element) => element.id === scenicSelection,
  );
  const categories = [
    'Todas',
    'Aforo y Cámara Negra',
    'Tarimas y Accesos',
    'Arquitectura y Decorado',
  ];
  const items = SCENIC_CATALOG.filter(
    (item) =>
      (category === 'Todas' || item.category === category) &&
      (!search || item.name.toLowerCase().includes(search.toLowerCase())),
  );

  return (
    <div className="flex h-full flex-col gap-3 overflow-y-auto p-3 text-xs">
      <div className="flex items-center justify-between">
        <h2 className="text-[10px] font-semibold uppercase tracking-[0.18em] text-sky-400">
          Constructor
        </h2>
        {selected && (
          <span className="font-mono text-[10px] text-slate-500">{selected.id}</span>
        )}
      </div>

      <section className="rounded border border-slate-800 bg-[#14171D] p-2">
        <div className="grid grid-cols-2 gap-1.5">
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar pieza"
            className={inputClass}
          />
          <select
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            className={inputClass}
          >
            {categories.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </div>
        <div className="mt-2 grid max-h-44 grid-cols-2 gap-1.5 overflow-y-auto">
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setBuilderPlacement(
                builderPlacement === item.id ? null : item.id,
              )}
              className={`flex min-h-14 flex-col justify-between rounded border px-2 py-1.5 text-left ${
                builderPlacement === item.id
                  ? 'border-sky-400 bg-sky-500/15 text-sky-200'
                  : 'border-slate-700 bg-[#0B0D10] text-slate-300 hover:border-slate-500'
              }`}
            >
              <span className="text-[10px] font-semibold">{item.name}</span>
              <span className="font-mono text-[9px] text-slate-500">
                {item.width} × {item.depth} m
              </span>
            </button>
          ))}
        </div>
      </section>

      <section>
        <h3 className={labelClass}>Rejilla</h3>
        <div className="mt-1 flex gap-1">
          {([1, 0.5, 0.25] as const).map((size) => (
            <button
              key={size}
              type="button"
              onClick={() => setBuilderGridSize(size)}
              className={`flex-1 rounded border py-1.5 text-[10px] ${
                builderGridSize === size
                  ? 'border-sky-500/50 bg-sky-500/20 text-sky-300'
                  : 'border-slate-700 text-slate-400'
              }`}
            >
              {size} m
            </button>
          ))}
        </div>
      </section>

      {selected && (
        <section>
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-[10px] font-semibold uppercase tracking-[0.18em] text-sky-400">
              Transformar
            </h3>
            <span className="font-mono text-[9px] text-slate-500">{selected.name}</span>
          </div>
          <div className="grid grid-cols-2 gap-2 rounded border border-slate-800 bg-[#14171D] p-2">
            <label className={labelClass}>Posición X
              <input
                type="number"
                step="0.25"
                value={selected.position[0]}
                onChange={(event) =>
                  updateScenicElement(selected.id, {
                    position: [Number(event.target.value), selected.position[1], selected.position[2]],
                  })
                }
                className={inputClass}
              />
            </label>
            <label className={labelClass}>Posición Z
              <input
                type="number"
                step="0.25"
                value={selected.position[2]}
                onChange={(event) =>
                  updateScenicElement(selected.id, {
                    position: [selected.position[0], selected.position[1], Number(event.target.value)],
                  })
                }
                className={inputClass}
              />
            </label>
            <label className={labelClass}>Ancho
              <input
                type="number"
                min={0.1}
                step="0.1"
                value={selected.width}
                onChange={(event) =>
                  updateScenicElement(selected.id, { width: Math.max(0.1, Number(event.target.value)) })
                }
                className={inputClass}
              />
            </label>
            <label className={labelClass}>Alto
              <input
                type="number"
                min={0.1}
                step="0.1"
                value={selected.height}
                onChange={(event) =>
                  updateScenicElement(selected.id, { height: Math.max(0.1, Number(event.target.value)) })
                }
                className={inputClass}
              />
            </label>
            <label className={labelClass}>Profundidad
              <input
                type="number"
                min={0.1}
                step="0.1"
                value={selected.depth}
                onChange={(event) =>
                  updateScenicElement(selected.id, { depth: Math.max(0.1, Number(event.target.value)) })
                }
                className={inputClass}
              />
            </label>
            <label className={labelClass}>Rotación
              <input
                type="number"
                step="45"
                value={selected.rotationY}
                onChange={(event) =>
                  updateScenicElement(selected.id, { rotationY: Number(event.target.value) })
                }
                className={inputClass}
              />
            </label>
            {selected.kind === 'border' && (
              <label className={`${labelClass} col-span-2`}>
                Elevación
                <input
                  type="number"
                  min={0}
                  step="0.25"
                  value={selected.elevation ?? selected.height / 2}
                  onChange={(event) =>
                    updateScenicElement(selected.id, {
                      elevation: Math.max(0, Number(event.target.value)),
                    })
                  }
                  className={inputClass}
                />
              </label>
            )}
          </div>
          <div className="mt-2 grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={() =>
                updateScenicElement(selected.id, {
                  rotationY: (selected.rotationY - 45 + 360) % 360,
                })
              }
              className="rounded border border-slate-700 py-1.5 text-[10px] text-slate-300"
            >
              ↶
            </button>
            <button
              type="button"
              onClick={() => duplicateScenicElement(selected.id)}
              className="rounded border border-slate-700 py-1.5 text-[10px] text-slate-300"
            >
              Duplicar
            </button>
            <button
              type="button"
              onClick={() => removeScenicElement(selected.id)}
              className="rounded border border-rose-500/30 py-1.5 text-[10px] text-rose-300"
            >
              Eliminar
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
