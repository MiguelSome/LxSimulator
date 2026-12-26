import { createDefaultShow } from '../core/serialization';
import type { Cue, ShowFile } from '../core/types';

/** Escena automatizada de estrés con N cabezas móviles activas y FX simultáneos. */
export function createStressShow(count = 64): ShowFile {
  const base = createDefaultShow();
  const trusses = [
    { id: 'truss-front', position: [0, 6.5, 4] as [number, number, number], length: 12, rotation: [0, 0, 0] as [number, number, number], profile: 'triangle' as const },
    { id: 'truss-mid', position: [0, 6.5, 0] as [number, number, number], length: 12, rotation: [0, 0, 0] as [number, number, number], profile: 'triangle' as const },
    { id: 'truss-rear', position: [0, 6.5, -4] as [number, number, number], length: 12, rotation: [0, 0, 0] as [number, number, number], profile: 'square' as const },
  ];

  const colors = ['#00D5FF', '#FF2FD0', '#FFC400', '#00FF88'];
  const patch = Array.from({ length: count }, (_, i) => {
    const perTruss = Math.ceil(count / trusses.length);
    const slot = Math.floor(i / trusses.length);
    return {
      id: `stress-${String(i + 1).padStart(2, '0')}`,
      definitionId: i % 4 === 0 ? 'wash-led' : 'beam-230',
      trussId: trusses[i % trusses.length]!.id,
      offsetX: -5.5 + (slot / Math.max(1, perTruss - 1)) * 11,
      universe: Math.floor(i / 50) + 1,
      dmxAddress: 1 + (i % 50) * 10,
      mount: 'down' as const,
      label: `FX ${String(i + 1).padStart(2, '0')}`,
    };
  });

  const states: Cue['states'] = {};
  patch.forEach((entry, i) => {
    states[entry.id] = {
      dimmer: 1,
      color: colors[i % colors.length],
      pan: -40 + (i % 16) * 5,
      tilt: 15 + (i % 8) * 5,
      zoom: i % 4 === 0 ? 36 : 6,
      strobe: 0,
    };
  });

  return {
    ...base,
    stage: { ...base.stage, trusses },
    patch,
    cues: [
      { id: 'stress-cue-1', name: 'Fullon', number: 1, fadeTime: 1, delay: 0, curve: 'linear', states },
      {
        id: 'stress-cue-2',
        name: 'Alterno',
        number: 2,
        fadeTime: 1,
        delay: 0,
        curve: 's-curve',
        states: Object.fromEntries(patch.map((entry, i) => [
          entry.id,
          { dimmer: i % 2 === 0 ? 1 : 0.4, color: colors[(i + 2) % colors.length], pan: 40 - (i % 16) * 5, tilt: 35 },
        ])),
      },
    ],
    fx: [
      { id: 'stress-fx-pan', name: 'Barrido', waveform: 'sine', channel: 'pan', size: 45, speed: 0.35, speedUnit: 'hz', phase: 15, fixtureIds: [], enabled: true },
      { id: 'stress-fx-tilt', name: 'Ola Tilt', waveform: 'triangle', channel: 'tilt', size: 12, speed: 0.25, speedUnit: 'hz', phase: 10, fixtureIds: [], enabled: true },
      { id: 'stress-fx-color', name: 'Hue', waveform: 'sine', channel: 'color', size: 0.25, speed: 0.2, speedUnit: 'hz', phase: 8, fixtureIds: [], enabled: true },
    ],
  };
}
