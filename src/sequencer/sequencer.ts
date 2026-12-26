import { resolveFixtureState } from '../core/serialization';
import {
  DEFAULT_FIXTURE_STATE,
  type Cue,
  type CueCurve,
  type FixtureState,
  type FixtureStatePatch,
  type ShowFile,
} from '../core/types';
import { dmxBuffer, hexToRgb } from './dmx';
import { FxEngine } from './fxEngine';

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function ease(t: number, curve: CueCurve): number {
  return curve === 's-curve' ? t * t * (3 - 2 * t) : t;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpColor(from: string, to: string, t: number): string {
  const [r1, g1, b1] = hexToRgb(from);
  const [r2, g2, b2] = hexToRgb(to);
  const byte = (a: number, b: number) =>
    Math.round(lerp(a, b, t)).toString(16).padStart(2, '0');
  return `#${byte(r1, r2)}${byte(g1, g2)}${byte(b1, b2)}`.toUpperCase();
}

function cueTargetStates(show: ShowFile, cue: Cue | undefined): Record<string, FixtureState> {
  const result: Record<string, FixtureState> = {};
  for (const entry of show.patch) {
    result[entry.id] = resolveFixtureState(cue?.states[entry.id] ?? {});
  }
  return result;
}

/** Reloj y motor de transiciones de cues, programador, FX y buffer DMX. */
export class CueSequencer {
  private show: ShowFile;
  private selection: string[] = [];
  private programmer: FixtureStatePatch = {};
  private fixtureProgrammer: Record<string, FixtureStatePatch> = {};
  private activeCueId: string | null = null;
  private baseStates: Record<string, FixtureState> = {};
  private fromStates: Record<string, FixtureState> = {};
  private toStates: Record<string, FixtureState> = {};
  private readonly preFx: Record<string, FixtureState> = {};
  private readonly fxEngine = new FxEngine();
  private transitionTime = 0;
  private delayRemaining = 0;
  private fadeTime = 0;
  private curve: CueCurve = 'linear';
  private transitioning = false;

  constructor(show: ShowFile) {
    this.show = show;
    this.toStates = cueTargetStates(show, undefined);
    for (const [id, state] of Object.entries(this.toStates)) {
      this.baseStates[id] = { ...state };
    }
  }

  sync(
    show: ShowFile,
    selection: readonly string[],
    programmer: FixtureStatePatch,
    activeCueId: string | null,
    fixtureProgrammer: Record<string, FixtureStatePatch> = {},
  ): void {
    const cueChanged = activeCueId !== this.activeCueId;
    const structureChanged = show.patch !== this.show.patch || show.cues !== this.show.cues;

    this.show = show;
    this.selection = [...selection];
    this.programmer = { ...programmer };
    this.fixtureProgrammer = { ...fixtureProgrammer };
    this.activeCueId = activeCueId;

    if (cueChanged) {
      const cue = activeCueId ? show.cues.find((c) => c.id === activeCueId) : undefined;
      this.fromStates = {};
      for (const [id, state] of Object.entries(this.baseStates)) {
        this.fromStates[id] = { ...state };
      }
      this.toStates = cueTargetStates(show, cue);
      this.fadeTime = cue ? Math.max(0, cue.fadeTime) : 0.3;
      this.delayRemaining = cue ? Math.max(0, cue.delay) : 0;
      this.curve = cue?.curve ?? 'linear';
      this.transitionTime = 0;
      this.transitioning = true;
      if (this.fadeTime === 0 && this.delayRemaining === 0) {
        this.baseStates = this.toStates;
        this.transitioning = false;
      }
    } else if (structureChanged) {
      this.toStates = cueTargetStates(
        show,
        activeCueId ? show.cues.find((c) => c.id === activeCueId) : undefined,
      );
      for (const [id, state] of Object.entries(this.toStates)) {
        if (!this.baseStates[id]) this.baseStates[id] = { ...state };
        else this.baseStates[id] = { ...state };
      }
      for (const id of Object.keys(this.baseStates)) {
        if (!this.toStates[id]) delete this.baseStates[id];
      }
    }
  }

  /** Avanza el reloj del secuenciador y devuelve los estados finales para el motor 3D. */
  tick(deltaTime: number, elapsedTime: number): Record<string, FixtureState> {
    if (this.transitioning) {
      if (this.delayRemaining > 0) {
        this.delayRemaining -= deltaTime;
      } else {
        this.transitionTime += deltaTime;
        const t = this.fadeTime <= 0
          ? 1
          : clamp(this.transitionTime / this.fadeTime, 0, 1);
        const eased = ease(t, this.curve);
        for (const [id, to] of Object.entries(this.toStates)) {
          const from = this.fromStates[id] ?? DEFAULT_FIXTURE_STATE;
          const current = this.baseStates[id] ?? { ...to };
          current.dimmer = lerp(from.dimmer, to.dimmer, eased);
          current.pan = lerp(from.pan, to.pan, eased);
          current.tilt = lerp(from.tilt, to.tilt, eased);
          current.zoom = lerp(from.zoom, to.zoom, eased);
          current.strobe = lerp(from.strobe, to.strobe, eased);
          current.color = lerpColor(from.color, to.color, eased);
          if (to.gobo !== undefined) current.gobo = lerp(from.gobo ?? 0, to.gobo, eased);
          if (to.goboRotation !== undefined) current.goboRotation = lerp(from.goboRotation ?? 0, to.goboRotation, eased);
          if (to.prism !== undefined) current.prism = lerp(from.prism ?? 0, to.prism, eased);
          if (to.prismRotation !== undefined) current.prismRotation = lerp(from.prismRotation ?? 0, to.prismRotation, eased);
          if (to.frost !== undefined) current.frost = lerp(from.frost ?? 0, to.frost, eased);
          if (to.focus !== undefined) current.focus = lerp(from.focus ?? 1, to.focus, eased);
          if (to.iris !== undefined) current.iris = lerp(from.iris ?? 1, to.iris, eased);
          if (to.shutter !== undefined) current.shutter = lerp(from.shutter ?? 1, to.shutter, eased);
          this.baseStates[id] = current;
        }
        if (t >= 1) {
          this.transitioning = false;
        }
      }
    }

    const selected = new Set(this.selection);
    for (const [id, state] of Object.entries(this.baseStates)) {
      let pre = this.preFx[id];
      if (!pre) {
        pre = { ...state };
        this.preFx[id] = pre;
      } else {
        Object.assign(pre, state);
      }
      if (selected.has(id)) {
        Object.assign(pre, this.fixtureProgrammer[id] ?? this.programmer);
      }
    }
    for (const id of Object.keys(this.preFx)) {
      if (!this.baseStates[id]) delete this.preFx[id];
    }

    const finalStates = this.fxEngine.compute(
      this.preFx,
      this.show.fx ?? [],
      this.selection,
      elapsedTime,
    );
    dmxBuffer.write(this.show, finalStates);
    return finalStates;
  }

  /** Instantánea sin FX para grabar un cue fiel a la intención del programador. */
  getSnapshot(): Record<string, FixtureState> {
    const selected = new Set(this.selection);
    const snapshot: Record<string, FixtureState> = {};
    for (const [id, state] of Object.entries(this.baseStates)) {
      const patch = selected.has(id)
        ? (this.fixtureProgrammer[id] ?? this.programmer)
        : (this.fixtureProgrammer[id] ?? {});
      snapshot[id] = { ...state, ...patch };
    }
    return snapshot;
  }
}
