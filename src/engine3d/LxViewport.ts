import * as THREE from 'three';
import type { CameraPreset, ShowFile } from '../core/types';
import { CameraRig } from './cameraRig';
import { buildStage, type StageAssembly } from './stageBuilder';

export type FrameCallback = (deltaTime: number, elapsedTime: number) => void;

export interface ViewportHelperOptions {
  showGrid: boolean;
  showAxes: boolean;
  showSelectionRings: boolean;
}

const FOG_COLOR = 0x07080b;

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
    this.fog.density = 0.006 + haze * 0.04;
    this.ambientLight.intensity = 0.1 + ambient * 0.55;
    this.fillLight.intensity = 0.12 + ambient * 0.3;
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    this.resizeObserver.disconnect();
    this.frameCallbacks.clear();
    this.stageAssembly?.dispose();
    this.stageAssembly = null;
    this.cameraRig.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
