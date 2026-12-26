import { useRef, useState } from 'react';

interface EncoderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (value: number) => void;
}

const SWEEP = 270; // grados de recorrido del encoder
const START = -225; // ángulo inicial en SVG (grados)

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = (angleDeg * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function arcPath(cx: number, cy: number, r: number, from: number, to: number): string {
  const start = polarToCartesian(cx, cy, r, from);
  const end = polarToCartesian(cx, cy, r, to);
  const largeArc = Math.abs(to - from) > 180 ? 1 : 0;
  return `M ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 1 ${end.x} ${end.y}`;
}

export function Encoder({
  label,
  value,
  min,
  max,
  step = 1,
  unit = '',
  onChange,
}: EncoderProps) {
  const dragRef = useRef<{ y: number; value: number } | null>(null);
  const [active, setActive] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(String(Math.round(value)));
  const normalized = Math.max(0, Math.min(1, (value - min) / (max - min)));
  const knobAngle = START + normalized * SWEEP;

  return (
    <div className="flex w-[74px] flex-col items-center gap-1 select-none">
      <svg
        viewBox="0 0 64 64"
        className="h-16 w-16 cursor-ns-resize touch-none"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          dragRef.current = { y: e.clientY, value };
          setActive(true);
        }}
        onPointerMove={(e) => {
          if (!dragRef.current) return;
          const delta = (dragRef.current.y - e.clientY) / 140;
          const raw = dragRef.current.value + delta * (max - min);
          const snapped = Math.round(raw / step) * step;
          onChange(Math.max(min, Math.min(max, snapped)));
        }}
        onPointerUp={(e) => {
          e.currentTarget.releasePointerCapture(e.pointerId);
          dragRef.current = null;
          setActive(false);
        }}
      >
        <path d={arcPath(32, 32, 27, START, START + SWEEP)} fill="none" stroke="#222833" strokeWidth="5" strokeLinecap="round" />
        {normalized > 0.002 && (
          <path
            d={arcPath(32, 32, 27, START, START + Math.max(1, normalized * SWEEP))}
            fill="none"
            stroke={active ? '#7dd3fc' : '#38bdf8'}
            strokeWidth="5"
            strokeLinecap="round"
          />
        )}
        <circle cx="32" cy="32" r="19" fill="#1b2029" stroke="#333c48" strokeWidth="1" />
        <line
          x1="32"
          y1="32"
          x2={32 + 14 * Math.cos((knobAngle * Math.PI) / 180)}
          y2={32 + 14 * Math.sin((knobAngle * Math.PI) / 180)}
          stroke="#e2e8f0"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </svg>
      <span className="text-[10px] uppercase tracking-wider text-slate-400">{label}</span>
      {editing ? (
        <input
          autoFocus
          type="number"
          min={min}
          max={max}
          step={step}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={() => {
            const raw = Number(draft);
            if (Number.isFinite(raw)) {
              const snapped = Math.round(raw / step) * step;
              onChange(Math.max(min, Math.min(max, snapped)));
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
            setDraft(String(Math.round(value)));
            setEditing(true);
          }}
          title="Doble clic para escribir"
          className="font-mono text-[11px] tabular-nums text-slate-200 hover:text-sky-300"
        >
          {Math.round(value)}{unit}
        </button>
      )}
    </div>
  );
}
