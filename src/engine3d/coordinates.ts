import * as THREE from 'three';
import type { PatchEntry, Truss, Vec3 } from '../core/types';

export const DEG2RAD = Math.PI / 180;
export const RAD2DEG = 180 / Math.PI;
export const TRUSS_RADIUS = 0.18;
export const CLAMP_DROP = 0.14;

export function degToRad(degrees: number): number {
  return degrees * DEG2RAD;
}

export function radToDeg(radians: number): number {
  return radians * RAD2DEG;
}

/** Posición del anclaje (clamp) de un aparato en el sistema de coordenadas del show. */
export function resolveFixtureAnchor(
  entry: PatchEntry,
  trusses: readonly Truss[],
): { position: THREE.Vector3; mountEuler: THREE.Euler } {
  const mountUp = entry.mount === 'up';
  const verticalOffset = (mountUp ? TRUSS_RADIUS + CLAMP_DROP : -(TRUSS_RADIUS + CLAMP_DROP)) +
    (entry.offsetY ?? 0);

  if (!entry.trussId) {
    return {
      position: new THREE.Vector3(entry.offsetX, verticalOffset + 0.3, entry.offsetZ ?? 0),
      mountEuler: new THREE.Euler(mountUp ? Math.PI : 0, 0, 0),
    };
  }

  const truss = trusses.find((t) => t.id === entry.trussId);
  if (!truss) {
    return {
      position: new THREE.Vector3(entry.offsetX, Math.max(0.2, verticalOffset), entry.offsetZ ?? 0),
      mountEuler: new THREE.Euler(mountUp ? Math.PI : 0, 0, 0),
    };
  }

  const local = new THREE.Vector3(entry.offsetX, verticalOffset, entry.offsetZ ?? 0);
  const euler = new THREE.Euler(
    degToRad(truss.rotation[0]),
    degToRad(truss.rotation[1]),
    degToRad(truss.rotation[2]),
    'XYZ',
  );
  local.applyEuler(euler).add(new THREE.Vector3(...truss.position));
  return {
    position: local,
    mountEuler: new THREE.Euler(euler.x + (mountUp ? Math.PI : 0), euler.y, euler.z, 'XYZ'),
  };
}

/** Puntos de enganche (snap points) a lo largo del tramo, en coordenadas locales del truss. */
export function trussSnapPoints(length: number, step = 0.5): Vec3[] {
  const points: Vec3[] = [];
  const start = -length / 2 + step;
  const end = length / 2 - step;
  for (let x = start; x <= end + 1e-6; x += step) {
    points.push([x, -TRUSS_RADIUS, 0]);
    points.push([x, TRUSS_RADIUS, 0]);
  }
  return points;
}
