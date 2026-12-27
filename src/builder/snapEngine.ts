export interface Bounds2D {
  x: number;
  z: number;
  width: number;
  depth: number;
  rotationY?: number;
}

export interface SnapResult {
  x: number;
  z: number;
  snapped: boolean;
  valid: boolean;
}

export interface ObbCorner {
  x: number;
  z: number;
}

export function getObbCorners(bounds: Bounds2D): ObbCorner[] {
  const radians = (bounds.rotationY ?? 0) * Math.PI / 180;
  const cos = Math.cos(radians);
  const sin = Math.sin(radians);
  const hx = bounds.width / 2;
  const hz = bounds.depth / 2;
  const localCorners: [number, number][] = [
    [-hx, -hz],
    [hx, -hz],
    [hx, hz],
    [-hx, hz],
  ];
  return localCorners.map(([localX, localZ]) => ({
    x: bounds.x + localX * cos - localZ * sin,
    z: bounds.z + localX * sin + localZ * cos,
  }));
}

function projectCorners(corners: ObbCorner[], axisX: number, axisZ: number): [number, number] {
  let min = Infinity;
  let max = -Infinity;
  for (const corner of corners) {
    const projection = corner.x * axisX + corner.z * axisZ;
    min = Math.min(min, projection);
    max = Math.max(max, projection);
  }
  return [min, max];
}

export function boxesOverlapObb(a: Bounds2D, b: Bounds2D): boolean {
  const aRadians = (a.rotationY ?? 0) * Math.PI / 180;
  const bRadians = (b.rotationY ?? 0) * Math.PI / 180;
  const axes = [
    [Math.cos(aRadians), Math.sin(aRadians)],
    [-Math.sin(aRadians), Math.cos(aRadians)],
    [Math.cos(bRadians), Math.sin(bRadians)],
    [-Math.sin(bRadians), Math.cos(bRadians)],
  ];
  const aCorners = getObbCorners(a);
  const bCorners = getObbCorners(b);
  for (const [axisX, axisZ] of axes) {
    const [aMin, aMax] = projectCorners(aCorners, axisX!, axisZ!);
    const [bMin, bMax] = projectCorners(bCorners, axisX!, axisZ!);
    if (aMax <= bMin + 0.001 || bMax <= aMin + 0.001) return false;
  }
  return true;
}

export function snapToGrid(value: number, gridSize: number): number {
  if (gridSize <= 0) return value;
  return Math.round(value / gridSize) * gridSize;
}

export function isInsideStage(
  bounds: Bounds2D,
  stageWidth: number,
  stageDepth: number,
): boolean {
  const rotation = (bounds.rotationY ?? 0) * Math.PI / 180;
  const sin = Math.abs(Math.sin(rotation));
  const cos = Math.abs(Math.cos(rotation));
  const occupiedWidth = bounds.width * cos + bounds.depth * sin;
  const occupiedDepth = bounds.width * sin + bounds.depth * cos;
  return (
    Math.abs(bounds.x) + occupiedWidth / 2 <= stageWidth / 2 + 1e-6 &&
    Math.abs(bounds.z) + occupiedDepth / 2 <= stageDepth / 2 + 1e-6
  );
}

export function boxesOverlap(a: Bounds2D, b: Bounds2D): boolean {
  const rotationA = (a.rotationY ?? 0) * Math.PI / 180;
  const rotationB = (b.rotationY ?? 0) * Math.PI / 180;
  const aRect = {
    cx: a.x,
    cz: a.z,
    hx: (a.width * Math.abs(Math.cos(rotationA)) + a.depth * Math.abs(Math.sin(rotationA))) / 2,
    hz: (a.width * Math.abs(Math.sin(rotationA)) + a.depth * Math.abs(Math.cos(rotationA))) / 2,
  };
  const bRect = {
    cx: b.x,
    cz: b.z,
    hx: (b.width * Math.abs(Math.cos(rotationB)) + b.depth * Math.abs(Math.sin(rotationB))) / 2,
    hz: (b.width * Math.abs(Math.sin(rotationB)) + b.depth * Math.abs(Math.cos(rotationB))) / 2,
  };
  const overlapX = Math.abs(aRect.cx - bRect.cx) < aRect.hx + bRect.hx - 0.001;
  const overlapZ = Math.abs(aRect.cz - bRect.cz) < aRect.hz + bRect.hz - 0.001;
  return overlapX && overlapZ;
}

export function resolvePlacement(
  x: number,
  z: number,
  bounds: Bounds2D,
  gridSize: number,
  stageWidth: number,
  stageDepth: number,
  occupied: readonly Bounds2D[],
): SnapResult {
  const snappedX = snapToGrid(x, gridSize);
  const snappedZ = snapToGrid(z, gridSize);
  const candidate = { ...bounds, x: snappedX, z: snappedZ };
  const inside = isInsideStage(candidate, stageWidth, stageDepth);
  const collision = occupied.some((item) => boxesOverlapObb(candidate, item));
  return {
    x: snappedX,
    z: snappedZ,
    snapped: Math.abs(snappedX - x) > 0.001 || Math.abs(snappedZ - z) > 0.001,
    valid: inside && !collision,
  };
}
