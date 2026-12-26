import {
  DMX_BLUE,
  DMX_CHANNELS_PER_FIXTURE,
  DMX_DIMMER,
  DMX_GREEN,
  DMX_PAN_COARSE,
  DMX_PAN_FINE,
  DMX_RED,
  DMX_STROBE,
  DMX_TILT_COARSE,
  DMX_TILT_FINE,
  DMX_ZOOM,
  type FixtureState,
  type ShowFile,
} from '../core/types';

export const DMX_UNIVERSE_SIZE = 512;

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/** Convierte ángulo en grados dentro de [-range/2, +range/2] a par 16-bit (coarse, fine). */
export function degreesToDmx16(degrees: number, range: number): [number, number] {
  const normalized = clamp((degrees + range / 2) / range, 0, 1);
  const value = Math.round(normalized * 65535);
  return [(value >> 8) & 0xff, value & 0xff];
}

/** Conversión inversa exacta del par 16-bit a grados. */
export function dmx16ToDegrees(coarse: number, fine: number, range: number): number {
  const value = (((coarse & 0xff) << 8) | (fine & 0xff)) & 0xffff;
  return (value / 65535) * range - range / 2;
}

export function dimmerToDmx(dimmer: number): number {
  return Math.round(clamp(dimmer, 0, 1) * 255);
}

export function dmxToDimmer(value: number): number {
  return clamp(value / 255, 0, 1);
}

export function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full = clean.length === 3
    ? clean.split('').map((c) => c + c).join('')
    : clean.padEnd(6, '0').slice(0, 6);
  const n = Number.parseInt(full, 16);
  if (!Number.isFinite(n)) return [0, 0, 0];
  return [(n >> 16) & 0xff, (n >> 8) & 0xff, n & 0xff];
}

/** Buffer DMX de 512 bytes por universo, listo para Art-Net/sACN por WebSocket. */
export class DmxBuffer {
  private readonly universes = new Map<number, Uint8Array>();

  getUniverse(universe: number): Uint8Array {
    let buffer = this.universes.get(universe);
    if (!buffer) {
      buffer = new Uint8Array(DMX_UNIVERSE_SIZE);
      this.universes.set(universe, buffer);
    }
    return buffer;
  }

  clear(): void {
    for (const buffer of this.universes.values()) buffer.fill(0);
  }

  write(show: ShowFile, states: Record<string, FixtureState>): void {
    this.clear();
    for (const entry of show.patch) {
      const state = states[entry.id];
      const definition = show.fixtureDefinitions[entry.definitionId];
      if (!state || !definition) continue;
      const selectedMode = entry.fixtureModeId
        ? definition.modes?.find((mode) => mode.id === entry.fixtureModeId)
        : definition.modes?.find((mode) => mode.id === definition.selectedModeId);
      if (selectedMode && selectedMode.dmxFootprint === 0) continue;
      const buffer = this.getUniverse(entry.universe);
      const start = entry.dmxAddress - 1;
      if (start < 0 || start + DMX_CHANNELS_PER_FIXTURE > DMX_UNIVERSE_SIZE) continue;

      const [rc, rf] = degreesToDmx16(state.pan, definition.panRange || 360);
      const [tc, tf] = degreesToDmx16(state.tilt, definition.tiltRange || 270);
      const [r, g, b] = hexToRgb(state.color);

      buffer[start + DMX_DIMMER] = dimmerToDmx(state.dimmer);
      buffer[start + DMX_PAN_COARSE] = rc;
      buffer[start + DMX_PAN_FINE] = rf;
      buffer[start + DMX_TILT_COARSE] = tc;
      buffer[start + DMX_TILT_FINE] = tf;
      buffer[start + DMX_ZOOM] = Math.round(clamp(state.zoom / 120, 0, 1) * 255);
      buffer[start + DMX_RED] = r;
      buffer[start + DMX_GREEN] = g;
      buffer[start + DMX_BLUE] = b;
      buffer[start + DMX_STROBE] = Math.round(clamp(state.strobe / 20, 0, 1) * 255);
    }
  }
}

export const dmxBuffer = new DmxBuffer();
