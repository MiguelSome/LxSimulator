/**
 * Contrato central del simulador. Independiente de Three.js y de React.
 *
 * Sistema de coordenadas (AGENTS/arquitecto_del_proyecto.md):
 *  - X: ancho del escenario (- izquierda / + derecha desde el público)
 *  - Y: altura desde el suelo del escenario (0 = suelo)
 *  - Z: profundidad (- fondo / + proscenio o público)
 * Unidades: metros en posiciones, grados en ángulos. La conversión a radianes
 * ocurre únicamente en la capa 3D.
 */

export type Vec3 = [number, number, number];
export type Rotation3 = [number, number, number]; // grados [x, y, z]

export type TrussProfile = 'triangle' | 'square';

export interface Truss {
  id: string;
  position: Vec3; // metros, centro del tramo
  length: number; // metros, eje X local
  rotation: Rotation3; // grados
  profile?: TrussProfile;
}

export interface Stage {
  width: number; // metros (X)
  depth: number; // metros (Z)
  height: number; // metros (Y)
  trusses: Truss[];
  scenicElements?: ScenicElement[];
  preset?: StagePreset;
  embouchureHeight?: number;
  masking?: BlackoutMasking;
}

export type StagePreset = 'small' | 'standard' | 'large' | 'custom';

export interface BlackoutMasking {
  enabled: boolean;
  houseCurtain: boolean;
  leftLegs: boolean;
  rightLegs: boolean;
  borders: boolean;
  backdrop: boolean;
  cyclorama: boolean;
}

export type ScenicElementKind =
  | 'riser'
  | 'wall'
  | 'leg'
  | 'border'
  | 'model'
  | 'fly_bar'
  | 'house_curtain'
  | 'cyclorama';

export type ScenicMaterial =
  | 'molton'
  | 'cyclorama'
  | 'wood'
  | 'metal'
  | 'matte';

export interface ScenicElement {
  id: string;
  kind: ScenicElementKind;
  name: string;
  position: Vec3;
  rotationY: number;
  width: number;
  height: number;
  depth: number;
  material: ScenicMaterial;
  parentId?: string;
  skirting?: boolean;
  frayed?: boolean;
  elevation?: number;
  elevationMin?: number;
  elevationMax?: number;
  label?: string;
  loadIds?: string[];
}

/** Figura de referencia (intérprete) situada sobre el escenario para visualizar la luz. */
export interface StageModel {
  id: string;
  name: string;
  position: Vec3; // metros, base de los pies (Y = 0 sobre el tablado)
  height: number; // metros, estatura total del maniquí
  rotationY?: number; // grados, 0 = mirando al público (+Z)
}

export type FixtureCategory =
  | 'beam'
  | 'spot'
  | 'wash'
  | 'hybrid'
  | 'par'
  | 'fresnel'
  | 'cyc'
  | 'pixel'
  | 'strobe'
  | 'blinder'
  | 'followspot'
  | 'theatre'
  | 'effect';

export type OpticalBehavior =
  | 'beam'
  | 'spot'
  | 'profile'
  | 'wash'
  | 'flood'
  | 'cyc'
  | 'pixel'
  | 'strobe'
  | 'followspot'
  | 'atmospheric'
  | 'mixed';

export type FixtureType =
  | 'moving-head-beam'
  | 'moving-head-spot'
  | 'moving-head-wash'
  | 'led-bar-blinder'
  | 'moving-head-hybrid'
  | 'par'
  | 'fresnel'
  | 'cyc'
  | 'pixel-bar'
  | 'strobe'
  | 'blinder'
  | 'followspot'
  | 'theatre'
  | 'effect';

export type VerificationStatus = 'verified' | 'partially_verified' | 'generic' | 'unverified';

export interface SourceReference {
  label: string;
  url: string;
  kind: 'official-manual' | 'gdtf' | 'manufacturer' | 'other';
}

export interface FixtureChannelFunction {
  dmxMin: number;
  dmxMax: number;
  name: string;
}

export interface FixtureChannelDefinition {
  offset: number;
  name: string;
  attribute: string;
  coarseFine?: 'coarse' | 'fine';
  defaultValue?: number;
  physicalUnit?: string;
  minPhysical?: number;
  maxPhysical?: number;
  invertible?: boolean;
  functions?: FixtureChannelFunction[];
}

export interface FixtureMode {
  id: string;
  modeName: string;
  dmxFootprint: number;
  channelDefinitions: FixtureChannelDefinition[];
  pixelMapping?: {
    pixels: number;
    rows?: number;
    columns?: number;
  };
  modeNotes?: string;
}

export interface FixtureSimulationProfile {
  beamShape: 'narrow' | 'spot' | 'wash' | 'flood' | 'pixel' | 'broad';
  edgeSoftness: number;
  minBeamAngle: number | null;
  maxBeamAngle: number | null;
  colorMixingModel: 'rgb' | 'rgbw' | 'rgba' | 'cmy' | 'color-wheel' | 'unknown';
  supportedFeatures: string[];
  approximate: boolean;
}

export interface FixtureDefinition {
  type: FixtureType;
  minBeamAngle: number; // grados
  maxBeamAngle: number; // grados
  panRange: number; // grados totales (540 => -270..+270)
  tiltRange: number; // grados totales (270 => -135..+135)
  hasColorWheel: boolean;
  hasDimmer: boolean;
  hasZoom?: boolean;
  hasStrobe?: boolean;
  pixelCount?: number; // LED Bar / Blinder
  manufacturerId?: string;
  modelName?: string;
  revision?: string;
  fixtureCategory?: FixtureCategory;
  opticalBehavior?: OpticalBehavior;
  description?: string;
  sourceReferences?: SourceReference[];
  verificationStatus?: VerificationStatus;
  modes?: FixtureMode[];
  selectedModeId?: string;
  simulationProfile?: FixtureSimulationProfile;
  hasGobo?: boolean;
  hasGoboRotation?: boolean;
  hasPrism?: boolean;
  hasFrost?: boolean;
  hasFocus?: boolean;
  hasIris?: boolean;
  hasShutter?: boolean;
}

export type FixtureMount = 'down' | 'up';

export interface PatchEntry {
  id: string;
  definitionId: string;
  trussId: string | null; // null => montado en suelo
  offsetX: number; // metros a lo largo del truss (o X absoluto sin truss)
  offsetY?: number; // metros, ajuste vertical desde el anclaje
  offsetZ?: number; // metros, ajuste en profundidad
  universe: number; // 1-based
  dmxAddress: number; // 1-based
  mount?: FixtureMount;
  label?: string;
  fixtureModeId?: string;
  patchStatus?: 'patched' | 'pending';
  parentScenicId?: string;
  parentOffset?: Vec3;
}

export type FxWaveform = 'sine' | 'cosine' | 'triangle' | 'pwm';
export type FxChannel = 'dimmer' | 'pan' | 'tilt' | 'zoom' | 'color';
export type CueCurve = 'linear' | 's-curve';

export interface FixtureState {
  dimmer: number; // 0..1
  color: string; // #RRGGBB
  pan: number; // grados
  tilt: number; // grados
  zoom: number; // grados
  strobe: number; // Hz, 0 = fijo
  gobo?: number;
  goboRotation?: number; // RPM/velocidad normalizada
  prism?: number;
  prismRotation?: number;
  frost?: number; // 0..1
  focus?: number; // 0..1
  iris?: number; // 0..1
  shutter?: number; // 0..1, 1 abierto
  pixelColors?: string[];
}

export type FixtureStatePatch = Partial<FixtureState>;

export interface Cue {
  id: string;
  name: string;
  number: number;
  fadeTime: number; // segundos
  delay: number; // segundos
  curve: CueCurve;
  states: Record<string, FixtureStatePatch>; // fixtureId -> valores objetivo
  flyBarSceneId?: string;
  machineryTrigger?: MachineryCueTrigger;
}

export type MachineryCueTrigger = 'simultaneous' | 'follow' | 'confirm';

export type MachineryEasing = 'linear' | 's-curve';

export interface FlyBarTarget {
  barId: string;
  targetElevation: number;
  duration: number;
  delay?: number;
  easing?: MachineryEasing;
}

export interface FlyBarScene {
  id: string;
  name: string;
  targets: FlyBarTarget[];
}

export interface FxDefinition {
  id: string;
  name: string;
  waveform: FxWaveform;
  channel: FxChannel;
  size: number; // amplitud: grados para pan/tilt/zoom, 0..1 para dimmer
  speed: number;
  speedUnit: 'hz' | 'bpm';
  phase: number; // grados de desfase entre focos consecutivos
  fixtureIds: string[]; // vacío = aplicar a la selección actual
  enabled: boolean;
}

export interface AtmosphereSettings {
  hazeDensity: number; // 0..1
  ambientIntensity: number; // 0..1
}

export interface ShowFile {
  version: string;
  stage: Stage;
  fixtureDefinitions: Record<string, FixtureDefinition>;
  patch: PatchEntry[];
  cues: Cue[];
  fx?: FxDefinition[];
  atmosphere?: AtmosphereSettings;
  models?: StageModel[];
  flyBarScenes?: FlyBarScene[];
}

export type ConsoleMode = 'build' | 'show';
export type CameraPreset = 'foh' | 'top' | 'side' | 'stage' | 'free';
export type SelectionMode = 'single' | 'odd' | 'even' | 'wings' | 'all';

export interface ViewportOptions {
  cameraPreset: CameraPreset;
  showGrid: boolean;
  showAxes: boolean;
  showSelectionRings: boolean;
}

/** Layout DMX de 10 canales por aparato (contrato para 03-console-sequencer). */
export const DMX_CHANNELS_PER_FIXTURE = 10;
export const DMX_DIMMER = 0;
export const DMX_PAN_COARSE = 1;
export const DMX_PAN_FINE = 2;
export const DMX_TILT_COARSE = 3;
export const DMX_TILT_FINE = 4;
export const DMX_ZOOM = 5;
export const DMX_RED = 6;
export const DMX_GREEN = 7;
export const DMX_BLUE = 8;
export const DMX_STROBE = 9;

export const DEFAULT_FIXTURE_STATE: Readonly<FixtureState> = Object.freeze({
  dimmer: 0,
  color: '#FFFFFF',
  pan: 0,
  tilt: 0,
  zoom: 12,
  strobe: 0,
  gobo: 0,
  goboRotation: 0,
  prism: 0,
  prismRotation: 0,
  frost: 0,
  focus: 1,
  iris: 1,
  shutter: 1,
});

export const SHOW_FILE_VERSION = '1.0.0';
