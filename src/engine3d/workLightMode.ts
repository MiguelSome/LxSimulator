import * as THREE from 'three';

export interface WorkLightSnapshot {
  sceneBackground: THREE.Color;
  fogDensity: number;
  ambientIntensity: number;
  fillIntensity: number;
  hemiGroundColor: THREE.Color;
  shadowMapEnabled: boolean;
}

export class WorkLightMode {
  private readonly scene: THREE.Scene;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly ambientLight: THREE.AmbientLight;
  private readonly fillLight: THREE.HemisphereLight;
  private readonly fog: THREE.FogExp2;
  private readonly workLight: THREE.DirectionalLight;
  private snapshot: WorkLightSnapshot | null = null;
  private enabled = false;

  constructor(
    scene: THREE.Scene,
    renderer: THREE.WebGLRenderer,
    ambientLight: THREE.AmbientLight,
    fillLight: THREE.HemisphereLight,
    fog: THREE.FogExp2,
  ) {
    this.scene = scene;
    this.renderer = renderer;
    this.ambientLight = ambientLight;
    this.fillLight = fillLight;
    this.fog = fog;
    this.workLight = new THREE.DirectionalLight(0xeaf3ff, 2.1);
    this.workLight.position.set(-5, 12, 8);
    this.workLight.target.position.set(0, 0, 0);
    this.workLight.castShadow = true;
    this.workLight.shadow.mapSize.set(1024, 1024);
    this.workLight.shadow.camera.left = -12;
    this.workLight.shadow.camera.right = 12;
    this.workLight.shadow.camera.top = 12;
    this.workLight.shadow.camera.bottom = -12;
    this.workLight.shadow.camera.near = 0.5;
    this.workLight.shadow.camera.far = 40;
    this.workLight.shadow.bias = -0.0004;
  }

  setEnabled(enabled: boolean): void {
    if (this.enabled === enabled) return;
    if (enabled) {
      this.snapshot = {
        sceneBackground: this.scene.background instanceof THREE.Color
          ? this.scene.background.clone()
          : new THREE.Color(0x18212c),
        fogDensity: this.fog.density,
        ambientIntensity: this.ambientLight.intensity,
        fillIntensity: this.fillLight.intensity,
        hemiGroundColor: this.fillLight.groundColor.clone(),
        shadowMapEnabled: this.renderer.shadowMap.enabled,
      };
      this.scene.background = new THREE.Color(0x9aa8b8);
      this.fog.density = 0.002;
      this.ambientLight.intensity = 1.25;
      this.fillLight.intensity = 1.65;
      this.fillLight.groundColor.set(0x71829a);
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.scene.add(this.workLight);
      this.scene.add(this.workLight.target);
    } else if (this.snapshot) {
      this.scene.background = this.snapshot.sceneBackground.clone();
      this.fog.density = this.snapshot.fogDensity;
      this.ambientLight.intensity = this.snapshot.ambientIntensity;
      this.fillLight.intensity = this.snapshot.fillIntensity;
      this.fillLight.groundColor.copy(this.snapshot.hemiGroundColor);
      this.renderer.shadowMap.enabled = this.snapshot.shadowMapEnabled;
      this.scene.remove(this.workLight);
      this.scene.remove(this.workLight.target);
      this.snapshot = null;
    }
    this.enabled = enabled;
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  dispose(): void {
    this.setEnabled(false);
    this.workLight.shadow.dispose();
  }
}
