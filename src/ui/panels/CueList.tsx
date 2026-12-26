import { useConsoleStore } from '../../core/store';
import { useConsoleController } from '../../sequencer/SequencerBridge';

export function CueList() {
  const cues = useConsoleStore((s) => s.show.cues);
  const activeCueId = useConsoleStore((s) => s.activeCueId);
  const setActiveCue = useConsoleStore((s) => s.setActiveCue);
  const updateCue = useConsoleStore((s) => s.updateCue);
  const deleteCue = useConsoleStore((s) => s.deleteCue);
  const controller = useConsoleController();

  const activeCue = cues.find((cue) => cue.id === activeCueId);

  return (
    <div className="flex h-full items-center gap-3 border-t border-slate-800 bg-[#14171D] px-3">
      <div className="flex shrink-0 gap-1.5">
        <button
          onClick={() => controller.previousCue()}
          className="rounded border border-slate-700 bg-[#1E232B] px-2.5 py-1.5 text-[11px] font-medium text-slate-300 hover:border-slate-500"
        >
          ◀ Back
        </button>
        <button
          onClick={() => controller.nextCue()}
          className="rounded bg-amber-500/20 px-4 py-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-300 ring-1 ring-amber-500/50 hover:bg-amber-500/30"
        >
          Go ▶
        </button>
        <button
          onClick={() => controller.recordCue()}
          className="rounded border border-sky-500/40 bg-sky-500/15 px-2.5 py-1.5 text-[11px] font-medium text-sky-300 hover:bg-sky-500/25"
        >
          ⏺ Record
        </button>
      </div>

      <div className="h-9 w-px shrink-0 bg-slate-800" />

      <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto py-1">
        {cues.map((cue) => {
          const active = cue.id === activeCueId;
          return (
            <button
              key={cue.id}
              onClick={() => setActiveCue(cue.id)}
              className={`group flex h-11 min-w-[110px] shrink-0 flex-col justify-center rounded border px-2 text-left transition ${
                active
                  ? 'border-amber-400/70 bg-amber-500/15 text-amber-200'
                  : 'border-slate-800 bg-[#1A1E25] text-slate-300 hover:border-slate-600'
              }`}
            >
              <div className="flex items-center gap-1.5 font-mono text-[11px]">
                <span className="text-slate-500">{String(cue.number).padStart(2, '0')}</span>
                <span className="truncate">{cue.name}</span>
              </div>
              <div className="flex items-center gap-2 text-[9px] text-slate-500">
                <span>F {cue.fadeTime}s</span>
                <span>D {cue.delay}s</span>
                <span
                  onClick={(e) => { e.stopPropagation(); deleteCue(cue.id); }}
                  className="ml-auto opacity-0 group-hover:opacity-100 hover:text-rose-300"
                >
                  ✕
                </span>
              </div>
            </button>
          );
        })}
        {cues.length === 0 && <span className="text-xs text-slate-500">Sin cues. Pulsa Record para crear el primero.</span>}
      </div>

      {activeCue && (
        <div className="flex shrink-0 items-center gap-2 rounded border border-slate-800 bg-[#0B0D10] px-2 py-1 font-mono text-[10px] text-slate-400">
          <label>Fade
            <input
              type="number" min={0} step={0.1} value={activeCue.fadeTime}
              onChange={(e) => updateCue(activeCue.id, { fadeTime: Math.max(0, Number(e.target.value)) })}
              className="ml-1 w-12 rounded border border-slate-700 bg-[#1A1E25] px-1 py-0.5 text-slate-200"
            />
          </label>
          <label>Delay
            <input
              type="number" min={0} step={0.1} value={activeCue.delay}
              onChange={(e) => updateCue(activeCue.id, { delay: Math.max(0, Number(e.target.value)) })}
              className="ml-1 w-12 rounded border border-slate-700 bg-[#1A1E25] px-1 py-0.5 text-slate-200"
            />
          </label>
          <select
            value={activeCue.curve}
            onChange={(e) => updateCue(activeCue.id, { curve: e.target.value as 'linear' | 's-curve' })}
            className="rounded border border-slate-700 bg-[#1A1E25] px-1 py-0.5 text-slate-200"
          >
            <option value="linear">linear</option>
            <option value="s-curve">s-curve</option>
          </select>
        </div>
      )}
    </div>
  );
}
