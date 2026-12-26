import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { createDefaultShow } from '../core/serialization';
import { disposeObject } from '../engine3d/dispose';
import { buildStage } from '../engine3d/stageBuilder';
import type { FrameCallback, LxViewport } from '../engine3d/LxViewport';
import { FixtureManager } from '../fixtures/FixtureManager';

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

describe('gestión de memoria GPU', () => {
  it('disposeObject libera cada recurso una sola vez y respeta geometrías compartidas', () => {
    const shared = new THREE.BoxGeometry(1, 1, 1);
    shared.userData.shared = true;
    const unique = new THREE.BoxGeometry(2, 2, 2);
    const material = new THREE.MeshBasicMaterial();

    const sharedSpy = vi.spyOn(shared, 'dispose');
    const uniqueSpy = vi.spyOn(unique, 'dispose');
    const materialSpy = vi.spyOn(material, 'dispose');

    const group = new THREE.Group();
    group.add(new THREE.Mesh(shared, material));
    group.add(new THREE.Mesh(unique, material));
    group.add(new THREE.Mesh(shared, material));
    disposeObject(group);

    expect(uniqueSpy).toHaveBeenCalledTimes(1);
    expect(materialSpy).toHaveBeenCalledTimes(1);
    expect(sharedSpy).not.toHaveBeenCalled();
  });

  it('libera geometrías y materiales del escenario y de los trusses al desmontarlos', () => {
    const assembly = buildStage(createDefaultShow());
    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];
    assembly.group.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments) {
        geometries.push(obj.geometry);
        materials.push(...(Array.isArray(obj.material) ? obj.material : [obj.material]));
      }
    });
    expect(geometries.length).toBeGreaterThan(5);
    const geometrySpies = [...new Set(geometries)].map((g) => vi.spyOn(g, 'dispose'));
    const materialSpies = [...new Set(materials)].map((m) => vi.spyOn(m, 'dispose'));

    assembly.dispose();
    for (const spy of geometrySpies) expect(spy).toHaveBeenCalledTimes(1);
    for (const spy of materialSpies) expect(spy).toHaveBeenCalledTimes(1);
  });

  it('eliminar un foco libera sus geometrías/materiales sin romper los compartidos', () => {
    const { viewport, scene, fixtureRoot, callbacks } = createMockViewport();
    const show = createDefaultShow();
    show.patch = show.patch.slice(0, 2);
    const manager = new FixtureManager(viewport);
    manager.sync(show, ['fix-01'], true);
    expect(callbacks.size).toBe(1);

    const removed = fixtureRoot.children.find((child) => child.name === 'fix-02')!;
    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];
    removed.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        if (!obj.geometry.userData.shared) geometries.push(obj.geometry);
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        materials.push(...mats);
      }
    });
    expect(geometries.length).toBeGreaterThan(0);
    const spies = [
      ...geometries.map((g) => vi.spyOn(g, 'dispose')),
      ...materials.map((m) => vi.spyOn(m, 'dispose')),
    ];

    const kept = fixtureRoot.children.find((child) => child.name === 'fix-01')!;
    let sharedBeam: THREE.BufferGeometry | undefined;
    kept.traverse((obj) => {
      if (obj instanceof THREE.Mesh && obj.geometry.userData.shared) sharedBeam = obj.geometry;
    });
    expect(sharedBeam).toBeDefined();
    const sharedSpy = vi.spyOn(sharedBeam!, 'dispose');

    const poolBefore = scene.children.filter((child) => child instanceof THREE.Mesh).length;
    show.patch = show.patch.slice(0, 1);
    manager.sync(show, ['fix-01'], true);

    expect(fixtureRoot.children).toHaveLength(1);
    expect(scene.children.filter((child) => child instanceof THREE.Mesh).length).toBe(poolBefore - 1);
    for (const spy of spies) expect(spy).toHaveBeenCalledTimes(1);
    expect(sharedSpy).not.toHaveBeenCalled();

    callbacks.forEach((cb) => cb(1 / 60, 1 / 60));
    manager.dispose();
    expect(callbacks.size).toBe(0);
    expect(sharedSpy).toHaveBeenCalledTimes(1);
  });
});
