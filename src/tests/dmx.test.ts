import { describe, expect, it } from 'vitest';
import { resolveFixtureState } from '../core/serialization';
import {
  DMX_CHANNELS_PER_FIXTURE,
  DMX_DIMMER,
  DMX_GREEN,
  DMX_PAN_COARSE,
  DMX_PAN_FINE,
  DMX_RED,
  DMX_STROBE,
  DMX_TILT_COARSE,
  DMX_TILT_FINE,
  DMX_BLUE,
} from '../core/types';
import { DmxBuffer, degreesToDmx16, dmx16ToDegrees, dmxToDimmer, dimmerToDmx, hexToRgb } from '../sequencer/dmx';
import { createDefaultShow } from '../core/serialization';

describe('conversión DMX', () => {
  it('no escribe canales DMX ficticios para perfiles genéricos sin modo oficial', () => {
    const show = createDefaultShow();
    show.fixtureDefinitions['generic-beam'] = {
      type: 'moving-head-beam',
      minBeamAngle: 2,
      maxBeamAngle: 8,
      panRange: 540,
      tiltRange: 270,
      hasColorWheel: true,
      hasDimmer: true,
      verificationStatus: 'generic',
      modes: [{
        id: 'generic',
        modeName: 'Generic / Sin perfil oficial',
        dmxFootprint: 0,
        channelDefinitions: [],
      }],
      selectedModeId: 'generic',
    };
    show.patch = [{
      id: 'generic-01',
      definitionId: 'generic-beam',
      trussId: null,
      offsetX: 0,
      universe: 3,
      dmxAddress: 1,
      fixtureModeId: 'generic',
      patchStatus: 'pending',
    }];
    const buffer = new DmxBuffer();
    buffer.write(show, {
      'generic-01': resolveFixtureState({ dimmer: 1, color: '#FFFFFF' }),
    });
    expect(buffer.getUniverse(3).every((value) => value === 0)).toBe(true);
  });
  it('round-trip exacto 16-bit en valores representativos de coarse/fine', () => {
    for (const coarse of [0, 37, 128, 200, 255]) {
      for (const fine of [0, 1, 127, 254, 255]) {
        const degrees = dmx16ToDegrees(coarse, fine, 540);
        expect(degreesToDmx16(degrees, 540)).toEqual([coarse, fine]);
      }
    }
  });

  it('mapa los extremos del rango de pan/tilt a 0x0000 y 0xFFFF', () => {
    expect(degreesToDmx16(-270, 540)).toEqual([0, 0]);
    expect(degreesToDmx16(270, 540)).toEqual([255, 255]);
    expect(dmx16ToDegrees(0, 0, 540)).toBe(-270);
    expect(dmx16ToDegrees(255, 255, 540)).toBe(270);
  });

  it('convierte dimmer 8-bit y color hexadecimal', () => {
    expect(dimmerToDmx(0)).toBe(0);
    expect(dimmerToDmx(1)).toBe(255);
    expect(dimmerToDmx(0.5)).toBe(128);
    expect(dmxToDimmer(128)).toBeCloseTo(0.502, 3);
    expect(hexToRgb('#00D5FF')).toEqual([0, 213, 255]);
    expect(hexToRgb('#FFF')).toEqual([255, 255, 255]);
  });

  it('escribe el layout de 10 canales por universo sin desbordar el buffer', () => {
    const show = createDefaultShow();
    show.patch = [
      { id: 'a', definitionId: 'beam-230', trussId: null, offsetX: 0, universe: 1, dmxAddress: 1 },
      { id: 'b', definitionId: 'beam-230', trussId: null, offsetX: 1, universe: 2, dmxAddress: 505 },
    ];
    const states = {
      a: resolveFixtureState({ dimmer: 0.5, pan: 0, tilt: -135, color: '#00D5FF', zoom: 60, strobe: 10 }),
      b: resolveFixtureState({ dimmer: 1 }),
    };
    const buffer = new DmxBuffer();
    buffer.write(show, states);

    const u1 = buffer.getUniverse(1);
    expect(u1).toHaveLength(512);
    expect(u1[DMX_DIMMER]).toBe(128);
    expect([u1[DMX_PAN_COARSE], u1[DMX_PAN_FINE]]).toEqual(degreesToDmx16(0, 540));
    expect([u1[DMX_TILT_COARSE], u1[DMX_TILT_FINE]]).toEqual([0, 0]);
    expect([u1[DMX_RED], u1[DMX_GREEN], u1[DMX_BLUE]]).toEqual([0, 213, 255]);
    expect(u1[DMX_STROBE]).toBeGreaterThan(0);

    // Dirección 505 + 10 canales excede 512: debe ignorarse sin lanzar error
    expect(buffer.getUniverse(2).every((v) => v === 0)).toBe(true);
    expect(DMX_CHANNELS_PER_FIXTURE).toBe(10);
  });
});
