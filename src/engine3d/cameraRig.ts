import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { CameraPreset, Stage } from '../core/types';

export interface CameraPose {
  position: THREE.Vector3;
  target: THREE.Vector3;
}

export function cameraPoseForPreset(preset: CameraPreset, stage: Stage): CameraPose {
  const { width, depth, height } = stage;
  switch (preset) {
    case 'top':
      return {
        position: new THREE.Vector3(0, height + 11, 0.01),
        target: new THREE.Vector3(0, 0, 0),
      };
    case 'side':
      return {
        position: new THREE.Vector3(width * 0.5 + 9, height * 0.45, 0),
        target: new THREE.Vector3(0, height * 0.38, 0),
      };
    case 'stage':
      return {
        position: new THREE.Vector3(0, 1.75, -depth * 0.32),
        target: new THREE.Vector3(0, height * 0.32, depth * 0.6),
      };
    case 'foh':
    default:
      return {
        position: new THREE.Vector3(0, height * 0.42, depth * 0.5 + 8.5),
        target: new THREE.Vector3(0, height * 0.36, -depth * 0.1),
      };
  }
}

export class CameraRig {
  readonly camera: THREE.PerspectiveCamera;
  readonly controls: OrbitControls;
  private readonly desiredPosition = new THREE.Vector3();
  private readonly desiredTarget = new THREE.Vector3();
  private transitioning = false;

  constructor(domElement: HTMLElement, stage: Stage) {
    this.camera = new THREE.PerspectiveCamera(50, 1, 0.1, 150);
    this.controls = new OrbitControls(this.camera, domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.02; // nunca atraviesa el suelo
    this.controls.minDistance = 1.5;
    this.controls.maxDistance = 45;
    this.controls.target.set(0, 0, 0);

    this.setPreset('foh', stage, true);
  }

  setPreset(preset: CameraPreset, stage: Stage, instant = false): void {
    const pose = cameraPoseForPreset(preset, stage);
    this.desiredPosition.copy(pose.position);
    this.desiredTarget.copy(pose.target);
    if (instant) {
      this.camera.position.copy(this.desiredPosition);
      this.controls.target.copy(this.desiredTarget);
      this.controls.update();
      this.transitioning = false;
    } else {
      this.transitioning = true;
    }
  }

  setAspect(aspect: number): void {
    this.camera.aspect = Math.max(0.1, aspect);
    this.camera.updateProjectionMatrix();
  }

  update(deltaTime: number): void {
    if (this.transitioning) {
      const alpha = 1 - Math.exp(-deltaTime * 6);
      this.camera.position.lerp(this.desiredPosition, alpha);
      this.controls.target.lerp(this.desiredTarget, alpha);
      if (
        this.camera.position.distanceToSquared(this.desiredPosition) < 1e-4 &&
        this.controls.target.distanceToSquared(this.desiredTarget) < 1e-4
      ) {
        this.transitioning = false;
      }
    }
    this.controls.update();
    if (this.controls.target.y < 0.1) this.controls.target.y = 0.1;
    if (this.camera.position.y < 0.2) this.camera.position.y = 0.2;
  }

  dispose(): void {
    this.controls.dispose();
  }
}
