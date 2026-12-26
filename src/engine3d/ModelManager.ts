import * as THREE from 'three';
import type { StageModel } from '../core/types';
import { createModelAssets, createModelHierarchy, REFERENCE_HEIGHT, type ModelAssets } from './modelBuilder';

interface ModelRuntime {
  model: StageModel;
  root: THREE.Group;
  scaleGroup: THREE.Group;
  selectionRing: THREE.Mesh;
}

/** Gestiona los maniquíes de intérpretes: altas/bajas, transformaciones y recursos compartidos. */
export class ModelManager {
  private readonly scene: THREE.Scene;
  private readonly assets: ModelAssets = createModelAssets();
  private readonly runtimes = new Map<string, ModelRuntime>();

  constructor(scene: THREE.Scene) {
    this.scene = scene;
  }

  sync(
    models: readonly StageModel[],
    selectedId: string | null,
    ringsVisible: boolean,
  ): void {
    const activeIds = new Set(models.map((model) => model.id));
    for (const [id, runtime] of this.runtimes) {
      if (!activeIds.has(id)) {
        this.scene.remove(runtime.root);
        this.runtimes.delete(id);
      }
    }

    for (const model of models) {
      let runtime = this.runtimes.get(model.id);
      if (!runtime) {
        const hierarchy = createModelHierarchy(model, this.assets);
        runtime = {
          model,
          root: hierarchy.root,
          scaleGroup: hierarchy.scaleGroup,
          selectionRing: hierarchy.selectionRing,
        };
        this.runtimes.set(model.id, runtime);
        this.scene.add(runtime.root);
      }
      runtime.model = model;
      runtime.root.position.set(...model.position);
      runtime.root.rotation.y = THREE.MathUtils.degToRad(model.rotationY ?? 0);
      runtime.scaleGroup.scale.setScalar(model.height / REFERENCE_HEIGHT);
      runtime.selectionRing.visible = ringsVisible && selectedId === model.id;
    }
  }

  getModelRoot(id: string): THREE.Object3D | null {
    return this.runtimes.get(id)?.root ?? null;
  }

  dispose(): void {
    for (const runtime of this.runtimes.values()) this.scene.remove(runtime.root);
    this.runtimes.clear();
    this.assets.dispose();
  }
}
