import { useRef, useState } from 'react';

interface FaderProps {
  label: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  format?: (value: number) => string;
  accent?: string;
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
  onChange,
}: FaderProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);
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
      <span className="font-mono text-[11px] tabular-nums text-slate-200">
        {format ? format(value) : value.toFixed(2)}
      </span>
    </div>
  );
}
