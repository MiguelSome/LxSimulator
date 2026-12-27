import type { ScenicElement } from '../core/types';

interface BuilderGizmosProps {
  ghost: ScenicElement | null;
  valid: boolean;
  position: [number, number, number] | null;
  width?: number;
  height?: number;
  depth?: number;
}

export function BuilderGizmos({ ghost, valid, position, width, height, depth }: BuilderGizmosProps) {
  if (!ghost || !position) return null;
  return (
    <div
      className={`pointer-events-none absolute left-1/2 top-14 -translate-x-1/2 rounded border px-3 py-1 font-mono text-[10px] backdrop-blur ${
        valid
          ? 'border-emerald-400/40 bg-emerald-500/10 text-emerald-200'
          : 'border-rose-400/50 bg-rose-500/10 text-rose-200'
      }`}
    >
      {valid ? '✓ Posición válida' : '✕ Colisión o fuera de límites'}
      <span className="ml-2 text-slate-300">
        X {position[0].toFixed(2)} · Y {position[1].toFixed(2)} · Z {position[2].toFixed(2)}
      </span>
      {width !== undefined && (
        <span className="ml-2 border-l border-slate-600 pl-2 text-sky-200">
          {width.toFixed(2)} × {depth?.toFixed(2)} m · H {height?.toFixed(2)} m
        </span>
      )}
    </div>
  );
}
