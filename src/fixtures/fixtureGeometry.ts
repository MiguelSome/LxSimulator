import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { FixtureDefinition, FixtureType } from '../core/types';

export interface FixtureBodyParts {
  clampMesh: THREE.Mesh;
  yokeMesh: THREE.Mesh;
  headMesh: THREE.Mesh;
  lensMesh: THREE.Mesh;
  selectionRing: THREE.Mesh;
  /** Distancia desde el pivote de la cabeza hasta la lente a lo largo de -Y. */
  lensOffsetY: number;
}

const BODY_MATERIAL = () =>
  new THREE.MeshStandardMaterial({ color: 0x22262d, metalness: 0.65, roughness: 0.42 });
const CLAMP_MATERIAL = () =>
  new THREE.MeshStandardMaterial({ color: 0x7c838e, metalness: 0.85, roughness: 0.3 });

function clampGeometry(): THREE.BufferGeometry {
  const hook = new THREE.BoxGeometry(0.09, 0.2, 0.09);
  hook.translate(0, 0.02, 0);
  const bolt = new THREE.CylinderGeometry(0.025, 0.025, 0.11, 8);
  bolt.rotateZ(Math.PI / 2);
  bolt.translate(0, -0.09, 0);
  return mergeGeometries([hook, bolt])!;
}

function yokeGeometry(): THREE.BufferGeometry {
  const armL = new THREE.BoxGeometry(0.035, 0.34, 0.06);
  armL.translate(-0.135, -0.17, 0);
  const armR = new THREE.BoxGeometry(0.035, 0.34, 0.06);
  armR.translate(0.135, -0.17, 0);
  const base = new THREE.BoxGeometry(0.305, 0.04, 0.06);
  base.translate(0, -0.34, 0);
  return mergeGeometries([armL, armR, base])!;
}

function headGeometry(type: FixtureType): { geometry: THREE.BufferGeometry; lensOffsetY: number } {
  if (type === 'led-bar-blinder') {
    const bar = new THREE.BoxGeometry(0.92, 0.12, 0.13);
    return { geometry: bar, lensOffsetY: 0.068 };
  }
  if (type === 'moving-head-wash') {
    const housing = new THREE.BoxGeometry(0.32, 0.22, 0.24);
    return { geometry: housing, lensOffsetY: 0.115 };
  }
  const housing = new THREE.CylinderGeometry(0.105, 0.115, 0.26, 12);
  return { geometry: housing, lensOffsetY: 0.135 };
}

function lensGeometry(radius: number): THREE.BufferGeometry {
  const geometry = new THREE.CircleGeometry(radius, 20);
  geometry.rotateX(Math.PI / 2); // normal apunta hacia -Y
  return geometry;
}

/** Construye la jerarquía Clamp → Yoke (Pan) → Head (Tilt) → Lens/Emitter. */
export function createFixtureHierarchy(definition: FixtureDefinition): FixtureBodyParts {
  const bodyMaterial = BODY_MATERIAL();
  const clampMesh = new THREE.Mesh(clampGeometry(), CLAMP_MATERIAL());
  clampMesh.name = 'clamp';

  const yokeMesh = new THREE.Mesh(yokeGeometry(), bodyMaterial);
  yokeMesh.name = 'yoke';
  yokeMesh.position.y = -0.1;

  const { geometry: headGeo, lensOffsetY } = headGeometry(definition.type);
  const headMesh = new THREE.Mesh(headGeo, bodyMaterial);
  headMesh.name = 'head';
  headMesh.position.y = -0.34;

  const lensRadius = definition.type === 'led-bar-blinder' ? 0.34 : 0.082;
  const lensMesh = new THREE.Mesh(
    lensGeometry(definition.type === 'led-bar-blinder' ? 0.075 : lensRadius),
    new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }),
  );
  lensMesh.name = 'emitter';
  lensMesh.position.y = -lensOffsetY - 0.004;

  const selectionRing = new THREE.Mesh(
    new THREE.TorusGeometry(lensRadius + 0.035, 0.008, 6, 24),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, toneMapped: false }),
  );
  selectionRing.rotation.x = Math.PI / 2;
  selectionRing.position.y = -lensOffsetY - 0.006;
  selectionRing.visible = false;

  return { clampMesh, yokeMesh, headMesh, lensMesh, selectionRing, lensOffsetY };
}
