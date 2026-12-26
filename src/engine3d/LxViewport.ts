import * as THREE from 'three';
import { TransformControls } from 'three/examples/jsm/controls/TransformControls.js';
import type { CameraPreset, ShowFile } from '../core/types';
import { CameraRig } from './cameraRig';
import { buildStage, type StageAssembly } from './stageBuilder';

export type FrameCallback = (deltaTime: number, elapsedTime: number) => void;

export interface ViewportHelperOptions {
  showGrid: boolean;
  showAxes: boolean;
  showSelectionRings: boolean;
}

const FOG_COLOR = 0x090c12;

export class LxViewport {
  readonly scene = new THREE.Scene();
  readonly renderer: THREE.WebGLRenderer;
  readonly cameraRig: CameraRig;
  /** Capa donde 02-lighting-optics monta las luminarias. */
  readonly fixtureRoot = new THREE.Group();

  private readonly container: HTMLElement;
  private readonly resizeObserver: ResizeObserver;
  private readonly frameCallbacks = new Set<FrameCallback>();
  private readonly ambientLight = new THREE.AmbientLight(0xffffff, 0.2);
  private readonly fillLight = new THREE.HemisphereLight(0x8fa6c8, 0x090a0d, 0.22);
  private readonly fog = new THREE.FogExp2(FOG_COLOR, 0.02);
  private stageAssembly: StageAssembly | null = null;
  private stageSignature = '';
  private gizmo: TransformControls | null = null;
  private gizmoTarget: THREE.Object3D | null = null;
  private onGizmoMove: ((position: THREE.Vector3) => void) | null = null;
  private onModelPick: ((id: string | null) => void) | null = null;
  private onFixturePick: ((id: string, additive: boolean) => void) | null = null;
  private onTrussPick: ((id: string) => void) | null = null;
  private onAimTarget: ((position: THREE.Vector3) => void) | null = null;
  private readonly floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  private readonly raycaster = new THREE.Raycaster();
  private readonly pointer = new THREE.Vector2();
  private rightClickSequence: { time: number; x: number; y: number } | null = null;
  private readonly handleCanvasPointerDown = (event: PointerEvent): void => {
    if (event.button === 2) {
      const now = performance.now();
      const previous = this.rightClickSequence;
      if (
        previous &&
        now - previous.time <= 450 &&
        Math.hypot(event.clientX - previous.x, event.clientY - previous.y) <= 24
      ) {
        this.rightClickSequence = null;
        event.preventDefault();
        this.aimAtClientPosition(event.clientX, event.clientY);
      } else {
        this.rightClickSequence = { time: now, x: event.clientX, y: event.clientY };
      }
      return;
    }
    if (event.button !== 0) return;
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.set(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -((event.clientY - rect.top) / rect.height) * 2 + 1,
    );
    this.raycaster.setFromCamera(this.pointer, this.cameraRig.camera);
    const fixtureHits = this.raycaster.intersectObjects(this.fixtureRoot.children, true);
    const fixtureHit = fixtureHits.find((hit) => {
      let object: THREE.Object3D | null = hit.object;
      while (object) {
        if (typeof object.userData.fixtureId === 'string') return true;
        object = object.parent;
      }
      return false;
    });
    if (fixtureHit) {
      let object: THREE.Object3D | null = fixtureHit.object;
      while (object) {
        if (typeof object.userData.fixtureId === 'string') {
          this.onFixturePick?.(object.userData.fixtureId, event.shiftKey || event.ctrlKey || event.metaKey);
          return;
        }
        object = object.parent;
      }
    }
    const hits = this.raycaster.intersectObjects(this.scene.children, true);
    const modelHit = hits.find((hit) => {
      let object: THREE.Object3D | null = hit.object;
      while (object) {
        if (typeof object.userData.modelId === 'string') return true;
        object = object.parent;
      }
      return false;
    });
    if (!modelHit) {
      this.onModelPick?.(null);
      return;
    }
    let object: THREE.Object3D | null = modelHit.object;
    while (object) {
      if (typeof object.userData.modelId === 'string') {
        this.onModelPick?.(object.userData.modelId);
        return;
      }
      object = object.parent;
    }
  };

  private readonly handleContextMenu = (event: MouseEvent): void => {
    event.preventDefault();
  };

  private readonly handleCanvasDoubleClick = (event: MouseEvent): void => {
    if (event.button !== 0) return;
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.set(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -((event.clientY - rect.top) / rect.height) * 2 + 1,
    );
    this.raycaster.setFromCamera(this.pointer, this.cameraRig.camera);
    const hits = this.raycaster.intersectObjects(this.scene.children, true);
    for (const hit of hits) {
      let object: THREE.Object3D | null = hit.object;
      while (object) {
        if (typeof object.userData.trussId === 'string') {
          this.onTrussPick?.(object.userData.trussId);
          return;
        }
        object = object.parent;
      }
    }
  };

  private aimAtClientPosition(clientX: number, clientY: number): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    );
    this.raycaster.setFromCamera(this.pointer, this.cameraRig.camera);
    const target = new THREE.Vector3();
    if (this.raycaster.ray.intersectPlane(this.floorPlane, target)) {
      this.onAimTarget?.(target);
    }
  }
  private rafId = 0;
  private lastTimestamp = 0;
  private elapsedTime = 0;
  private disposed = false;

  onUserCameraMove: (() => void) | null = null;

  constructor(container: HTMLElement, show: ShowFile, helpers: ViewportHelperOptions) {
    this.container = container;
    this.scene.background = new THREE.Color(FOG_COLOR);
    this.scene.fog = this.fog;
    this.scene.add(this.ambientLight, this.fillLight);
    this.fixtureRoot.name = 'fixtures';
    this.scene.add(this.fixtureRoot);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.cameraRig = new CameraRig(this.renderer.domElement, show.stage);
    this.cameraRig.controls.addEventListener('start', () => this.onUserCameraMove?.());

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(container);
    this.renderer.domElement.addEventListener('pointerdown', this.handleCanvasPointerDown);
    this.renderer.domElement.addEventListener('dblclick', this.handleCanvasDoubleClick);
    this.renderer.domElement.addEventListener('contextmenu', this.handleContextMenu);
    this.resize();

    this.syncStage(show, helpers);
    this.lastTimestamp = performance.now();
    this.rafId = requestAnimationFrame(this.tick);
  }

  private resize(): void {
    if (this.disposed) return;
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.renderer.setSize(width, height, false);
    this.cameraRig.setAspect(width / height);
  }

  private readonly tick = (timestamp: number): void => {
    if (this.disposed) return;
    const deltaTime = Math.min(0.1, Math.max(0, (timestamp - this.lastTimestamp) / 1000));
    this.lastTimestamp = timestamp;
    this.elapsedTime += deltaTime;

    for (const callback of this.frameCallbacks) callback(deltaTime, this.elapsedTime);
    this.cameraRig.update(deltaTime);
    this.renderer.render(this.scene, this.cameraRig.camera);
    this.rafId = requestAnimationFrame(this.tick);
  };

  addFrameCallback(callback: FrameCallback): () => void {
    this.frameCallbacks.add(callback);
    return () => this.frameCallbacks.delete(callback);
  }

  setCameraPreset(preset: CameraPreset, stage: ShowFile['stage']): void {
    this.cameraRig.setPreset(preset, stage);
  }

  setModelPickCallback(callback?: (id: string | null) => void): void {
    this.onModelPick = callback ?? null;
  }

  setFixturePickCallback(callback?: (id: string, additive: boolean) => void): void {
    this.onFixturePick = callback ?? null;
  }

  setTrussPickCallback(callback?: (id: string) => void): void {
    this.onTrussPick = callback ?? null;
  }

  setAimTargetCallback(callback?: (position: THREE.Vector3) => void): void {
    this.onAimTarget = callback ?? null;
  }

  /** Gizmo de traslación para el foco seleccionado en modo Construcción. */
  setGizmoTarget(
    target: THREE.Object3D | null,
    onMove?: (position: THREE.Vector3) => void,
  ): void {
    this.onGizmoMove = onMove ?? null;
    if (!target) {
      if (this.gizmo) {
        this.gizmo.detach();
        this.gizmo.dispose();
        this.scene.remove(this.gizmo.getHelper());
        this.gizmo = null;
      }
      this.gizmoTarget = null;
      this.cameraRig.controls.enabled = true;
      return;
    }
    if (!this.gizmo) {
      this.gizmo = new TransformControls(this.cameraRig.camera, this.renderer.domElement);
      this.gizmo.setMode('translate');
      this.gizmo.setSize(0.75);
      this.scene.add(this.gizmo.getHelper());
      this.gizmo.addEventListener('dragging-changed', (event) => {
        this.cameraRig.controls.enabled = !Boolean(event.value);
      });
      this.gizmo.addEventListener('objectChange', () => {
        if (this.gizmoTarget && this.onGizmoMove) {
          this.onGizmoMove(this.gizmoTarget.position);
        }
      });
    }
    if (this.gizmoTarget !== target) {
      this.gizmoTarget = target;
      this.gizmo.attach(target);
    }
  }

  /** Sincroniza escenario, atmósfera y ayudas visuales sin recrear lo que no cambió. */
  syncStage(show: ShowFile, helpers: ViewportHelperOptions): void {
    const signature = JSON.stringify(show.stage);
    if (signature !== this.stageSignature) {
      if (this.stageAssembly) {
        this.scene.remove(this.stageAssembly.group);
        this.stageAssembly.dispose();
      }
      this.stageAssembly = buildStage(show);
      this.scene.add(this.stageAssembly.group);
      this.stageSignature = signature;
    }
    this.stageAssembly?.setHelpersVisible(
      helpers.showGrid,
      helpers.showAxes,
      helpers.showSelectionRings,
    );

    const haze = show.atmosphere?.hazeDensity ?? 0.35;
    const ambient = show.atmosphere?.ambientIntensity ?? 0.22;
    // Niebla suave para no fundir el tablado con el fondo; el haz volumétrico usa hazeDensity directamente.
    this.fog.density = 0.004 + haze * 0.024;
    this.ambientLight.intensity = 0.14 + ambient * 0.65;
    this.fillLight.intensity = 0.16 + ambient * 0.4;
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    this.resizeObserver.disconnect();
    this.renderer.domElement.removeEventListener('pointerdown', this.handleCanvasPointerDown);
    this.renderer.domElement.removeEventListener('dblclick', this.handleCanvasDoubleClick);
    this.renderer.domElement.removeEventListener('contextmenu', this.handleContextMenu);
    this.frameCallbacks.clear();
    this.setGizmoTarget(null);
    this.stageAssembly?.dispose();
    this.stageAssembly = null;
    this.cameraRig.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
