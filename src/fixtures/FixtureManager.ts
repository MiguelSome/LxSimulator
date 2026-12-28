import * as THREE from 'three';
import { resolveFixtureState } from '../core/serialization';
import {
  DEFAULT_FIXTURE_STATE,
  type FixtureDefinition,
  type FixtureState,
  type PatchEntry,
  type ShowFile,
} from '../core/types';
import { calculateFixtureAim, resolveFixtureAnchor } from '../engine3d/coordinates';
import { disposeObject } from '../engine3d/dispose';
import type { LxViewport } from '../engine3d/LxViewport';
import { createBeamMaterial, createPoolMaterial, createUnitBeamGeometry } from './beamShader';
import { createFixtureHierarchy } from './fixtureGeometry';

interface FixtureRuntime {
  id: string;
  entry: PatchEntry;
  definition: FixtureDefinition;
  root: THREE.Group;
  yoke: THREE.Group;
  head: THREE.Group;
  emitter: THREE.Group;
  beamMesh: THREE.Mesh;
  beamMaterial: THREE.ShaderMaterial;
  poolMesh: THREE.Mesh;
  poolMaterial: THREE.ShaderMaterial;
  lensMaterial: THREE.MeshBasicMaterial;
  selectionRing: THREE.Mesh;
  current: FixtureState;
  currentColor: THREE.Color;
  target: FixtureState;
  targetColorHex: string;
  beamLength: number;
}

const _origin = new THREE.Vector3();
const _direction = new THREE.Vector3();
const _quaternion = new THREE.Quaternion();
const _down = new THREE.Vector3(0, -1, 0);
const _color = new THREE.Color();

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function smoothFactor(deltaTime: number, speed: number): number {
  return 1 - Math.exp(-deltaTime * speed);
}

function beamOptionsFor(definition: FixtureDefinition): {
  fresnelPower: number;
  softness: number;
  gain: number;
} {
  switch (definition.type) {
    case 'moving-head-wash':
      return { fresnelPower: 1.4, softness: 0.95, gain: 0.7 };
    case 'led-bar-blinder':
      return { fresnelPower: 1.1, softness: 0.8, gain: 0.85 };
    case 'moving-head-spot':
      return { fresnelPower: 2.2, softness: 0.55, gain: 1.1 };
    case 'moving-head-hybrid':
      return { fresnelPower: 2.0, softness: 0.55, gain: 1.25 };
    case 'par':
    case 'fresnel':
    case 'cyc':
      return { fresnelPower: 1.2, softness: 0.95, gain: 0.75 };
    case 'pixel-bar':
      return { fresnelPower: 1.1, softness: 0.75, gain: 0.9 };
    case 'strobe':
    case 'blinder':
      return { fresnelPower: 1.0, softness: 0.95, gain: 1.4 };
    case 'followspot':
    case 'theatre':
      return { fresnelPower: 1.8, softness: 0.7, gain: 1.0 };
    case 'effect':
      return { fresnelPower: 1.0, softness: 0.9, gain: 0.5 };
    case 'moving-head-beam':
    default:
      return { fresnelPower: 2.8, softness: 0.35, gain: 1.55 };
  }
}

/** Gestiona el ciclo de vida y la interpolación física de todas las luminarias. */
export class FixtureManager {
  private readonly viewport: LxViewport;
  private readonly runtimes = new Map<string, FixtureRuntime>();
  private readonly sharedBeamGeometry: THREE.CylinderGeometry;
  private readonly sharedPoolGeometry: THREE.PlaneGeometry;
  private readonly removeFrameCallback: () => void;
  private hazeDensity = 0.35;
  private workLightEnabled = false;

  constructor(viewport: LxViewport) {
    this.viewport = viewport;
    this.sharedBeamGeometry = createUnitBeamGeometry();
    this.sharedBeamGeometry.userData.shared = true;
    this.sharedPoolGeometry = new THREE.PlaneGeometry(2, 2);
    this.sharedPoolGeometry.rotateX(-Math.PI / 2);
    this.sharedPoolGeometry.userData.shared = true;
    this.removeFrameCallback = viewport.addFrameCallback((dt, elapsed) => this.update(dt, elapsed));
  }

  /** Sincroniza altas/bajas, anclajes y atmósfera (solo cuando cambia el show). */
  sync(show: ShowFile, selection: readonly string[], ringsVisible: boolean): void {
    this.hazeDensity = show.atmosphere?.hazeDensity ?? 0.35;
    const activeIds = new Set(show.patch.map((entry) => entry.id));

    for (const [id, runtime] of this.runtimes) {
      if (!activeIds.has(id)) {
        this.removeRuntime(runtime);
        this.runtimes.delete(id);
      }
    }

    const selected = new Set(selection);
    for (const entry of show.patch) {
      const definition = show.fixtureDefinitions[entry.definitionId];
      if (!definition) continue;
      let runtime = this.runtimes.get(entry.id);
      if (runtime && runtime.definition !== definition) {
        this.removeRuntime(runtime);
        this.runtimes.delete(entry.id);
        runtime = undefined;
      }
      if (!runtime) {
        runtime = this.createRuntime(entry, definition);
        this.runtimes.set(entry.id, runtime);
      }

      this.updateAnchor(runtime, entry, show);
      runtime.selectionRing.visible = ringsVisible && selected.has(entry.id);
    }
  }

  /** Actualiza únicamente los valores objetivo del frame (sin difusión ni allocate). */
  setTargets(
    targetStates: Record<string, FixtureState>,
    selection: readonly string[],
    ringsVisible: boolean,
  ): void {
    const selected = new Set(selection);
    for (const [id, runtime] of this.runtimes) {
      runtime.target = targetStates[id] ?? resolveFixtureState({});
      runtime.targetColorHex = runtime.target.color.toUpperCase();
      runtime.selectionRing.visible = ringsVisible && selected.has(id);
    }
  }

  setWorkLightMode(enabled: boolean): void {
    this.workLightEnabled = enabled;
  }

  private removeRuntime(runtime: FixtureRuntime): void {
    this.viewport.fixtureRoot.remove(runtime.root);
    this.viewport.scene.remove(runtime.poolMesh);
    disposeObject(runtime.root);
    disposeObject(runtime.poolMesh);
  }

  private createRuntime(entry: PatchEntry, definition: FixtureDefinition): FixtureRuntime {
    const root = new THREE.Group();
    root.name = entry.id;
    root.userData.fixtureId = entry.id;
    const yoke = new THREE.Group();
    yoke.name = 'yoke';
    const head = new THREE.Group();
    head.name = 'head';
    const emitter = new THREE.Group();
    emitter.name = 'emitter';

    const parts = createFixtureHierarchy(definition);
    root.add(parts.clampMesh, yoke);
    yoke.add(parts.yokeMesh, head);
    head.add(parts.headMesh, parts.lensMesh, parts.selectionRing, emitter);
    emitter.position.y = -parts.lensOffsetY - 0.01;

    const options = beamOptionsFor(definition);
    const beamMaterial = createBeamMaterial(options);
    const beamMesh = new THREE.Mesh(this.sharedBeamGeometry, beamMaterial);
    beamMesh.frustumCulled = false;
    emitter.add(beamMesh);

    const poolMaterial = createPoolMaterial();
    const poolMesh = new THREE.Mesh(this.sharedPoolGeometry, poolMaterial);
    poolMesh.frustumCulled = false;
    poolMesh.visible = false;
    this.viewport.scene.add(poolMesh);

    this.viewport.fixtureRoot.add(root);

    return {
      id: entry.id,
      entry,
      definition,
      root,
      yoke,
      head,
      emitter,
      beamMesh,
      beamMaterial,
      poolMesh,
      poolMaterial,
      lensMaterial: parts.lensMesh.material as THREE.MeshBasicMaterial,
      selectionRing: parts.selectionRing,
      current: { ...DEFAULT_FIXTURE_STATE },
      currentColor: new THREE.Color(DEFAULT_FIXTURE_STATE.color),
      target: { ...DEFAULT_FIXTURE_STATE },
      targetColorHex: DEFAULT_FIXTURE_STATE.color,
      beamLength: 6,
    };
  }

  private updateAnchor(runtime: FixtureRuntime, entry: PatchEntry, show: ShowFile): void {
    runtime.entry = entry;
    const { position, mountEuler } = resolveFixtureAnchor(entry, show.stage.trusses);
    if (entry.parentScenicId) {
      const parent = (show.stage.scenicElements ?? []).find(
        (element) => element.id === entry.parentScenicId,
      );
      if (parent) {
        position.set(
          parent.position[0] + (entry.parentOffset?.[0] ?? 0),
          parent.position[1] + (entry.parentOffset?.[1] ?? 0),
          parent.position[2] + (entry.parentOffset?.[2] ?? 0),
        );
      }
    }
    runtime.root.position.copy(position);
    runtime.root.rotation.copy(mountEuler);
  }

  private update(deltaTime: number, elapsedTime: number): void {
    const fogDensity = this.viewport.scene.fog instanceof THREE.FogExp2
      ? this.viewport.scene.fog.density
      : 0.02;
    const halfPan = (runtime: FixtureRuntime) => runtime.definition.panRange / 2;
    const halfTilt = (runtime: FixtureRuntime) => runtime.definition.tiltRange / 2;
    const kMotor = smoothFactor(deltaTime, 7);
    const kDimmer = smoothFactor(deltaTime, 12);
    const kColor = smoothFactor(deltaTime, 10);

    for (const runtime of this.runtimes.values()) {
      const { current, target } = runtime;
      current.pan += (clamp(target.pan, -halfPan(runtime), halfPan(runtime)) - current.pan) * kMotor;
      current.tilt += (clamp(target.tilt, -halfTilt(runtime), halfTilt(runtime)) - current.tilt) * kMotor;
      current.zoom += (target.zoom - current.zoom) * kMotor;
      current.dimmer += (target.dimmer - current.dimmer) * kDimmer;
      current.strobe = target.strobe;

      _color.set(runtime.targetColorHex);
      runtime.currentColor.lerp(_color, kColor);

      runtime.yoke.rotation.y = THREE.MathUtils.degToRad(current.pan);
      runtime.head.rotation.x = THREE.MathUtils.degToRad(current.tilt);

      const strobe = current.strobe > 0
        ? (Math.sin(elapsedTime * current.strobe * Math.PI * 2) > 0 ? 1 : 0.02)
        : 1;
      const shutter = clamp(current.shutter ?? 1, 0, 1);
      const iris = clamp(current.iris ?? 1, 0.05, 1);
      const frost = clamp(current.frost ?? 0, 0, 1);
      const intensity = this.workLightEnabled
        ? 0
        : clamp(current.dimmer, 0, 1) * strobe * shutter;

      runtime.emitter.getWorldPosition(_origin);
      runtime.head.getWorldQuaternion(_quaternion);
      _direction.copy(_down).applyQuaternion(_quaternion);
      const raycastViewport = this.viewport as LxViewport & {
        raycastObstacle?: (origin: THREE.Vector3, direction: THREE.Vector3, maxDistance: number) => number | null;
      };
      const obstacleDistance = typeof raycastViewport.raycastObstacle === 'function'
        ? raycastViewport.raycastObstacle(_origin, _direction, 18)
        : null;
      const hitsFloor = _direction.y < -0.03 && _origin.y > 0.05;
      const floorDistance = hitsFloor
        ? clamp(-_origin.y / _direction.y, 0.2, 18)
        : 18;
      const distance = obstacleDistance
        ? clamp(obstacleDistance, 0.2, floorDistance)
        : floorDistance;
      const nextLength = runtime.beamLength + (distance - runtime.beamLength) * smoothFactor(deltaTime, 22);
      // Si el haz se acerca al suelo se recorta de inmediato para no atravesarlo
      runtime.beamLength = hitsFloor ? Math.min(nextLength, distance) : nextLength;

      const spread = clamp(
        Math.tan(THREE.MathUtils.degToRad(clamp(current.zoom, 1, 120)) / 2) * runtime.beamLength,
        0.05,
        6,
      ) * iris * (1 + frost * 0.55);

      const goboRotation = THREE.MathUtils.degToRad((current.goboRotation ?? 0) * elapsedTime * 36);
      runtime.beamMesh.rotation.y = goboRotation;
      runtime.beamMesh.visible = (current.gobo ?? 0) >= 0;
      if ((current.prism ?? 0) > 0) {
        runtime.beamMesh.scale.set(spread * 1.08, runtime.beamLength, spread);
      }

      const beam = runtime.beamMaterial.uniforms;
      (beam.uColor!.value as THREE.Color).copy(runtime.currentColor);
      beam.uIntensity!.value = intensity;
      beam.uHaze!.value = this.hazeDensity;
      beam.uFogDensity!.value = fogDensity;
      beam.uSoftness!.value = clamp(0.35 + frost * 0.65, 0, 1);
      runtime.beamMaterial.userData.zoom = current.zoom;
      runtime.beamMesh.scale.set(spread, runtime.beamLength, spread);

      runtime.lensMaterial.color
        .copy(runtime.currentColor)
        .multiplyScalar(0.15 + intensity * 1.35);

      runtime.poolMesh.visible = hitsFloor && intensity > 0.002;
      if (runtime.poolMesh.visible) {
        const travel = -_origin.y / _direction.y;
        const hitX = _origin.x + _direction.x * travel;
        const hitZ = _origin.z + _direction.z * travel;
        runtime.poolMesh.position.set(hitX, 0.014, hitZ);
        const radius = clamp(spread * 1.15, 0.1, 6);
        runtime.poolMesh.scale.set(radius, 1, radius);
        const pool = runtime.poolMaterial.uniforms;
        (pool.uColor!.value as THREE.Color).copy(runtime.currentColor);
        pool.uIntensity!.value = intensity;
      }
    }
  }

  getFixtureRoot(id: string): THREE.Object3D | null {
    return this.runtimes.get(id)?.root ?? null;
  }

  aimFixture(id: string, target: THREE.Vector3): { pan: number; tilt: number } | null {
    const runtime = this.runtimes.get(id);
    if (!runtime) return null;
    runtime.emitter.getWorldPosition(_origin);
    runtime.root.getWorldQuaternion(_quaternion);
    return calculateFixtureAim(
      _origin,
      target,
      _quaternion,
      runtime.definition.panRange,
      runtime.definition.tiltRange,
    );
  }

  dispose(): void {
    this.removeFrameCallback();
    for (const runtime of this.runtimes.values()) this.removeRuntime(runtime);
    this.runtimes.clear();
    this.sharedBeamGeometry.dispose();
    this.sharedPoolGeometry.dispose();
  }
}
