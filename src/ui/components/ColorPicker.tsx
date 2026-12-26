interface ColorPickerProps {
  value: string;
  onChange: (hex: string) => void;
}

const GELS = [
  '#FFFFFF', '#FFC400', '#FF7A18', '#FF2FD0',
  '#FF3B6B', '#8A2BE2', '#1E50FF', '#00D5FF',
  '#00FF88', '#A3E635',
];

export function ColorPicker({ value, onChange }: ColorPickerProps) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Color</span>
        <label className="flex cursor-pointer items-center gap-1.5 font-mono text-[11px] text-slate-300">
          <span
            className="h-3.5 w-3.5 rounded-sm border border-slate-600"
            style={{ backgroundColor: value }}
          />
          {value.toUpperCase()}
          <input
            type="color"
            value={value}
            onChange={(e) => onChange(e.target.value.toUpperCase())}
            className="sr-only"
          />
        </label>
      </div>
      <div className="grid grid-cols-5 gap-1.5">
        {GELS.map((gel) => (
          <button
            key={gel}
            onClick={() => onChange(gel)}
            title={gel}
            className={`h-6 rounded border transition ${
              value.toUpperCase() === gel
                ? 'border-sky-400 ring-1 ring-sky-400/50'
                : 'border-slate-700 hover:border-slate-500'
            }`}
            style={{ backgroundColor: gel }}
          />
        ))}
      </div>
    </div>
  );
}
