import { describe, expect, it } from 'vitest';
import {
  boxesOverlap,
  isInsideStage,
  resolvePlacement,
  snapToGrid,
  boxesOverlapObb,
  getObbCorners,
} from '../builder/snapEngine';
import { useConsoleStore } from '../core/store';

describe('motor de colocación del Constructor', () => {
  it('usa rejilla métrica y conserva contacto en el borde', () => {
    expect(snapToGrid(1.13, 0.5)).toBe(1);
    expect(snapToGrid(1.26, 0.5)).toBe(1.5);
  });

  it('calcula límites de escenario para piezas rotadas', () => {
    expect(isInsideStage(
      { x: 6.5, z: 0, width: 2, depth: 1, rotationY: 90 },
      14,
      10,
    )).toBe(true);
  });

  it('detecta solapes pero permite contacto por una cara', () => {
    const a = { x: 0, z: 0, width: 2, depth: 1 };
    expect(boxesOverlap(a, { x: 1.99, z: 0, width: 2, depth: 1 })).toBe(true);
    expect(boxesOverlap(a, { x: 2, z: 0, width: 2, depth: 1 })).toBe(false);
  });

  it('marca fuera de límites y evita colisiones', () => {
    const result = resolvePlacement(
      6.8,
      0,
      { x: 0, z: 0, width: 2, depth: 1 },
      0.5,
      14,
      10,
      [{ x: 0, z: 0, width: 2, depth: 1 }],
    );
    expect(result.valid).toBe(false);
  });

  it('usa OBB y esquinas reales para piezas rotadas', () => {
    const rotated = { x: 0, z: 0, width: 4, depth: 1, rotationY: 45 };
    expect(getObbCorners(rotated)).toHaveLength(4);
    expect(boxesOverlapObb(rotated, { x: 2.5, z: 2.5, width: 1, depth: 1 })).toBe(false);
  });

  it('añade, duplica y elimina elementos escénicos del show', () => {
    useConsoleStore.getState().resetShow();
    useConsoleStore.getState().addScenicElement({
      id: 'test-riser',
      kind: 'riser',
      name: 'Practicable de prueba',
      position: [1, 0, 1],
      rotationY: 0,
      width: 2,
      height: 0.4,
      depth: 1,
      material: 'wood',
      skirting: true,
    });
    expect(useConsoleStore.getState().show.stage.scenicElements).toHaveLength(1);
    useConsoleStore.getState().duplicateScenicElement('test-riser');
    expect(useConsoleStore.getState().show.stage.scenicElements).toHaveLength(2);
    const copyId = useConsoleStore.getState().scenicSelection;
    expect(copyId).toBeTruthy();
    useConsoleStore.getState().removeScenicElement(copyId!);
    expect(useConsoleStore.getState().show.stage.scenicElements).toHaveLength(1);
  });

  it('permite elevar una bambalina independientemente del suelo', () => {
    useConsoleStore.getState().resetShow();
    useConsoleStore.getState().addScenicElement({
      id: 'border-test',
      kind: 'border',
      name: 'Bambalina',
      position: [0, 0, 0],
      rotationY: 0,
      width: 4,
      height: 0.8,
      depth: 0.08,
      material: 'molton',
      elevation: 5.5,
    });
    const border = useConsoleStore.getState().show.stage.scenicElements?.[0];
    expect(border?.elevation).toBe(5.5);
  });
});
