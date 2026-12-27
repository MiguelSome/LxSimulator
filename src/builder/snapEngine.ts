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
  const collision = occupied.some((item) => boxesOverlap(candidate, item));
  return {
    x: snappedX,
    z: snappedZ,
    snapped: Math.abs(snappedX - x) > 0.001 || Math.abs(snappedZ - z) > 0.001,
    valid: inside && !collision,
  };
}
