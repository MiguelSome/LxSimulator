import type {
  ScenicElement,
  ScenicElementKind,
  ScenicMaterial,
} from '../core/types';

export interface ScenicCatalogItem {
  id: string;
  kind: ScenicElementKind;
  name: string;
  category: 'Aforo y Cámara Negra' | 'Tarimas y Accesos' | 'Arquitectura y Decorado';
  width: number;
  height: number;
  depth: number;
  material: ScenicMaterial;
  skirting?: boolean;
  frayed?: boolean;
  elevation?: number;
}

export const SCENIC_CATALOG: ScenicCatalogItem[] = [
  {
    id: 'riser-2x1',
    kind: 'riser',
    name: 'Practicable 2 × 1 m',
    category: 'Tarimas y Accesos',
    width: 2,
    height: 0.4,
    depth: 1,
    material: 'wood',
    skirting: true,
  },
  {
    id: 'riser-1x1',
    kind: 'riser',
    name: 'Practicable 1 × 1 m',
    category: 'Tarimas y Accesos',
    width: 1,
    height: 0.4,
    depth: 1,
    material: 'wood',
    skirting: true,
  },
  {
    id: 'wall-matte',
    kind: 'wall',
    name: 'Muro mate',
    category: 'Arquitectura y Decorado',
    width: 2,
    height: 3,
    depth: 0.12,
    material: 'matte',
  },
  {
    id: 'wall-cyclorama',
    kind: 'wall',
    name: 'Pared ciclorama',
    category: 'Arquitectura y Decorado',
    width: 2,
    height: 3,
    depth: 0.12,
    material: 'cyclorama',
  },
  {
    id: 'leg-molton',
    kind: 'leg',
    name: 'Pata de molton',
    category: 'Aforo y Cámara Negra',
    width: 1.2,
    height: 5,
    depth: 0.08,
    material: 'molton',
    frayed: false,
  },
  {
    id: 'border-molton',
    kind: 'border',
    name: 'Bambalina molton',
    category: 'Aforo y Cámara Negra',
    width: 4,
    height: 0.8,
    depth: 0.08,
    material: 'molton',
    frayed: false,
    elevation: 5.5,
  },
  {
    id: 'fly-bar',
    kind: 'fly_bar',
    name: 'Vara de tiro',
    category: 'Aforo y Cámara Negra',
    width: 10,
    height: 0.12,
    depth: 0.12,
    material: 'metal',
    elevation: 6,
  },
];

export function createScenicElement(
  catalogItem: ScenicCatalogItem,
  position: [number, number, number],
): ScenicElement {
  return {
    id: `scenic-${Date.now().toString(36)}`,
    kind: catalogItem.kind,
    name: catalogItem.name,
    position,
    rotationY: 0,
    width: catalogItem.width,
    height: catalogItem.height,
    depth: catalogItem.depth,
    material: catalogItem.material,
    skirting: catalogItem.skirting,
    frayed: catalogItem.frayed,
    elevation: catalogItem.elevation,
  };
}
