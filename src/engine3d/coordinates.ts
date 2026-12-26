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

/** Inversa de resolveFixtureAnchor: convierte la posición mundial del clamp a offsets del patch. */
export function worldToPatchOffsets(
  world: THREE.Vector3,
  entry: PatchEntry,
  trusses: readonly Truss[],
): { offsetX: number; offsetY: number; offsetZ: number } {
  const mountUp = entry.mount === 'up';
  const baseVertical = mountUp ? TRUSS_RADIUS + CLAMP_DROP : -(TRUSS_RADIUS + CLAMP_DROP);
  const local = world.clone();

  if (entry.trussId) {
    const truss = trusses.find((t) => t.id === entry.trussId);
    if (truss) {
      local.sub(new THREE.Vector3(...truss.position));
      const inverse = new THREE.Euler(
        degToRad(truss.rotation[0]),
        degToRad(truss.rotation[1]),
        degToRad(truss.rotation[2]),
        'XYZ',
      );
      local.applyEuler(new THREE.Euler(-inverse.x, -inverse.y, -inverse.z, 'ZYX'));
    }
  } else {
    local.y -= 0.3;
  }
  return {
    offsetX: local.x,
    offsetY: local.y - baseVertical,
    offsetZ: local.z,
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

/** Calcula Pan/Tilt para apuntar el emisor de un foco a un punto mundial. */
export function calculateFixtureAim(
  emitterWorld: THREE.Vector3,
  targetWorld: THREE.Vector3,
  fixtureRootWorldQuaternion: THREE.Quaternion,
  panRange: number,
  tiltRange: number,
): { pan: number; tilt: number } {
  const direction = targetWorld.clone().sub(emitterWorld).normalize();
  const inverseRoot = fixtureRootWorldQuaternion.clone().invert();
  direction.applyQuaternion(inverseRoot);

  let pan = THREE.MathUtils.radToDeg(Math.atan2(-direction.x, -direction.z));
  pan = THREE.MathUtils.clamp(pan, -panRange / 2, panRange / 2);

  const panRadians = THREE.MathUtils.degToRad(pan);
  const sinPan = Math.sin(panRadians);
  const cosPan = Math.cos(panRadians);
  const zAfterPan = sinPan * direction.x + cosPan * direction.z;
  let tilt = THREE.MathUtils.radToDeg(Math.asin(THREE.MathUtils.clamp(-zAfterPan, -1, 1)));
  tilt = THREE.MathUtils.clamp(tilt, -tiltRange / 2, tiltRange / 2);

  return {
    pan: Math.round(pan),
    tilt: Math.round(tilt),
  };
}
