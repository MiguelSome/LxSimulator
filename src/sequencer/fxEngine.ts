import { DEFAULT_FIXTURE_STATE, type FixtureState, type FxDefinition, type FxWaveform } from '../core/types';
import { hexToRgb } from './dmx';

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/** Ondas normalizadas en [-1, 1]; PWM conmuta entre 0 y 1. */
export function evaluateWaveform(waveform: FxWaveform, cycles: number): number {
  const phase = cycles - Math.floor(cycles); // 0..1
  switch (waveform) {
    case 'sine':
      return Math.sin(phase * Math.PI * 2);
    case 'cosine':
      return Math.cos(phase * Math.PI * 2);
    case 'triangle':
      return phase < 0.5 ? -1 + phase * 4 : 3 - phase * 4;
    case 'pwm':
      return phase < 0.5 ? 1 : 0;
  }
}

function rgbToHex(r: number, g: number, b: number): string {
  const toByte = (v: number) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0');
  return `#${toByte(r)}${toByte(g)}${toByte(b)}`.toUpperCase();
}

/** Desplaza el tono de un color #RRGGBB sin dependencias externas. */
export function shiftHue(hex: string, degrees: number): string {
  const [r0, g0, b0] = hexToRgb(hex);
  const r = r0 / 255;
  const g = g0 / 255;
  const b = b0 / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  let h = 0;
  if (delta > 0) {
    if (max === r) h = ((g - b) / delta) % 6;
    else if (max === g) h = (b - r) / delta + 2;
    else h = (r - g) / delta + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  const l = (max + min) / 2;
  const s = delta === 0 ? 0 : delta / (1 - Math.abs(2 * l - 1));
  h = (h + degrees + 360) % 360;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let rp = 0;
  let gp = 0;
  let bp = 0;
  if (h < 60) [rp, gp, bp] = [c, x, 0];
  else if (h < 120) [rp, gp, bp] = [x, c, 0];
  else if (h < 180) [rp, gp, bp] = [0, c, x];
  else if (h < 240) [rp, gp, bp] = [0, x, c];
  else if (h < 300) [rp, gp, bp] = [x, 0, c];
  else [rp, gp, bp] = [c, 0, x];
  return rgbToHex((rp + m) * 255, (gp + m) * 255, (bp + m) * 255);
}

/** Motor de efectos: reutiliza objetos para no generar basura en el bucle a 60 FPS. */
export class FxEngine {
  private readonly cache: Record<string, FixtureState> = {};

  compute(
    base: Record<string, FixtureState>,
    fxList: readonly FxDefinition[],
    selection: readonly string[],
    time: number,
  ): Record<string, FixtureState> {
    for (const [id, state] of Object.entries(base)) {
      let cached = this.cache[id];
      if (!cached) {
        cached = { ...DEFAULT_FIXTURE_STATE };
        this.cache[id] = cached;
      }
      Object.assign(cached, state);
    }
    for (const id of Object.keys(this.cache)) {
      if (!base[id]) delete this.cache[id];
    }

    for (const fx of fxList) {
      if (!fx.enabled) continue;
      const targets = fx.fixtureIds.length > 0 ? fx.fixtureIds : selection;
      targets.forEach((id, index) => {
        const state = this.cache[id];
        if (!state) return;
        const hz = fx.speedUnit === 'bpm' ? fx.speed / 60 : fx.speed;
        const wave = evaluateWaveform(fx.waveform, time * hz + (fx.phase / 360) * index);
        switch (fx.channel) {
          case 'dimmer':
            state.dimmer = clamp(
              fx.waveform === 'pwm' ? state.dimmer * wave : state.dimmer + wave * fx.size,
              0,
              1,
            );
            break;
          case 'pan':
            state.pan += wave * fx.size;
            break;
          case 'tilt':
            state.tilt += wave * fx.size;
            break;
          case 'zoom':
            state.zoom = clamp(state.zoom + wave * fx.size, 1, 120);
            break;
          case 'color':
            state.color = shiftHue(state.color, wave * fx.size * 360);
            break;
        }
      });
    }
    return this.cache;
  }
}
