export interface IsoPoint {
  isoX: number;
  isoY: number;
}

export interface WorldPoint {
  x: number;
  y: number;
}

export interface ScreenPoint {
  x: number;
  y: number;
}

export interface GroundHitbox {
  cx: number;
  cy: number;
  radiusX: number;
  radiusY: number;
}

export interface Poolable {
  active: boolean;
  reset(): void;
}
