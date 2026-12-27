import { describe, expect, it } from 'vitest';
import { useConsoleStore } from '../core/store';
import { DEFAULT_FIXTURE_STATE, type FxDefinition } from '../core/types';
import { evaluateWaveform, FxEngine } from '../sequencer/fxEngine';
import { CueSequencer } from '../sequencer/sequencer';
import { createDefaultShow } from '../core/serialization';
import { buildStage } from '../engine3d/stageBuilder';

describe('FX Engine', () => {
  it('evalúa las cuatro ondas en los puntos cardinales', () => {
    expect(evaluateWaveform('sine', 0)).toBeCloseTo(0);
    expect(evaluateWaveform('sine', 0.25)).toBeCloseTo(1);
    expect(evaluateWaveform('sine', 0.75)).toBeCloseTo(-1);
    expect(evaluateWaveform('cosine', 0)).toBeCloseTo(1);
    expect(evaluateWaveform('triangle', 0)).toBeCloseTo(-1);
    expect(evaluateWaveform('triangle', 0.5)).toBeCloseTo(1);
    expect(evaluateWaveform('pwm', 0.25)).toBe(1);
    expect(evaluateWaveform('pwm', 0.75)).toBe(0);
  });

  it('aplica desfase entre focos y modifica pan/tilt/color sin mutar la base', () => {
    const base = {
      a: { ...DEFAULT_FIXTURE_STATE, dimmer: 0.5, color: '#FF0000' },
      b: { ...DEFAULT_FIXTURE_STATE, dimmer: 0.5, color: '#FF0000' },
    };
    const fx: FxDefinition[] = [{
      id: 'fx', name: 'ola', waveform: 'sine', channel: 'pan',
      size: 40, speed: 1, speedUnit: 'hz', phase: 180, fixtureIds: [], enabled: true,
    }];
    const engine = new FxEngine();
    const out = engine.compute(base, fx, ['a', 'b'], 0.25);
    expect(out.a!.pan).toBeCloseTo(40);
    expect(out.b!.pan).toBeCloseTo(-40);
    expect(base.a!.pan).toBe(0);

    fx[0]!.channel = 'color';
    fx[0]!.size = 0.25;
    fx[0]!.phase = 0;
    const colored = engine.compute(base, fx, ['a'], 0.25);
    expect(colored.a!.color).not.toBe('#FF0000');
  });
});

describe('Secuenciador de cues', () => {
  it('interpola fade lineal y respeta delay', () => {
    const show = createDefaultShow();
    const sequencer = new CueSequencer(show);
    sequencer.sync(show, [], {}, show.cues[0]!.id); // fade 2s -> dimmer 0.9
    sequencer.tick(1, 1);
    expect(sequencer.tick(1, 2)['fix-01']!.dimmer).toBeCloseTo(0.9, 2);

    const delayedShow = createDefaultShow();
    delayedShow.cues = [{ ...delayedShow.cues[0]!, delay: 0.5, fadeTime: 1, curve: 'linear' }];
    const delayedSeq = new CueSequencer(delayedShow);
    delayedSeq.sync(delayedShow, [], {}, delayedShow.cues[0]!.id);
    delayedSeq.tick(0.3, 0.3);
    expect(delayedSeq.tick(0.2, 0.5)['fix-01']!.dimmer).toBe(0);
    delayedSeq.tick(1.0, 1.5);
    expect(delayedSeq.tick(0.1, 1.6)['fix-01']!.dimmer).toBeCloseTo(0.9, 2);
  });

  it('el programador se superpone solo a la selección y el snapshot lo conserva', () => {
    const show = createDefaultShow();
    const sequencer = new CueSequencer(show);
    sequencer.sync(show, ['fix-01'], { dimmer: 0.25 }, show.cues[0]!.id);
    sequencer.tick(3, 3);
    const snapshot = sequencer.getSnapshot();
    expect(snapshot['fix-01']!.dimmer).toBeCloseTo(0.25);
    expect(snapshot['fix-02']!.dimmer).toBeCloseTo(0.9);
  });

  it('conserva la edición de cada foco al cambiar la selección', () => {
    useConsoleStore.getState().resetShow();
    const store = useConsoleStore.getState();
    store.setSelection(['fix-01']);
    store.setProgrammer({ dimmer: 0.25, color: '#00FF88' });

    useConsoleStore.getState().setSelection(['fix-02']);
    expect(useConsoleStore.getState().programmer).toMatchObject({
      dimmer: 0.9,
      color: '#FF2FD0',
    });

    useConsoleStore.getState().setSelection(['fix-01']);
    expect(useConsoleStore.getState().programmer).toMatchObject({
      dimmer: 0.25,
      color: '#00FF88',
    });
  });

  it('aplica una edición común a todos los focos seleccionados', () => {
    useConsoleStore.getState().resetShow();
    const store = useConsoleStore.getState();
    store.setSelection(['fix-01', 'fix-02']);
    store.setProgrammer({ dimmer: 0.35, color: '#FFFF00' });

    const state = useConsoleStore.getState();
    const cue = state.show.cues.find((item) => item.id === state.activeCueId);
    expect(cue?.states['fix-01']).toMatchObject({ dimmer: 0.35, color: '#FFFF00' });
    expect(cue?.states['fix-02']).toMatchObject({ dimmer: 0.35, color: '#FFFF00' });
  });

  it('activa y desactiva Luz de Trabajo sin modificar la cue activa', () => {
    useConsoleStore.getState().resetShow();
    const activeCue = useConsoleStore.getState().activeCueId;
    useConsoleStore.getState().setWorkLightEnabled(true);
    expect(useConsoleStore.getState().workLightEnabled).toBe(true);
    expect(useConsoleStore.getState().activeCueId).toBe(activeCue);
    useConsoleStore.getState().setWorkLightEnabled(false);
    expect(useConsoleStore.getState().workLightEnabled).toBe(false);
  });

  it('avanza a la siguiente cue desde el método Go', () => {
    useConsoleStore.getState().resetShow();
    useConsoleStore.getState().setActiveCue('cue-1');
    useConsoleStore.getState().nextCue();
    expect(useConsoleStore.getState().activeCueId).toBe('cue-2');
  });

  it('selecciona y modifica un truss por su ID', () => {
    useConsoleStore.getState().resetShow();
    const revisionBefore = useConsoleStore.getState().stageRevision;
    const truss = useConsoleStore.getState().show.stage.trusses[0]!;
    useConsoleStore.getState().setTrussSelection(truss.id);
    expect(useConsoleStore.getState().trussSelection).toBe(truss.id);
    useConsoleStore.getState().updateTruss(truss.id, {
      position: [2, 7.5, -1],
      length: 13,
    });
    const updated = useConsoleStore.getState().show.stage.trusses[0]!;
    expect(updated.position).toEqual([2, 7.5, -1]);
    expect(updated.length).toBe(13);
    expect(useConsoleStore.getState().stageRevision).toBe(revisionBefore + 1);

    const assembly = buildStage(useConsoleStore.getState().show);
    assembly.syncTrusses([{
      ...truss,
      position: [2, 7.5, -1],
      length: 13,
    }]);
    const trussRoot = assembly.group.getObjectByName(truss.id);
    expect(trussRoot?.position.toArray()).toEqual([2, 7.5, -1]);
    assembly.dispose();
  });

  it('selecciona todos los focos mediante el preset All', () => {
    useConsoleStore.getState().resetShow();
    useConsoleStore.getState().selectByMode('all');
    const state = useConsoleStore.getState();
    expect(state.selection).toEqual(state.show.patch.map((entry) => entry.id));
  });

  it('muestra solo los atributos comunes al seleccionar varios focos', () => {
    useConsoleStore.getState().resetShow();
    const store = useConsoleStore.getState();
    store.setSelection(['fix-01']);
    store.setProgrammer({ dimmer: 0.2 });
    store.setSelection(['fix-01', 'fix-02']);
    expect(useConsoleStore.getState().programmer.dimmer).toBeUndefined();
  });

  it('guarda automáticamente las ediciones en la cue activa y las restaura al volver', () => {
    useConsoleStore.getState().resetShow();
    const store = useConsoleStore.getState();
    store.setActiveCue('cue-1');
    store.setSelection(['fix-01']);
    store.setProgrammer({ dimmer: 0, color: '#FFFFFF' });

    useConsoleStore.getState().setActiveCue('cue-2');
    useConsoleStore.getState().setActiveCue('cue-1');
    useConsoleStore.getState().setSelection(['fix-01']);

    const cue = useConsoleStore.getState().show.cues.find((item) => item.id === 'cue-1');
    expect(cue?.states['fix-01']).toMatchObject({ dimmer: 0, color: '#FFFFFF' });
    expect(useConsoleStore.getState().programmer).toMatchObject({ dimmer: 0, color: '#FFFFFF' });
  });

  it('aplica y graba ediciones independientes por fixture', () => {
    const show = createDefaultShow();
    const sequencer = new CueSequencer(show);
    sequencer.sync(
      show,
      ['fix-01'],
      { dimmer: 0.25 },
      show.cues[0]!.id,
      {
        'fix-01': { dimmer: 0.25, color: '#00FF88' },
        'fix-02': { dimmer: 0.6, pan: 45 },
      },
    );
    sequencer.tick(3, 3);
    const snapshot = sequencer.getSnapshot();
    expect(snapshot['fix-01']).toMatchObject({ dimmer: 0.25, color: '#00FF88' });
    expect(snapshot['fix-02']).toMatchObject({ dimmer: 0.6, pan: 45 });
  });

  it('soporta Undo/Redo al grabar y borrar cues', () => {
    useConsoleStore.getState().resetShow();
    const before = useConsoleStore.getState().show.cues.length;
    useConsoleStore.getState().addCue({
      id: 'test-cue', name: 'Test', number: 99, fadeTime: 1, delay: 0, curve: 'linear', states: {},
    });
    expect(useConsoleStore.getState().show.cues).toHaveLength(before + 1);
    useConsoleStore.getState().undo();
    expect(useConsoleStore.getState().show.cues).toHaveLength(before);
    useConsoleStore.getState().redo();
    expect(useConsoleStore.getState().show.cues).toHaveLength(before + 1);
  });
});
