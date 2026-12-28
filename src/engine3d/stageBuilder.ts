import * as THREE from 'three';
import type { FlyBarScene, ScenicElement, ShowFile, Truss } from '../core/types';
import { degToRad, TRUSS_RADIUS, trussSnapPoints } from './coordinates';
import { disposeObject } from './dispose';

export interface StageAssembly {
  group: THREE.Group;
  setHelpersVisible: (grid: boolean, axes: boolean, snapPoints: boolean) => void;
  syncTrusses: (trusses: readonly Truss[]) => void;
  syncScenicElements: (elements: readonly ScenicElement[]) => void;
  setScenicGhost: (element: ScenicElement | null, valid: boolean) => void;
  setFlyBarScene: (scene: FlyBarScene | null, paused: boolean, emergencyStopped: boolean) => void;
  updateMachinery: (deltaTime: number) => void;
  dispose: () => void;
}

const UP = new THREE.Vector3(0, 1, 0);
const CHORD_RADIUS = 0.032;
const BRACE_RADIUS = 0.017;
const BAY_LENGTH = 0.5;

function chordRing(profile: Truss['profile']): THREE.Vector3[] {
  const r = TRUSS_RADIUS;
  if (profile === 'square') {
    return [
      new THREE.Vector3(0, r, -r),
      new THREE.Vector3(0, r, r),
      new THREE.Vector3(0, -r, r),
      new THREE.Vector3(0, -r, -r),
    ];
  }
  return [
    new THREE.Vector3(0, r, 0),
    new THREE.Vector3(0, -r * 0.5, -r * 0.866),
    new THREE.Vector3(0, -r * 0.5, r * 0.866),
  ];
}

function buildTruss(truss: Truss): { group: THREE.Group; snapMesh: THREE.InstancedMesh } {
  const group = new THREE.Group();
  group.name = truss.id;
  group.userData.trussId = truss.id;
  group.position.set(...truss.position);
  group.rotation.set(degToRad(truss.rotation[0]), degToRad(truss.rotation[1]), degToRad(truss.rotation[2]));

  const ring = chordRing(truss.profile);
  const half = truss.length / 2;
  const bays = Math.max(1, Math.round(truss.length / BAY_LENGTH));
  const baySize = truss.length / bays;

  const segments: Array<{ a: THREE.Vector3; b: THREE.Vector3; radius: number }> = [];
  // Largueros longitudinales
  for (const corner of ring) {
    segments.push({
      a: new THREE.Vector3(-half, corner.y, corner.z),
      b: new THREE.Vector3(half, corner.y, corner.z),
      radius: CHORD_RADIUS,
    });
  }
  // Diagonales y montantes por bahía
  for (let bay = 0; bay < bays; bay += 1) {
    const x0 = -half + bay * baySize;
    const x1 = x0 + baySize;
    for (let k = 0; k < ring.length; k += 1) {
      const c0 = ring[k]!;
      const c1 = ring[(k + 1) % ring.length]!;
      const flip = (bay + k) % 2 === 0;
      segments.push({
        a: new THREE.Vector3(flip ? x0 : x1, c0.y, c0.z),
        b: new THREE.Vector3(flip ? x1 : x0, c1.y, c1.z),
        radius: BRACE_RADIUS,
      });
      if (bay === 0 || bay === bays - 1) {
        segments.push({
          a: new THREE.Vector3(x0, c0.y, c0.z),
          b: new THREE.Vector3(x0, c1.y, c1.z),
          radius: BRACE_RADIUS,
        });
      }
    }
  }

  const geometry = new THREE.CylinderGeometry(1, 1, 1, 6);
  const material = new THREE.MeshStandardMaterial({
    color: 0xa8b0bc,
    metalness: 0.38,
    roughness: 0.48,
  });
  const mesh = new THREE.InstancedMesh(geometry, material, segments.length);
  mesh.castShadow = true;
  mesh.receiveShadow = true;

  const dir = new THREE.Vector3();
  const mid = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const scale = new THREE.Vector3();
  const matrix = new THREE.Matrix4();

  segments.forEach((segment, index) => {
    dir.subVectors(segment.b, segment.a);
    const length = dir.length();
    mid.addVectors(segment.a, segment.b).multiplyScalar(0.5);
    quat.setFromUnitVectors(UP, dir.normalize());
    scale.set(segment.radius, length, segment.radius);
    matrix.compose(mid, quat, scale);
    mesh.setMatrixAt(index, matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;
  group.add(mesh);

  // Snap points discretos (modo Construcción)
  const snapPoints = trussSnapPoints(truss.length);
  const snapGeometry = new THREE.SphereGeometry(0.045, 8, 6);
  const snapMaterial = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const snapMesh = new THREE.InstancedMesh(snapGeometry, snapMaterial, snapPoints.length);
  snapPoints.forEach((point, index) => {
    matrix.makeTranslation(point[0], point[1], point[2]);
    snapMesh.setMatrixAt(index, matrix);
  });
  snapMesh.instanceMatrix.needsUpdate = true;
  snapMesh.visible = false;
  group.add(snapMesh);

  return { group, snapMesh };
}

function scenicMaterial(element: ScenicElement, ghost = false): THREE.MeshStandardMaterial {
  const colors: Record<ScenicElement['material'], number> = {
    molton: 0x0a0a0c,
    cyclorama: 0xe8e8ec,
    wood: 0x8a6947,
    metal: 0x9aa2ae,
    matte: 0xc3c1b8,
  };
  return new THREE.MeshStandardMaterial({
    color: colors[element.material],
    roughness: element.material === 'metal' ? 0.3 : element.material === 'molton' ? 0.95 : 0.85,
    metalness: element.material === 'metal' ? 0.8 : 0,
    transparent: ghost,
    opacity: ghost ? 0.55 : 1,
    depthWrite: !ghost,
  });
}

function buildScenicElement(element: ScenicElement, ghost = false): THREE.Mesh {
  let geometry: THREE.BufferGeometry;
  if (element.kind === 'fly_bar') {
    geometry = new THREE.CylinderGeometry(0.035, 0.035, element.width, 10);
    geometry.rotateZ(Math.PI / 2);
  } else {
    geometry = new THREE.BoxGeometry(element.width, element.height, element.depth);
  }
  const mesh = new THREE.Mesh(geometry, scenicMaterial(element, ghost));
  mesh.name = element.id;
  mesh.userData.scenicId = element.id;
  mesh.userData.scenicSignature = JSON.stringify([
    element.width,
    element.height,
    element.depth,
    element.material,
    element.kind,
  ]);
  mesh.position.set(
    element.position[0],
    element.kind === 'riser'
      ? element.height / 2
      : element.kind === 'border'
        ? (element.elevation ?? element.height / 2) - element.height / 2
        : element.kind === 'fly_bar'
          ? (element.elevation ?? element.position[1])
          : element.height / 2,
    element.position[2],
  );
  mesh.rotation.y = degToRad(element.rotationY);
  mesh.castShadow = !ghost;
  mesh.receiveShadow = !ghost;
  return mesh;
}

/** Construye la caja escénica, bambalinas, tarimas, rejilla y todos los trusses. */
export function buildStage(show: ShowFile): StageAssembly {
  const { width, depth, height } = show.stage;
  const group = new THREE.Group();
  group.name = 'stage';

  const floorMaterial = new THREE.MeshStandardMaterial({
    color: 0x2d3440,
    roughness: 0.9,
    metalness: 0.02,
  });
  const deck = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), floorMaterial);
  deck.rotation.x = -Math.PI / 2;
  deck.position.y = 0;
  deck.receiveShadow = true;
  deck.castShadow = false;
  group.add(deck);

  // Base del tablado para dar volumen al borde de proscenio
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(width, 0.55, depth),
    new THREE.MeshStandardMaterial({ color: 0x171c24, roughness: 0.95 }),
  );
  plinth.position.y = -0.28;
  group.add(plinth);

  const trim = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.08, 0.1, 0.12),
    new THREE.MeshStandardMaterial({
      color: 0x525a68,
      roughness: 0.55,
      metalness: 0.25,
      emissive: 0x12161d,
    }),
  );
  trim.position.set(0, -0.02, depth / 2 + 0.04);
  group.add(trim);

  // Bambalinas laterales y telón de fondo
  const drapeMaterial = new THREE.MeshStandardMaterial({
    color: 0x202734,
    roughness: 1,
    metalness: 0,
    side: THREE.DoubleSide,
  });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(width, height), drapeMaterial);
  back.position.set(0, height / 2, -depth / 2);
  back.visible = show.stage.masking?.backdrop !== false || show.stage.masking?.cyclorama !== false;
  group.add(back);

  for (const side of [-1, 1] as const) {
    const wing = new THREE.Mesh(new THREE.PlaneGeometry(depth, height), drapeMaterial);
    wing.rotation.y = side * (Math.PI / 2);
    wing.position.set(side * (width / 2), height / 2, 0);
    wing.visible = show.stage.masking?.enabled === true &&
      (side < 0
        ? show.stage.masking?.leftLegs !== false
        : show.stage.masking?.rightLegs !== false);
    group.add(wing);
  }

  // Pliegues del telón de fondo (una sola llamada InstancedMesh)
  const pleatCount = Math.max(8, Math.round(width * 2));
  const pleatGeometry = new THREE.BoxGeometry(width / pleatCount * 0.35, height, 0.06);
  const pleatMaterial = new THREE.MeshStandardMaterial({ color: 0x2a3241, roughness: 1 });
  const pleats = new THREE.InstancedMesh(pleatGeometry, pleatMaterial, pleatCount);
  const matrix = new THREE.Matrix4();
  for (let i = 0; i < pleatCount; i += 1) {
    const x = -width / 2 + (i + 0.5) * (width / pleatCount);
    matrix.makeTranslation(x, height / 2, -depth / 2 + 0.05);
    pleats.setMatrixAt(i, matrix);
  }
  pleats.instanceMatrix.needsUpdate = true;
  pleats.visible = show.stage.masking?.backdrop !== false || show.stage.masking?.cyclorama !== false;
  group.add(pleats);

  const houseCurtain = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height * 0.72),
    drapeMaterial,
  );
  houseCurtain.position.set(0, height * 0.36, depth / 2 - 0.12);
  houseCurtain.visible = show.stage.masking?.enabled === true &&
    show.stage.masking?.houseCurtain !== false;
  group.add(houseCurtain);

  for (const z of [depth * 0.15, 0, -depth * 0.15]) {
    const border = new THREE.Mesh(
      new THREE.BoxGeometry(width * 0.92, 0.55, 0.08),
      drapeMaterial,
    );
    border.position.set(0, height - 0.8, z);
    border.visible = show.stage.masking?.enabled === true &&
      show.stage.masking?.borders !== false;
    group.add(border);
  }

  // Rejilla métrica y ejes de referencia
  const grid = new THREE.GridHelper(
    Math.max(width, depth),
    Math.max(width, depth),
    0x526175,
    0x323c4b,
  );
  grid.position.y = 0.008;
  group.add(grid);

  const axes = new THREE.AxesHelper(2);
  axes.position.y = 0.015;
  group.add(axes);

  const snapMeshes: THREE.InstancedMesh[] = [];
  const trussGroups = new Map<string, {
    group: THREE.Group;
    snapMesh: THREE.InstancedMesh;
    length: number;
    profile: Truss['profile'];
  }>();
  for (const truss of show.stage.trusses) {
    const built = buildTruss(truss);
    group.add(built.group);
    trussGroups.set(truss.id, {
      group: built.group,
      snapMesh: built.snapMesh,
      length: truss.length,
      profile: truss.profile ?? 'triangle',
    });
    snapMeshes.push(built.snapMesh);
  }

  const scenicMeshes = new Map<string, THREE.Mesh>();
  for (const element of show.stage.scenicElements ?? []) {
    const mesh = buildScenicElement(element);
    scenicMeshes.set(element.id, mesh);
    group.add(mesh);
  }
  let scenicGhost: THREE.Mesh | null = null;
  const machineryRuntimes = new Map<string, {
    current: number;
    target: number;
    elapsed: number;
    duration: number;
    easing: 'linear' | 's-curve';
  }>();
  let machineryPaused = false;
  let machineryEmergencyStopped = false;

  return {
    group,
    setHelpersVisible: (showGrid, showAxes, snapPoints) => {
      grid.visible = showGrid;
      axes.visible = showAxes;
      for (const mesh of snapMeshes) mesh.visible = snapPoints;
    },
    syncTrusses: (trusses) => {
      const activeIds = new Set(trusses.map((truss) => truss.id));
      for (const [id, runtime] of trussGroups) {
        if (!activeIds.has(id)) {
          runtime.group.parent?.remove(runtime.group);
          disposeObject(runtime.group);
          const snapIndex = snapMeshes.indexOf(runtime.snapMesh);
          if (snapIndex >= 0) snapMeshes.splice(snapIndex, 1);
          trussGroups.delete(id);
        }
      }
      for (const truss of trusses) {
        let runtime = trussGroups.get(truss.id);
        const profile = truss.profile ?? 'triangle';
        if (runtime && (runtime.length !== truss.length || runtime.profile !== profile)) {
          runtime.group.parent?.remove(runtime.group);
          disposeObject(runtime.group);
          const snapIndex = snapMeshes.indexOf(runtime.snapMesh);
          if (snapIndex >= 0) snapMeshes.splice(snapIndex, 1);
          const built = buildTruss(truss);
          group.add(built.group);
          runtime = {
            group: built.group,
            snapMesh: built.snapMesh,
            length: truss.length,
            profile,
          };
          trussGroups.set(truss.id, runtime);
          snapMeshes.push(built.snapMesh);
        }
        if (!runtime) {
          const built = buildTruss(truss);
          group.add(built.group);
          runtime = {
            group: built.group,
            snapMesh: built.snapMesh,
            length: truss.length,
            profile,
          };
          trussGroups.set(truss.id, runtime);
          snapMeshes.push(built.snapMesh);
        }
        if (runtime) {
          runtime.group.position.set(...truss.position);
          runtime.group.rotation.set(
            degToRad(truss.rotation[0]),
            degToRad(truss.rotation[1]),
            degToRad(truss.rotation[2]),
          );
        }
      }
    },
    syncScenicElements: (elements) => {
      const activeIds = new Set(elements.map((element) => element.id));
      for (const [id, mesh] of scenicMeshes) {
        if (!activeIds.has(id)) {
          mesh.parent?.remove(mesh);
          disposeObject(mesh);
          scenicMeshes.delete(id);
        }
      }
      for (const element of elements) {
        let mesh = scenicMeshes.get(element.id);
        const signature = JSON.stringify([
          element.width,
          element.height,
          element.depth,
          element.material,
          element.kind,
        ]);
        if (!mesh) {
          mesh = buildScenicElement(element);
          scenicMeshes.set(element.id, mesh);
          group.add(mesh);
        }
        if (mesh.userData.scenicSignature !== signature) {
          mesh.parent?.remove(mesh);
          disposeObject(mesh);
          mesh = buildScenicElement(element);
          mesh.userData.scenicSignature = signature;
          scenicMeshes.set(element.id, mesh);
          group.add(mesh);
        }
        mesh.position.set(
          element.position[0],
          element.kind === 'riser'
            ? element.height / 2
            : element.kind === 'border'
              ? (element.elevation ?? element.height / 2) - element.height / 2
              : element.kind === 'fly_bar'
                ? (element.elevation ?? element.position[1])
                : element.height / 2,
          element.position[2],
        );
        mesh.rotation.y = degToRad(element.rotationY);
      }
    },
    setScenicGhost: (element, valid) => {
      if (scenicGhost) {
        group.remove(scenicGhost);
        disposeObject(scenicGhost);
        scenicGhost = null;
      }
      if (!element) return;
      scenicGhost = buildScenicElement(element, true);
      const material = scenicGhost.material as THREE.MeshStandardMaterial;
      material.color.set(valid ? 0x38d9a9 : 0xf43f5e);
      group.add(scenicGhost);
    },
    setFlyBarScene: (scene, paused, emergencyStopped) => {
      machineryPaused = paused;
      machineryEmergencyStopped = emergencyStopped;
      machineryRuntimes.clear();
      if (!scene) return;
      for (const target of scene.targets) {
        const mesh = scenicMeshes.get(target.barId);
        if (!mesh) continue;
        machineryRuntimes.set(target.barId, {
          current: mesh.position.y,
          target: target.targetElevation,
          elapsed: 0,
          duration: Math.max(0, target.duration),
          easing: target.easing ?? 's-curve',
        });
      }
    },
    updateMachinery: (deltaTime) => {
      if (machineryPaused || machineryEmergencyStopped) return;
      for (const [barId, runtime] of machineryRuntimes) {
        runtime.elapsed += deltaTime;
        const t = runtime.duration <= 0
          ? 1
          : Math.min(1, runtime.elapsed / runtime.duration);
        const eased = runtime.easing === 's-curve'
          ? t * t * (3 - 2 * t)
          : t;
        const elevation = runtime.current + (runtime.target - runtime.current) * eased;
        const mesh = scenicMeshes.get(barId);
        if (!mesh) continue;
        const previousElevation = mesh.position.y;
        mesh.position.y = elevation;
        const deltaY = elevation - previousElevation;
        if (deltaY !== 0) {
          for (const [childId, childMesh] of scenicMeshes) {
            const childElement = show.stage.scenicElements?.find((element) => element.id === childId);
            if (childElement?.parentId === barId) childMesh.position.y += deltaY;
          }
        }
      }
    },
    dispose: () => disposeObject(group),
  };
}
