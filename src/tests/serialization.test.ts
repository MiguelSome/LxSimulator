import { describe, expect, it } from 'vitest';
import { createDefaultShow, parseShowFile, serializeShowFile, ShowFileError } from '../core/serialization';

describe('serialización ShowFile', () => {
  it('round-trip conserva escenario, patch y cues exactamente', () => {
    const show = createDefaultShow();
    const restored = parseShowFile(serializeShowFile(show));
    expect(restored).toEqual(show);
  });

  it('restaura posiciones de trusses, offsets de patch, cues y atmósfera tras guardar/cargar', () => {
    const show = createDefaultShow();
    show.stage.trusses[0]!.position = [1.5, 7.25, 3.5];
    show.patch[0]!.offsetX = -3.75;
    show.patch[0]!.offsetY = -0.25;
    show.patch[0]!.offsetZ = 0.5;
    show.cues[0]!.states['fix-01'] = { dimmer: 0.7, pan: 42, tilt: 18, color: '#00FF88' };
    show.fx = [{
      id: 'fx-1', name: 'Ola', waveform: 'sine', channel: 'pan',
      size: 30, speed: 0.5, speedUnit: 'hz', phase: 20, fixtureIds: [], enabled: true,
    }];

    const restored = parseShowFile(serializeShowFile(show));
    expect(restored).toEqual(show);
    expect(restored.stage.trusses[0]!.position).toEqual([1.5, 7.25, 3.5]);
    expect(restored.patch[0]!.offsetX).toBe(-3.75);
    expect(restored.cues[0]!.states['fix-01']).toEqual({ dimmer: 0.7, pan: 42, tilt: 18, color: '#00FF88' });
  });

  it('rechaza un definitionId inexistente en el patch', () => {
    const show = createDefaultShow();
    show.patch[0]!.definitionId = 'inexistente';
    expect(() => parseShowFile(serializeShowFile(show))).toThrow(ShowFileError);
  });

  it('rechaza dimensiones de escenario no positivas', () => {
    const show = createDefaultShow();
    show.stage.width = 0;
    expect(() => parseShowFile(serializeShowFile(show))).toThrow(ShowFileError);
  });

  it('conserva la posición, altura y rotación de los intérpretes', () => {
    const show = createDefaultShow();
    show.models = [{
      id: 'actor-02',
      name: 'Intérprete lateral',
      position: [-2.5, 0, 1.25],
      height: 1.82,
      rotationY: 135,
    }];

    const restored = parseShowFile(serializeShowFile(show));
    expect(restored.models).toEqual(show.models);
  });

  it('conserva una definición de biblioteca genérica y su modo de patch', () => {
    const show = createDefaultShow();
    show.fixtureDefinitions['library-generic'] = {
      type: 'moving-head-beam',
      minBeamAngle: 2,
      maxBeamAngle: 8,
      panRange: 540,
      tiltRange: 270,
      hasColorWheel: true,
      hasDimmer: true,
      manufacturerId: 'claypaky',
      modelName: 'Sharpy',
      fixtureCategory: 'beam',
      opticalBehavior: 'beam',
      verificationStatus: 'generic',
      modes: [{
        id: 'generic',
        modeName: 'Generic / Sin perfil oficial',
        dmxFootprint: 0,
        channelDefinitions: [],
      }],
      selectedModeId: 'generic',
    };
    show.patch.push({
      id: 'library-01',
      definitionId: 'library-generic',
      trussId: null,
      offsetX: 0,
      universe: 2,
      dmxAddress: 1,
      fixtureModeId: 'generic',
      patchStatus: 'pending',
    });

    const restored = parseShowFile(serializeShowFile(show));
    expect(restored.fixtureDefinitions['library-generic']?.verificationStatus).toBe('generic');
    expect(restored.fixtureDefinitions['library-generic']?.modes?.[0]?.channelDefinitions).toEqual([]);
    expect(restored.patch.at(-1)?.fixtureModeId).toBe('generic');
  });

  it('conserva los elementos escénicos del Constructor tras guardar y cargar', () => {
    const show = createDefaultShow();
    show.stage.scenicElements = [{
      id: 'riser-test',
      kind: 'riser',
      name: 'Practicable de prueba',
      position: [1.5, 0, -2],
      rotationY: 45,
      width: 2,
      height: 0.4,
      depth: 1,
      material: 'wood',
      skirting: true,
    }];
    const restored = parseShowFile(serializeShowFile(show));
    expect(restored.stage.scenicElements).toEqual(show.stage.scenicElements);
  });

  it('rechaza una altura de intérprete fuera del rango válido', () => {
    const show = createDefaultShow();
    show.models = [{
      id: 'actor-invalid',
      name: 'Intérprete inválido',
      position: [0, 0, 0],
      height: 4,
    }];

    expect(() => parseShowFile(serializeShowFile(show))).toThrow(ShowFileError);
  });
});
