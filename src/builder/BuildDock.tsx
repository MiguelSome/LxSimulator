import { useState } from 'react';
import { SCENIC_CATALOG } from './catalog';

interface BuildDockProps {
  placement: string | null;
  gridSize: 1 | 0.5 | 0.25;
  onPlacement: (catalogId: string | null) => void;
  onGridSize: (size: 1 | 0.5 | 0.25) => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onRotate: (degrees: number) => void;
}

export function BuildDock({
  placement,
  gridSize,
  onPlacement,
  onGridSize,
  onDuplicate,
  onDelete,
  onRotate,
}: BuildDockProps) {
  const [category, setCategory] = useState('Todas');
  const [search, setSearch] = useState('');
  const categories = [
    'Todas',
    'Aforo y Cámara Negra',
    'Tarimas y Accesos',
    'Arquitectura y Decorado',
  ];
  const items = SCENIC_CATALOG.filter((item) =>
    (category === 'Todas' || item.category === category) &&
    (!search || item.name.toLowerCase().includes(search.toLowerCase())),
  );

  return (
    <div className="pointer-events-auto relative flex h-full flex-col gap-1.5 p-2 pr-2">
      <div className="flex items-center gap-2 pr-72">
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Buscar pieza..."
          className="h-8 min-w-32 rounded border border-slate-700 bg-[#0B0D10] px-2 text-[11px] text-slate-200 outline-none focus:border-sky-500"
        />
        <select
          value={category}
          onChange={(event) => setCategory(event.target.value)}
          className="h-8 rounded border border-slate-700 bg-[#0B0D10] px-2 text-[10px] text-slate-300"
        >
          {categories.map((item) => <option key={item}>{item}</option>)}
        </select>
        <div className="ml-auto flex items-center gap-1">
          {([1, 0.5, 0.25] as const).map((size) => (
            <button
              key={size}
              type="button"
              onClick={() => onGridSize(size)}
              className={`h-8 rounded px-2 text-[10px] ${
                gridSize === size
                  ? 'bg-sky-500/20 text-sky-300 ring-1 ring-sky-500/40'
                  : 'border border-slate-700 text-slate-400'
              }`}
            >
              {size} m
            </button>
          ))}
        </div>
      </div>
      <div className="flex min-h-16 items-center gap-2 overflow-x-auto">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onPlacement(placement === item.id ? null : item.id)}
            className={`flex h-16 w-28 shrink-0 flex-col justify-between rounded border px-2 py-1.5 text-left ${
              placement === item.id
                ? 'border-sky-400 bg-sky-500/15 text-sky-200'
                : 'border-slate-700 bg-[#1A1E25] text-slate-300 hover:border-slate-500'
            }`}
          >
            <span className="text-[10px] font-semibold">{item.name}</span>
            <span className="font-mono text-[9px] text-slate-500">
              {item.width} × {item.depth} m
            </span>
          </button>
        ))}
      </div>
      <div className="absolute right-3 top-2 grid grid-cols-2 gap-1">
        <button type="button" onClick={() => onRotate(-45)} className="h-7 min-w-16 rounded border border-slate-700 px-2 text-[10px] text-slate-300">↶ 45°</button>
        <button type="button" onClick={() => onRotate(45)} className="h-7 min-w-16 rounded border border-slate-700 px-2 text-[10px] text-slate-300">↷ 45°</button>
        <button type="button" onClick={onDuplicate} className="h-7 min-w-16 rounded border border-slate-700 px-2 text-[10px] text-slate-300">Duplicar</button>
        <button type="button" onClick={onDelete} className="h-7 min-w-16 rounded border border-rose-500/30 px-2 text-[10px] text-rose-300">Eliminar</button>
      </div>
    </div>
  );
}
