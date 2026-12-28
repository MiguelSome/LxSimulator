import { useState } from 'react';
import { createPatchEntry, createStageModel, useConsoleStore } from '../../core/store';
import type { FixtureCategory, FixtureMount, TrussProfile } from '../../core/types';
import {
  FIXTURE_LIBRARY,
  FIXTURE_MANUFACTURERS,
  createGenericFixtureDefinition,
  createGenericFixtureMode,
} from '../../fixtures/fixtureLibrary';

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
  const trussSelection = useConsoleStore((s) => s.trussSelection);
  const setTrussSelection = useConsoleStore((s) => s.setTrussSelection);
  const updateTruss = useConsoleStore((s) => s.updateTruss);
  const removeTruss = useConsoleStore((s) => s.removeTruss);
  const scenicSelection = useConsoleStore((s) => s.scenicSelection);
  const updateScenicElement = useConsoleStore((s) => s.updateScenicElement);
  const removeScenicElement = useConsoleStore((s) => s.removeScenicElement);
  const duplicateScenicElement = useConsoleStore((s) => s.duplicateScenicElement);
  const addFixture = useConsoleStore((s) => s.addFixture);
  const removeFixture = useConsoleStore((s) => s.removeFixture);
  const updatePatchEntry = useConsoleStore((s) => s.updatePatchEntry);
  const addFixtureDefinition = useConsoleStore((s) => s.addFixtureDefinition);

  const [trussY, setTrussY] = useState(6.5);
  const [trussZ, setTrussZ] = useState(0);
  const [trussLength, setTrussLength] = useState(10);
  const [trussProfile, setTrussProfile] = useState<TrussProfile>('triangle');

  const [definitionId, setDefinitionId] = useState('beam-230');
  const [trussId, setTrussId] = useState<string>('truss-front');
  const [offsetX, setOffsetX] = useState(0);
  const [mount, setMount] = useState<FixtureMount>('down');
  const [librarySearch, setLibrarySearch] = useState('');
  const [libraryManufacturer, setLibraryManufacturer] = useState('all');
  const [libraryCategory, setLibraryCategory] = useState<'all' | FixtureCategory>('all');
  const [libraryEntryId, setLibraryEntryId] = useState(FIXTURE_LIBRARY[0]?.id ?? '');
  const [libraryUniverse, setLibraryUniverse] = useState(1);
  const [libraryAddress, setLibraryAddress] = useState(1);
  const [libraryOpen, setLibraryOpen] = useState(false);

  const selectedEntry = selection.length === 1
    ? show.patch.find((entry) => entry.id === selection[0])
    : undefined;
  const selectedModel = models.find((model) => model.id === modelSelection);
  const selectedTruss = show.stage.trusses.find((truss) => truss.id === trussSelection);
  const selectedScenic = (show.stage.scenicElements ?? []).find((element) => element.id === scenicSelection);

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto p-3 text-xs">
      <section>
        <h2 className="mb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-sky-400">
          Rigging · Trusses
        </h2>
        <div className="flex flex-col gap-1">
          {show.stage.trusses.map((truss) => (
            <div
              key={truss.id}
              onDoubleClick={() => setTrussSelection(truss.id)}
              className={`flex cursor-pointer items-center justify-between rounded px-2 py-1.5 ${
                trussSelection === truss.id
                  ? 'bg-sky-500/20 text-sky-200 ring-1 ring-sky-500/40'
                  : 'bg-[#1A1E25] text-slate-400'
              }`}
            >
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

      {selectedTruss && (
        <section>
          <h2 className="mb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-sky-400">
            Truss · {selectedTruss.id}
          </h2>
          <div className="grid grid-cols-2 gap-1.5 rounded border border-slate-800 bg-[#14171D] p-2">
            <label className={labelClass}>Altura Y
              <input
                type="number"
                step="0.25"
                value={selectedTruss.position[1]}
                onChange={(event) => {
                  if (event.target.value !== '') {
                    updateTruss(selectedTruss.id, {
                      position: [selectedTruss.position[0], Number(event.target.value), selectedTruss.position[2]],
                    });
                  }
                }}
                onBlur={(event) => updateTruss(selectedTruss.id, { position: [selectedTruss.position[0], Number(event.target.value), selectedTruss.position[2]] })}
                onKeyDown={(event) => { if (event.key === 'Enter') event.currentTarget.blur(); }}
                className={inputClass}
              />
            </label>
            <label className={labelClass}>Prof. Z
              <input
                type="number"
                step="0.25"
                value={selectedTruss.position[2]}
                onChange={(event) => {
                  if (event.target.value !== '') {
                    updateTruss(selectedTruss.id, {
                      position: [selectedTruss.position[0], selectedTruss.position[1], Number(event.target.value)],
                    });
                  }
                }}
                onBlur={(event) => updateTruss(selectedTruss.id, { position: [selectedTruss.position[0], selectedTruss.position[1], Number(event.target.value)] })}
                onKeyDown={(event) => { if (event.key === 'Enter') event.currentTarget.blur(); }}
                className={inputClass}
              />
            </label>
            <label className={labelClass}>Longitud
              <input
                type="number"
                min={1}
                step="0.5"
                value={selectedTruss.length}
                onChange={(event) => {
                  if (event.target.value !== '') {
                    updateTruss(selectedTruss.id, { length: Math.max(1, Number(event.target.value)) });
                  }
                }}
                onBlur={(event) => updateTruss(selectedTruss.id, { length: Math.max(1, Number(event.target.value)) })}
                onKeyDown={(event) => { if (event.key === 'Enter') event.currentTarget.blur(); }}
                className={inputClass}
              />
            </label>
            <label className={labelClass}>Perfil
              <select value={selectedTruss.profile ?? 'triangle'} onChange={(event) => updateTruss(selectedTruss.id, { profile: event.target.value as TrussProfile })} className={inputClass}>
                <option value="triangle">Triangular</option>
                <option value="square">Cuadrado</option>
              </select>
            </label>
          </div>
        </section>
      )}

      {selectedScenic && (
        <section>
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-[10px] font-semibold uppercase tracking-[0.18em] text-sky-400">
              Escenografía · {selectedScenic.name}
            </h2>
            <div className="flex gap-1">
              <button type="button" onClick={() => duplicateScenicElement(selectedScenic.id)} className="rounded border border-slate-700 px-1.5 py-0.5 text-[9px] text-slate-400">Duplicar</button>
              <button type="button" onClick={() => removeScenicElement(selectedScenic.id)} className="rounded border border-rose-500/30 px-1.5 py-0.5 text-[9px] text-rose-300">Eliminar</button>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-1.5 rounded border border-slate-800 bg-[#14171D] p-2">
            <label className={labelClass}>X (m)
              <input type="number" step="0.25" value={selectedScenic.position[0]} onChange={(event) => updateScenicElement(selectedScenic.id, { position: [Number(event.target.value), selectedScenic.position[1], selectedScenic.position[2]] })} className={inputClass} />
            </label>
            <label className={labelClass}>Z (m)
              <input type="number" step="0.25" value={selectedScenic.position[2]} onChange={(event) => updateScenicElement(selectedScenic.id, { position: [selectedScenic.position[0], selectedScenic.position[1], Number(event.target.value)] })} className={inputClass} />
            </label>
            <label className={labelClass}>Ancho
              <input type="number" min={0.1} step="0.1" value={selectedScenic.width} onChange={(event) => updateScenicElement(selectedScenic.id, { width: Math.max(0.1, Number(event.target.value)) })} className={inputClass} />
            </label>
            <label className={labelClass}>Alto
              <input type="number" min={0.1} step="0.1" value={selectedScenic.height} onChange={(event) => updateScenicElement(selectedScenic.id, { height: Math.max(0.1, Number(event.target.value)) })} className={inputClass} />
            </label>
            <label className={labelClass}>Profundidad
              <input type="number" min={0.1} step="0.1" value={selectedScenic.depth} onChange={(event) => updateScenicElement(selectedScenic.id, { depth: Math.max(0.1, Number(event.target.value)) })} className={inputClass} />
            </label>
            <label className={labelClass}>Rotación
              <input type="number" step="45" value={selectedScenic.rotationY} onChange={(event) => updateScenicElement(selectedScenic.id, { rotationY: Number(event.target.value) })} className={inputClass} />
            </label>
            {selectedScenic.kind === 'border' && (
              <label className={labelClass}>Altura Y
                <input type="number" min={0} step="0.25" value={selectedScenic.elevation ?? selectedScenic.height / 2} onChange={(event) => updateScenicElement(selectedScenic.id, { elevation: Math.max(0, Number(event.target.value)) })} className={inputClass} />
              </label>
            )}
          </div>
        </section>
      )}

      <section>
        <button
          type="button"
          onClick={() => setLibraryOpen((open) => !open)}
          className="mb-2 flex w-full items-center justify-between text-[10px] font-semibold uppercase tracking-[0.18em] text-sky-400"
        >
          <span>Biblioteca · perfiles</span>
          <span className="text-slate-500">{libraryOpen ? '▲' : '▼'}</span>
        </button>
        {libraryOpen && (
          <>
            <div className="grid grid-cols-2 gap-1.5">
          <input
            value={librarySearch}
            onChange={(event) => setLibrarySearch(event.target.value)}
            placeholder="Buscar modelo..."
            className={inputClass}
          />
          <select
            value={libraryManufacturer}
            onChange={(event) => setLibraryManufacturer(event.target.value)}
            className={inputClass}
          >
            <option value="all">Todos los fabricantes</option>
            {FIXTURE_MANUFACTURERS.map((item) => (
              <option key={item.id} value={item.id}>{item.name}</option>
            ))}
          </select>
          <select
            value={libraryCategory}
            onChange={(event) => setLibraryCategory(event.target.value as 'all' | FixtureCategory)}
            className={`${inputClass} col-span-2`}
          >
            <option value="all">Todas las categorías</option>
            {(['beam', 'spot', 'wash', 'hybrid', 'par', 'fresnel', 'cyc', 'pixel', 'strobe', 'blinder', 'followspot', 'theatre', 'effect'] as FixtureCategory[]).map((category) => (
              <option key={category} value={category}>{category}</option>
            ))}
          </select>
            </div>
        <div className="mt-2 flex max-h-36 flex-col gap-0.5 overflow-y-auto">
          {FIXTURE_LIBRARY.filter((entry) => {
            const query = librarySearch.trim().toLowerCase();
            const manufacturerMatch = libraryManufacturer === 'all' || entry.manufacturerId === libraryManufacturer;
            const categoryMatch = libraryCategory === 'all' || entry.category === libraryCategory;
            const searchMatch = !query ||
              entry.modelName.toLowerCase().includes(query) ||
              FIXTURE_MANUFACTURERS.find((item) => item.id === entry.manufacturerId)?.name.toLowerCase().includes(query);
            return manufacturerMatch && categoryMatch && searchMatch;
          }).map((entry) => {
            const manufacturer = FIXTURE_MANUFACTURERS.find((item) => item.id === entry.manufacturerId);
            return (
              <button
                key={entry.id}
                type="button"
                onClick={() => setLibraryEntryId(entry.id)}
                className={`rounded px-2 py-1.5 text-left transition ${
                  libraryEntryId === entry.id
                    ? 'bg-sky-500/20 text-sky-200 ring-1 ring-sky-500/40'
                    : 'text-slate-400 hover:bg-[#1A1E25]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="truncate font-mono text-[10px]">{manufacturer?.name} · {entry.modelName}</span>
                  <span className="ml-2 text-[9px] uppercase text-amber-400/80">{entry.verificationStatus}</span>
                </div>
                <div className="mt-0.5 text-[9px] text-slate-500">{entry.category} · {entry.revision ?? 'variante por verificar'}</div>
              </button>
            );
          })}
        </div>
        {(() => {
          const entry = FIXTURE_LIBRARY.find((item) => item.id === libraryEntryId);
          if (!entry) return null;
          const mode = createGenericFixtureMode(entry);
          const manufacturer = FIXTURE_MANUFACTURERS.find((item) => item.id === entry.manufacturerId);
          return (
            <div className="mt-2 rounded border border-amber-500/20 bg-amber-500/5 p-2">
              <div className="text-[10px] text-amber-200">
                {manufacturer?.name} · {entry.modelName}
              </div>
              <div className="mt-1 text-[9px] leading-relaxed text-slate-500">
                Perfil aproximado sin canales DMX oficiales. Pendiente GDTF/manual de la variante exacta.
              </div>
              <div className="mt-2 grid grid-cols-2 gap-1.5">
                <label className={labelClass}>Modo DMX
                  <input value={mode.modeName} readOnly className={inputClass} />
                </label>
                <label className={labelClass}>Universo
                  <input type="number" min={1} value={libraryUniverse} onChange={(event) => setLibraryUniverse(Math.max(1, Number(event.target.value)))} className={inputClass} />
                </label>
                <label className={labelClass}>Dirección
                  <input type="number" min={1} max={512} value={libraryAddress} onChange={(event) => setLibraryAddress(Math.max(1, Math.min(512, Number(event.target.value))))} className={inputClass} />
                </label>
                <button
                  onClick={() => {
                    const definitionId = `library-${entry.id}`;
                    const definition = createGenericFixtureDefinition(entry);
                    addFixtureDefinition(definitionId, definition);
                    addFixture({
                      ...createPatchEntry({
                        definitionId,
                        trussId: trussId || null,
                        offsetX,
                        mount,
                        fixtureModeId: mode.id,
                        label: `${manufacturer?.name ?? ''} ${entry.modelName}`,
                        existing: show.patch,
                      }),
                      universe: libraryUniverse,
                      dmxAddress: libraryAddress,
                      patchStatus: 'pending',
                    });
                  }}
                  className="self-end rounded bg-sky-500/20 px-2 py-1.5 text-[10px] font-medium text-sky-300 ring-1 ring-sky-500/40"
                >
                  + Añadir
                </button>
              </div>
            </div>
          );
        })()}
          </>
        )}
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
                <input
                  type="checkbox"
                  checked={active}
                  onChange={() => setSelection(
                    active
                      ? selection.filter((id) => id !== entry.id)
                      : [...selection, entry.id],
                  )}
                  onClick={(event) => event.stopPropagation()}
                  className="mr-1.5 accent-sky-400"
                  aria-label={`Seleccionar ${entry.label ?? entry.id}`}
                />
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
            <label className={labelClass}>Anclaje decorativo
              <select
                value={selectedEntry.parentScenicId ?? ''}
                onChange={(event) =>
                  updatePatchEntry(selectedEntry.id, {
                    parentScenicId: event.target.value || undefined,
                    parentOffset: event.target.value
                      ? (selectedEntry.parentOffset ?? [0, 0, 0])
                      : undefined,
                  })
                }
                className={inputClass}
              >
                <option value="">Ninguno</option>
                {(show.stage.scenicElements ?? []).map((element) => (
                  <option key={element.id} value={element.id}>
                    {element.label ?? element.name}
                  </option>
                ))}
              </select>
            </label>
            {selectedEntry.parentScenicId && (
              <label className={`${labelClass} col-span-2`}>
                Offset relativo al padre (X, Y, Z)
                <div className="mt-1 grid grid-cols-3 gap-1">
                  {[0, 1, 2].map((axis) => (
                    <input
                      key={axis}
                      type="number"
                      step="0.25"
                      value={selectedEntry.parentOffset?.[axis as 0 | 1 | 2] ?? 0}
                      onChange={(event) => {
                        const offset: [number, number, number] = [
                          selectedEntry.parentOffset?.[0] ?? 0,
                          selectedEntry.parentOffset?.[1] ?? 0,
                          selectedEntry.parentOffset?.[2] ?? 0,
                        ];
                        offset[axis as 0 | 1 | 2] = Number(event.target.value);
                        updatePatchEntry(selectedEntry.id, { parentOffset: offset });
                      }}
                      className={inputClass}
                    />
                  ))}
                </div>
              </label>
            )}
            {show.fixtureDefinitions[selectedEntry.definitionId]?.modes && (
              <label className={labelClass}>Modo DMX
                <select
                  value={selectedEntry.fixtureModeId ?? show.fixtureDefinitions[selectedEntry.definitionId]?.selectedModeId ?? ''}
                  onChange={(event) => updatePatchEntry(selectedEntry.id, { fixtureModeId: event.target.value })}
                  className={inputClass}
                >
                  {show.fixtureDefinitions[selectedEntry.definitionId]?.modes?.map((mode) => (
                    <option key={mode.id} value={mode.id}>
                      {mode.modeName} · {mode.dmxFootprint === 0 ? 'sin perfil oficial' : `${mode.dmxFootprint} canales`}
                    </option>
                  ))}
                </select>
              </label>
            )}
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
