import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { FrameCallback, LxViewport } from '../engine3d/LxViewport';
import { FixtureManager } from '../fixtures/FixtureManager';
import { CueSequencer } from '../sequencer/sequencer';
import { createStressShow } from './stressScene';

function createMockViewport() {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x000000, 0.02);
  const fixtureRoot = new THREE.Group();
  scene.add(fixtureRoot);
  const callbacks = new Set<FrameCallback>();
  const viewport = {
    scene,
    fixtureRoot,
    addFrameCallback: (cb: FrameCallback) => {
      callbacks.add(cb);
      return () => callbacks.delete(cb);
    },
  } as unknown as LxViewport;
  return { viewport, scene, fixtureRoot, callbacks };
}

function countVisibleDrawCalls(scene: THREE.Scene): number {
  let count = 0;
  scene.traverse((obj) => {
    if ((obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments) && obj.visible) count += 1;
  });
  return count;
}

describe('benchmark de estrés: 64 cabezas móviles', () => {
  it('mantiene el coste CPU por frame por debajo de 16.6ms con Pan/Tilt y color simultáneos', () => {
    const show = createStressShow(64);
    expect(show.patch).toHaveLength(64);
    const sequencer = new CueSequencer(show);
    sequencer.sync(show, show.patch.map((p) => p.id), {}, show.cues[0]!.id);

    const frames = 600;
    const dt = 1 / 60;
    let total = 0;
    let max = 0;
    let firstPan = 0;
    let firstColor = '';

    for (let i = 0; i < frames; i += 1) {
      const start = performance.now();
      const states = sequencer.tick(dt, i * dt);
      const elapsed = performance.now() - start;
      total += elapsed;
      max = Math.max(max, elapsed);
      if (i === 120) {
        firstPan = states['stress-01']!.pan;
        firstColor = states['stress-01']!.color;
      }
    }

    const avg = total / frames;
    expect(avg).toBeLessThan(16.6);
    expect(max).toBeLessThan(16.6);
    expect(Number.isFinite(firstPan)).toBe(true);
    expect(firstColor).toMatch(/^#[0-9A-F]{6}$/);

    const states = sequencer.tick(dt, frames * dt);
    const pans = new Set(show.patch.map((p) => Math.round(states[p.id]!.pan)));
    expect(pans.size).toBeGreaterThan(10); // desfase FX activo entre focos
  });

  it('renderiza 64 focos con menos de 450 draw calls y sin atravesar el suelo', () => {
    const show = createStressShow(64);
    const { viewport, scene, fixtureRoot, callbacks } = createMockViewport();
    const sequencer = new CueSequencer(show);
    const manager = new FixtureManager(viewport);
    sequencer.sync(show, ['stress-01'], {}, show.cues[0]!.id);
    manager.sync(show, ['stress-01'], true);
    expect(fixtureRoot.children).toHaveLength(64);

    let states = sequencer.tick(1 / 60, 0);
    for (const cb of callbacks) cb(1 / 60, 0);
    const drawCalls = countVisibleDrawCalls(scene);
    expect(drawCalls).toBeLessThan(450);

    for (let i = 1; i < 90; i += 1) {
      states = sequencer.tick(1 / 60, i / 60);
      manager.setTargets(states, ['stress-01'], true);
      for (const cb of callbacks) cb(1 / 60, i / 60);
    }
    scene.updateMatrixWorld(true);

    const down = new THREE.Vector3(0, -1, 0);
    const origin = new THREE.Vector3();
    const quat = new THREE.Quaternion();
    const dir = new THREE.Vector3();
    for (const root of fixtureRoot.children) {
      expect(root.position.y).toBeGreaterThan(0);
      const emitter = root.getObjectByName('emitter')!;
      const head = root.getObjectByName('head')!;
      const beam = emitter.children.find((child) => child instanceof THREE.Mesh)!;
      emitter.getWorldPosition(origin);
      head.getWorldQuaternion(quat);
      dir.copy(down).applyQuaternion(quat);
      if (dir.y < -0.03) {
        const distanceToFloor = -origin.y / dir.y;
        expect(beam.scale.y).toBeLessThanOrEqual(Math.min(18, Math.max(0.2, distanceToFloor)) + 0.01);
      }
    }
    manager.dispose();
  });
});
