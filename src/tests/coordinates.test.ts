import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { PatchEntry, Truss } from '../core/types';
import { calculateFixtureAim, CLAMP_DROP, resolveFixtureAnchor, TRUSS_RADIUS, trussSnapPoints, worldToPatchOffsets } from '../engine3d/coordinates';

const TRUSSES: Truss[] = [
  { id: 'front', position: [0, 6.5, 4], length: 12, rotation: [0, 0, 0] },
  { id: 'rotated', position: [1, 5, -2], length: 10, rotation: [0, 90, 0] },
];

const entry = (overrides: Partial<PatchEntry> = {}): PatchEntry => ({
  id: 'fix-01',
  definitionId: 'beam-230',
  trussId: 'front',
  offsetX: -4,
  universe: 1,
  dmxAddress: 1,
  mount: 'down',
  ...overrides,
});

describe('coordenadas y anclajes 3D', () => {
  it('sitúa un foco colgado bajo el truss en metros y con el suelo en Y=0', () => {
    const { position, mountEuler } = resolveFixtureAnchor(entry(), TRUSSES);
    expect(position.x).toBeCloseTo(-4);
    expect(position.y).toBeCloseTo(6.5 - TRUSS_RADIUS - CLAMP_DROP);
    expect(position.z).toBeCloseTo(4);
    expect(position.y).toBeGreaterThan(0);
    expect(mountEuler.x).toBe(0);
  });

  it('invierte el montaje hacia arriba correctamente', () => {
    const { position, mountEuler } = resolveFixtureAnchor(entry({ mount: 'up' }), TRUSSES);
    expect(position.y).toBeCloseTo(6.5 + TRUSS_RADIUS + CLAMP_DROP);
    expect(mountEuler.x).toBeCloseTo(Math.PI);
  });

  it('respeta la rotación del truss y round-trip mundo ↔ offsets', () => {
    const original = entry({ trussId: 'rotated', offsetX: 2.5, offsetY: -0.2, offsetZ: 0.35 });
    const { position } = resolveFixtureAnchor(original, TRUSSES);
    expect(position.z).toBeCloseTo(-4.5); // rotación Y 90°: X local -> -Z mundo

    const inverse = worldToPatchOffsets(position, original, TRUSSES);
    expect(inverse.offsetX).toBeCloseTo(original.offsetX);
    expect(inverse.offsetY).toBeCloseTo(original.offsetY ?? 0);
    expect(inverse.offsetZ).toBeCloseTo(original.offsetZ ?? 0);
  });

  it('round-trip también para focos montados en suelo', () => {
    const floorEntry = entry({ trussId: null, offsetX: 1.75, offsetY: 0.4, offsetZ: -2.25 });
    const { position } = resolveFixtureAnchor(floorEntry, TRUSSES);
    const inverse = worldToPatchOffsets(position, floorEntry, TRUSSES);
    expect(inverse.offsetX).toBeCloseTo(1.75);
    expect(inverse.offsetY).toBeCloseTo(0.4);
    expect(inverse.offsetZ).toBeCloseTo(-2.25);
  });

  it('genera snap points simétricos separados 0.5m en ambos planos del truss', () => {
    const points = trussSnapPoints(12);
    expect(points).toHaveLength(46);
    expect(points[0]).toEqual([-5.5, -TRUSS_RADIUS, 0]);
    expect(points.at(-1)).toEqual([5.5, TRUSS_RADIUS, 0]);
    expect(THREE.MathUtils.degToRad(90)).toBeCloseTo(Math.PI / 2);
  });

  it('convierte un punto mundial en pan y tilt para apuntar el emisor', () => {
    const emitter = new THREE.Vector3(0, 6, 4);
    const target = new THREE.Vector3(5, 0, 4);
    const aim = calculateFixtureAim(
      emitter,
      target,
      new THREE.Quaternion(),
      540,
      270,
    );
    expect(aim.pan).toBe(-90);
    expect(aim.tilt).toBeGreaterThan(0);

    const leftAim = calculateFixtureAim(
      emitter,
      new THREE.Vector3(-5, 0, 4),
      new THREE.Quaternion(),
      540,
      270,
    );
    expect(leftAim.pan).toBe(90);
  });
});
