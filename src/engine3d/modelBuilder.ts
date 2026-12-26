import * as THREE from 'three';
import type { StageModel } from '../core/types';

/** Estatura de referencia sobre la que se definen las proporciones del maniquí (metros). */
export const REFERENCE_HEIGHT = 1.75;

export interface ModelAssets {
  geometries: THREE.BufferGeometry[];
  materials: THREE.Material[];
  dispose: () => void;
}

export interface ModelHierarchy {
  root: THREE.Group;
  scaleGroup: THREE.Group;
  selectionRing: THREE.Mesh;
}

/** Geometrías y materiales compartidos por todos los intérpretes del show. */
export function createModelAssets(): ModelAssets {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeometry = <T extends THREE.BufferGeometry>(geometry: T): T => {
    geometry.userData.shared = true;
    geometries.push(geometry);
    return geometry;
  };
  const trackMaterial = <T extends THREE.Material>(material: T): T => {
    materials.push(material);
    return material;
  };

  // Se crean una sola vez y se comparten entre todos los modelos
  trackGeometry(new THREE.CylinderGeometry(0.16, 0.13, 0.46, 10)); // torso
  trackGeometry(new THREE.CylinderGeometry(0.14, 0.16, 0.16, 10)); // caderas
  trackGeometry(new THREE.SphereGeometry(0.11, 12, 10)); // cabeza
  trackGeometry(new THREE.CylinderGeometry(0.045, 0.045, 0.08, 8)); // cuello
  trackGeometry(new THREE.CapsuleGeometry(0.052, 0.22, 4, 8)); // brazo superior
  trackGeometry(new THREE.CapsuleGeometry(0.042, 0.2, 4, 8)); // antebrazo
  trackGeometry(new THREE.SphereGeometry(0.042, 8, 6)); // mano / hombro
  trackGeometry(new THREE.CapsuleGeometry(0.075, 0.3, 4, 8)); // muslo
  trackGeometry(new THREE.CapsuleGeometry(0.055, 0.3, 4, 8)); // pierna
  trackGeometry(new THREE.BoxGeometry(0.095, 0.06, 0.22)); // pie
  trackGeometry(new THREE.RingGeometry(0.3, 0.36, 32)); // aro de selección

  trackMaterial(new THREE.MeshStandardMaterial({ color: 0x8b94a3, roughness: 0.85, metalness: 0.04 }));
  trackMaterial(new THREE.MeshStandardMaterial({ color: 0xb4bcc9, roughness: 0.8, metalness: 0.03 }));
  trackMaterial(new THREE.MeshStandardMaterial({ color: 0x4d5664, roughness: 0.9, metalness: 0.05 }));
  trackMaterial(new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide,
    depthWrite: false,
  }));

  return {
    geometries,
    materials,
    dispose: () => {
      for (const geometry of geometries) geometry.dispose();
      for (const material of materials) material.dispose();
    },
  };
}

/** Construye una silueta humana estilizada con el origen en la base de los pies. */
export function createModelHierarchy(model: StageModel, assets: ModelAssets): ModelHierarchy {
  const [bodyMat, skinMat, darkMat, ringMat] = assets.materials;
  const [
    torsoGeo, hipsGeo, headGeo, neckGeo, upperArmGeo, forearmGeo,
    jointGeo, thighGeo, shinGeo, footGeo, ringGeo,
  ] = assets.geometries;

  const root = new THREE.Group();
  root.name = model.id;
  root.userData.modelId = model.id;
  const scaleGroup = new THREE.Group();
  scaleGroup.scale.setScalar(model.height / REFERENCE_HEIGHT);
  root.add(scaleGroup);
  const body = scaleGroup;

  const addPart = (
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    x: number,
    y: number,
    z: number,
  ): THREE.Mesh => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    body.add(mesh);
    return mesh;
  };

  // Caderas y torso
  addPart(hipsGeo!, bodyMat!, 0, 0.9, 0);
  addPart(torsoGeo!, bodyMat!, 0, 1.21, 0);
  addPart(neckGeo!, skinMat!, 0, 1.47, 0);
  addPart(headGeo!, skinMat!, 0, 1.6, 0);

  // Brazos ligeramente abiertos
  for (const side of [-1, 1] as const) {
    addPart(jointGeo!, darkMat!, side * 0.21, 1.4, 0);
    addPart(upperArmGeo!, bodyMat!, side * 0.23, 1.22, 0);
    addPart(forearmGeo!, skinMat!, side * 0.25, 0.94, 0.02);
    addPart(jointGeo!, skinMat!, side * 0.25, 0.8, 0.03);
  }

  // Piernas y pies
  for (const side of [-1, 1] as const) {
    addPart(thighGeo!, bodyMat!, side * 0.095, 0.62, 0);
    addPart(shinGeo!, bodyMat!, side * 0.095, 0.28, 0);
    addPart(footGeo!, darkMat!, side * 0.095, 0.03, 0.06);
  }

  const selectionRing = new THREE.Mesh(ringGeo!, ringMat!);
  selectionRing.rotation.x = -Math.PI / 2;
  selectionRing.position.y = 0.012;
  selectionRing.visible = false;
  root.add(selectionRing);

  return { root, scaleGroup, selectionRing };
}
