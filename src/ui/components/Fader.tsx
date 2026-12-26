import { useRef, useState } from 'react';

interface FaderProps {
  label: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  format?: (value: number) => string;
  accent?: string;
  editScale?: number;
  editUnit?: string;
  editDecimals?: number;
  onChange: (value: number) => void;
}

export function Fader({
  label,
  value,
  min = 0,
  max = 1,
  step = 0.01,
  format,
  accent = '#38bdf8',
  editScale = 1,
  editUnit = '',
  editDecimals = 2,
  onChange,
}: FaderProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const normalized = Math.max(0, Math.min(1, (value - min) / (max - min)));
  const quantize = (raw: number) => {
    const clamped = Math.max(min, Math.min(max, raw));
    return Math.round(clamped / step) * step;
  };

  const updateFromPointer = (clientY: number) => {
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect || rect.height === 0) return;
    const next = 1 - (clientY - rect.top) / rect.height;
    onChange(quantize(min + next * (max - min)));
  };

  return (
    <div className="flex w-14 flex-col items-center gap-1.5 select-none">
      <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400">{label}</span>
      <div
        ref={trackRef}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          setDragging(true);
          updateFromPointer(e.clientY);
        }}
        onPointerMove={(e) => {
          if (dragging) updateFromPointer(e.clientY);
        }}
        onPointerUp={(e) => {
          e.currentTarget.releasePointerCapture(e.pointerId);
          setDragging(false);
        }}
        className="relative h-36 w-7 cursor-ns-resize rounded-full border border-slate-700 bg-[#0B0D10] shadow-inner"
      >
        <div
          className="absolute bottom-0 left-0 right-0 rounded-b-full opacity-70"
          style={{ height: `${normalized * 100}%`, background: accent }}
        />
        <div
          className="absolute left-1/2 h-3.5 w-9 -translate-x-1/2 translate-y-1/2 rounded border border-slate-500 bg-[#2b313b] shadow"
          style={{ bottom: `${normalized * 100}%` }}
        />
      </div>
      {editing ? (
        <input
          autoFocus
          type="number"
          min={min * editScale}
          max={max * editScale}
          step={step * editScale}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={() => {
            const raw = Number(draft);
            if (Number.isFinite(raw)) {
              const clamped = Math.max(min * editScale, Math.min(max * editScale, raw));
              onChange(clamped / editScale);
            }
            setEditing(false);
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter') event.currentTarget.blur();
            if (event.key === 'Escape') setEditing(false);
          }}
          className="h-5 w-14 rounded border border-sky-500/60 bg-[#0B0D10] px-1 text-center font-mono text-[11px] tabular-nums text-slate-100 outline-none"
        />
      ) : (
        <button
          type="button"
          onDoubleClick={() => {
            setDraft((value * editScale).toFixed(editDecimals));
            setEditing(true);
          }}
          title="Doble clic para escribir"
          className="font-mono text-[11px] tabular-nums text-slate-200 hover:text-sky-300"
        >
          {format ? format(value) : `${value.toFixed(editDecimals)}${editUnit}`}
        </button>
      )}
    </div>
  );
}
