import {
  DEFAULT_FIXTURE_STATE,
  SHOW_FILE_VERSION,
  type Cue,
  type FixtureCategory,
  type FixtureDefinition,
  type FixtureMode,
  type OpticalBehavior,
  type FixtureState,
  type PatchEntry,
  type ShowFile,
  type ScenicElement,
  type ScenicMaterial,
  type SourceReference,
  type FixtureSimulationProfile,
  type FlyBarScene,
  type StageModel,
  type Truss,
  type VerificationStatus,
  type Vec3,
} from './types';

export class ShowFileError extends Error {
  constructor(message: string) {
    super(`ShowFile inválido: ${message}`);
    this.name = 'ShowFileError';
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function assertNumber(value: unknown, path: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new ShowFileError(`${path} debe ser un número finito`);
  }
  return value;
}

function assertVec3(value: unknown, path: string): Vec3 {
  if (!Array.isArray(value) || value.length !== 3) {
    throw new ShowFileError(`${path} debe ser una tupla de 3 números`);
  }
  return [
    assertNumber(value[0], `${path}[0]`),
    assertNumber(value[1], `${path}[1]`),
    assertNumber(value[2], `${path}[2]`),
  ];
}

function assertString(value: unknown, path: string): string {
  if (typeof value !== 'string' || value.length === 0) {
    throw new ShowFileError(`${path} debe ser una cadena no vacía`);
  }
  return value;
}

function parseTruss(value: unknown, path: string): Truss {
  if (!isRecord(value)) throw new ShowFileError(`${path} debe ser un objeto`);
  const length = assertNumber(value.length, `${path}.length`);
  if (length <= 0) throw new ShowFileError(`${path}.length debe ser > 0`);
  const profile = value.profile === 'square' ? 'square' : 'triangle';
  return {
    id: assertString(value.id, `${path}.id`),
    position: assertVec3(value.position, `${path}.position`),
    length,
    rotation: assertVec3(value.rotation, `${path}.rotation`),
    profile,
  };
}

function parseScenicElement(value: unknown, path: string): ScenicElement {
  if (!isRecord(value)) throw new ShowFileError(`${path} debe ser un objeto`);
  const kind = assertString(value.kind, `${path}.kind`);
  if (!['riser', 'wall', 'leg', 'border', 'model', 'fly_bar', 'house_curtain', 'cyclorama'].includes(kind)) {
    throw new ShowFileError(`${path}.kind desconocido: ${kind}`);
  }
  const material = assertString(value.material, `${path}.material`);
  if (!['molton', 'cyclorama', 'wood', 'metal', 'matte'].includes(material)) {
    throw new ShowFileError(`${path}.material desconocido: ${material}`);
  }
  const width = assertNumber(value.width, `${path}.width`);
  const height = assertNumber(value.height, `${path}.height`);
  const depth = assertNumber(value.depth, `${path}.depth`);
  if (width <= 0 || height <= 0 || depth <= 0) {
    throw new ShowFileError(`${path}.width/height/depth deben ser > 0`);
  }
  return {
    id: assertString(value.id, `${path}.id`),
    kind: kind as ScenicElement['kind'],
    name: assertString(value.name, `${path}.name`),
    position: assertVec3(value.position, `${path}.position`),
    rotationY: assertNumber(value.rotationY, `${path}.rotationY`),
    width,
    height,
    depth,
    material: material as ScenicMaterial,
    ...(typeof value.parentId === 'string' ? { parentId: value.parentId } : {}),
    ...(typeof value.skirting === 'boolean' ? { skirting: value.skirting } : {}),
    ...(typeof value.frayed === 'boolean' ? { frayed: value.frayed } : {}),
    ...(typeof value.elevation === 'number'
      ? { elevation: assertNumber(value.elevation, `${path}.elevation`) }
      : {}),
    ...(typeof value.elevationMin === 'number'
      ? { elevationMin: assertNumber(value.elevationMin, `${path}.elevationMin`) }
      : {}),
    ...(typeof value.elevationMax === 'number'
      ? { elevationMax: assertNumber(value.elevationMax, `${path}.elevationMax`) }
      : {}),
    ...(typeof value.label === 'string' ? { label: value.label } : {}),
    ...(Array.isArray(value.loadIds)
      ? { loadIds: value.loadIds.filter((id): id is string => typeof id === 'string') }
      : {}),
  };
}

function parseMode(value: unknown, path: string): FixtureMode {
  if (!isRecord(value)) throw new ShowFileError(`${path} debe ser un objeto`);
  const channelDefinitions = Array.isArray(value.channelDefinitions)
    ? value.channelDefinitions.map((channel, i) => {
        if (!isRecord(channel)) throw new ShowFileError(`${path}.channelDefinitions[${i}] debe ser un objeto`);
        return {
          offset: assertNumber(channel.offset, `${path}.channelDefinitions[${i}].offset`),
          name: assertString(channel.name, `${path}.channelDefinitions[${i}].name`),
          attribute: assertString(channel.attribute, `${path}.channelDefinitions[${i}].attribute`),
          ...(typeof channel.coarseFine === 'string'
            ? { coarseFine: channel.coarseFine as 'coarse' | 'fine' }
            : {}),
          ...(typeof channel.defaultValue === 'number'
            ? { defaultValue: channel.defaultValue }
            : {}),
          ...(typeof channel.physicalUnit === 'string'
            ? { physicalUnit: channel.physicalUnit }
            : {}),
          ...(typeof channel.invertible === 'boolean'
            ? { invertible: channel.invertible }
            : {}),
        };
      })
    : [];
  return {
    id: assertString(value.id, `${path}.id`),
    modeName: assertString(value.modeName, `${path}.modeName`),
    dmxFootprint: assertNumber(value.dmxFootprint, `${path}.dmxFootprint`),
    channelDefinitions,
    ...(typeof value.modeNotes === 'string' ? { modeNotes: value.modeNotes } : {}),
    ...(isRecord(value.pixelMapping)
      ? {
          pixelMapping: {
            pixels: assertNumber(value.pixelMapping.pixels, `${path}.pixelMapping.pixels`),
            ...(typeof value.pixelMapping.rows === 'number'
              ? { rows: value.pixelMapping.rows }
              : {}),
            ...(typeof value.pixelMapping.columns === 'number'
              ? { columns: value.pixelMapping.columns }
              : {}),
          },
        }
      : {}),
  };
}

function parseDefinition(value: unknown, path: string): FixtureDefinition {
  if (!isRecord(value)) throw new ShowFileError(`${path} debe ser un objeto`);
  const type = assertString(value.type, `${path}.type`);
  if (
    type !== 'moving-head-beam' &&
    type !== 'moving-head-spot' &&
    type !== 'moving-head-wash' &&
    type !== 'led-bar-blinder' &&
    type !== 'moving-head-hybrid' &&
    type !== 'par' &&
    type !== 'fresnel' &&
    type !== 'cyc' &&
    type !== 'pixel-bar' &&
    type !== 'strobe' &&
    type !== 'blinder' &&
    type !== 'followspot' &&
    type !== 'theatre' &&
    type !== 'effect'
  ) {
    throw new ShowFileError(`${path}.type desconocido: ${type}`);
  }
  return {
    type,
    minBeamAngle: assertNumber(value.minBeamAngle, `${path}.minBeamAngle`),
    maxBeamAngle: assertNumber(value.maxBeamAngle, `${path}.maxBeamAngle`),
    panRange: assertNumber(value.panRange, `${path}.panRange`),
    tiltRange: assertNumber(value.tiltRange, `${path}.tiltRange`),
    hasColorWheel: Boolean(value.hasColorWheel),
    hasDimmer: Boolean(value.hasDimmer),
    ...(value.hasZoom !== undefined ? { hasZoom: Boolean(value.hasZoom) } : {}),
    ...(value.hasStrobe !== undefined ? { hasStrobe: Boolean(value.hasStrobe) } : {}),
    ...(value.pixelCount !== undefined
      ? { pixelCount: assertNumber(value.pixelCount, `${path}.pixelCount`) }
      : {}),
    ...(typeof value.manufacturerId === 'string'
      ? { manufacturerId: value.manufacturerId }
      : {}),
    ...(typeof value.modelName === 'string'
      ? { modelName: value.modelName }
      : {}),
    ...(typeof value.revision === 'string'
      ? { revision: value.revision }
      : {}),
    ...(typeof value.fixtureCategory === 'string'
      ? { fixtureCategory: value.fixtureCategory as FixtureCategory }
      : {}),
    ...(typeof value.opticalBehavior === 'string'
      ? { opticalBehavior: value.opticalBehavior as OpticalBehavior }
      : {}),
    ...(typeof value.description === 'string'
      ? { description: value.description }
      : {}),
    ...(typeof value.verificationStatus === 'string'
      ? { verificationStatus: value.verificationStatus as VerificationStatus }
      : {}),
    ...(Array.isArray(value.sourceReferences)
      ? {
          sourceReferences: value.sourceReferences
            .filter(isRecord)
            .map((source) => ({
              label: assertString(source.label, `${path}.sourceReferences.label`),
              url: assertString(source.url, `${path}.sourceReferences.url`),
              kind: source.kind === 'official-manual' ||
                source.kind === 'gdtf' ||
                source.kind === 'manufacturer'
                ? source.kind
                : 'other',
            } satisfies SourceReference)),
        }
      : {}),
    ...(isRecord(value.simulationProfile)
      ? {
          simulationProfile: {
            beamShape: value.simulationProfile.beamShape === 'narrow' ||
              value.simulationProfile.beamShape === 'spot' ||
              value.simulationProfile.beamShape === 'wash' ||
              value.simulationProfile.beamShape === 'flood' ||
              value.simulationProfile.beamShape === 'pixel'
              ? value.simulationProfile.beamShape
              : 'broad',
            edgeSoftness: assertNumber(value.simulationProfile.edgeSoftness, `${path}.simulationProfile.edgeSoftness`),
            minBeamAngle: typeof value.simulationProfile.minBeamAngle === 'number'
              ? value.simulationProfile.minBeamAngle
              : null,
            maxBeamAngle: typeof value.simulationProfile.maxBeamAngle === 'number'
              ? value.simulationProfile.maxBeamAngle
              : null,
            colorMixingModel: typeof value.simulationProfile.colorMixingModel === 'string'
              ? value.simulationProfile.colorMixingModel as FixtureSimulationProfile['colorMixingModel']
              : 'unknown',
            supportedFeatures: Array.isArray(value.simulationProfile.supportedFeatures)
              ? value.simulationProfile.supportedFeatures.filter((item): item is string => typeof item === 'string')
              : [],
            approximate: Boolean(value.simulationProfile.approximate),
          },
        }
      : {}),
    ...(Array.isArray(value.modes)
      ? { modes: value.modes.map((mode, i) => parseMode(mode, `${path}.modes[${i}]`)) }
      : {}),
    ...(typeof value.selectedModeId === 'string'
      ? { selectedModeId: value.selectedModeId }
      : {}),
    ...(value.hasGobo !== undefined ? { hasGobo: Boolean(value.hasGobo) } : {}),
    ...(value.hasGoboRotation !== undefined ? { hasGoboRotation: Boolean(value.hasGoboRotation) } : {}),
    ...(value.hasPrism !== undefined ? { hasPrism: Boolean(value.hasPrism) } : {}),
    ...(value.hasFrost !== undefined ? { hasFrost: Boolean(value.hasFrost) } : {}),
    ...(value.hasFocus !== undefined ? { hasFocus: Boolean(value.hasFocus) } : {}),
    ...(value.hasIris !== undefined ? { hasIris: Boolean(value.hasIris) } : {}),
    ...(value.hasShutter !== undefined ? { hasShutter: Boolean(value.hasShutter) } : {}),
  };
}

function parsePatchEntry(value: unknown, path: string): PatchEntry {
  if (!isRecord(value)) throw new ShowFileError(`${path} debe ser un objeto`);
  return {
    id: assertString(value.id, `${path}.id`),
    definitionId: assertString(value.definitionId, `${path}.definitionId`),
    trussId: value.trussId === null ? null : assertString(value.trussId, `${path}.trussId`),
    offsetX: assertNumber(value.offsetX, `${path}.offsetX`),
    ...(value.offsetY !== undefined
      ? { offsetY: assertNumber(value.offsetY, `${path}.offsetY`) }
      : {}),
    ...(value.offsetZ !== undefined
      ? { offsetZ: assertNumber(value.offsetZ, `${path}.offsetZ`) }
      : {}),
    universe: assertNumber(value.universe, `${path}.universe`),
    dmxAddress: assertNumber(value.dmxAddress, `${path}.dmxAddress`),
    ...(value.mount === 'up' || value.mount === 'down' ? { mount: value.mount } : {}),
    ...(value.label !== undefined ? { label: String(value.label) } : {}),
    ...(typeof value.fixtureModeId === 'string'
      ? { fixtureModeId: value.fixtureModeId }
      : {}),
    ...(value.patchStatus === 'pending' || value.patchStatus === 'patched'
      ? { patchStatus: value.patchStatus }
      : {}),
    ...(typeof value.parentScenicId === 'string'
      ? { parentScenicId: value.parentScenicId }
      : {}),
    ...(value.parentOffset !== undefined
      ? { parentOffset: assertVec3(value.parentOffset, `${path}.parentOffset`) }
      : {}),
  };
}

function parseCue(value: unknown, path: string): Cue {
  if (!isRecord(value)) throw new ShowFileError(`${path} debe ser un objeto`);
  if (!isRecord(value.states)) throw new ShowFileError(`${path}.states debe ser un objeto`);
  const states: Cue['states'] = {};
  for (const [fixtureId, rawState] of Object.entries(value.states)) {
    if (!isRecord(rawState)) throw new ShowFileError(`${path}.states.${fixtureId} debe ser un objeto`);
    states[fixtureId] = rawState as Cue['states'][string];
  }
  return {
    id: assertString(value.id, `${path}.id`),
    name: assertString(value.name, `${path}.name`),
    number: assertNumber(value.number, `${path}.number`),
    fadeTime: assertNumber(value.fadeTime, `${path}.fadeTime`),
    delay: assertNumber(value.delay, `${path}.delay`),
    curve: value.curve === 's-curve' ? 's-curve' : 'linear',
    states,
    ...(typeof value.flyBarSceneId === 'string'
      ? { flyBarSceneId: value.flyBarSceneId }
      : {}),
    ...(value.machineryTrigger === 'simultaneous' ||
      value.machineryTrigger === 'follow' ||
      value.machineryTrigger === 'confirm'
      ? { machineryTrigger: value.machineryTrigger }
      : {}),
  };
}

function parseModel(value: unknown, path: string): StageModel {
  if (!isRecord(value)) throw new ShowFileError(`${path} debe ser un objeto`);
  const height = assertNumber(value.height, `${path}.height`);
  if (height <= 0 || height > 3) {
    throw new ShowFileError(`${path}.height debe estar en (0, 3] metros`);
  }
  return {
    id: assertString(value.id, `${path}.id`),
    name: assertString(value.name, `${path}.name`),
    position: assertVec3(value.position, `${path}.position`),
    height,
    ...(value.rotationY !== undefined
      ? { rotationY: assertNumber(value.rotationY, `${path}.rotationY`) }
      : {}),
  };
}

function parseFlyBarScene(value: unknown, path: string): FlyBarScene {
  if (!isRecord(value)) throw new ShowFileError(`${path} debe ser un objeto`);
  if (!Array.isArray(value.targets)) {
    throw new ShowFileError(`${path}.targets debe ser un array`);
  }
  return {
    id: assertString(value.id, `${path}.id`),
    name: assertString(value.name, `${path}.name`),
    targets: value.targets.map((target, i) => {
      if (!isRecord(target)) throw new ShowFileError(`${path}.targets[${i}] debe ser un objeto`);
      const easing = target.easing === 's-curve' ? 's-curve' : 'linear';
      return {
        barId: assertString(target.barId, `${path}.targets[${i}].barId`),
        targetElevation: assertNumber(target.targetElevation, `${path}.targets[${i}].targetElevation`),
        duration: assertNumber(target.duration, `${path}.targets[${i}].duration`),
        ...(typeof target.delay === 'number'
          ? { delay: assertNumber(target.delay, `${path}.targets[${i}].delay`) }
          : {}),
        easing,
      };
    }),
  };
}

/** Valida y carga un archivo .json de show. */
export function parseShowFile(json: string): ShowFile {
  let raw: unknown;
  try {
    raw = JSON.parse(json) as unknown;
  } catch {
    throw new ShowFileError('JSON mal formado');
  }
  if (!isRecord(raw)) throw new ShowFileError('la raíz debe ser un objeto');

  const stage = raw.stage;
  if (!isRecord(stage)) throw new ShowFileError('stage debe ser un objeto');
  const width = assertNumber(stage.width, 'stage.width');
  const depth = assertNumber(stage.depth, 'stage.depth');
  const height = assertNumber(stage.height, 'stage.height');
  if (width <= 0 || depth <= 0 || height <= 0) {
    throw new ShowFileError('stage.width/depth/height deben ser > 0');
  }
  if (!Array.isArray(stage.trusses)) throw new ShowFileError('stage.trusses debe ser un array');
  const scenicElements = Array.isArray(stage.scenicElements)
    ? stage.scenicElements.map((element, i) =>
        parseScenicElement(element, `stage.scenicElements[${i}]`),
      )
    : [];
  const preset = stage.preset === 'small' ||
    stage.preset === 'standard' ||
    stage.preset === 'large' ||
    stage.preset === 'custom'
    ? stage.preset
    : 'standard';
  const embouchureHeight = typeof stage.embouchureHeight === 'number'
    ? assertNumber(stage.embouchureHeight, 'stage.embouchureHeight')
    : height;
  const masking = isRecord(stage.masking)
    ? {
        enabled: Boolean(stage.masking.enabled),
        houseCurtain: Boolean(stage.masking.houseCurtain),
        leftLegs: Boolean(stage.masking.leftLegs),
        rightLegs: Boolean(stage.masking.rightLegs),
        borders: Boolean(stage.masking.borders),
        backdrop: Boolean(stage.masking.backdrop),
        cyclorama: Boolean(stage.masking.cyclorama),
      }
    : {
        enabled: false,
        houseCurtain: true,
        leftLegs: true,
        rightLegs: true,
        borders: true,
        backdrop: true,
        cyclorama: true,
      };

  if (!isRecord(raw.fixtureDefinitions)) {
    throw new ShowFileError('fixtureDefinitions debe ser un objeto');
  }
  const fixtureDefinitions: Record<string, FixtureDefinition> = {};
  for (const [id, def] of Object.entries(raw.fixtureDefinitions)) {
    fixtureDefinitions[id] = parseDefinition(def, `fixtureDefinitions.${id}`);
  }

  if (!Array.isArray(raw.patch)) throw new ShowFileError('patch debe ser un array');
  const patch = raw.patch.map((entry, i) => parsePatchEntry(entry, `patch[${i}]`));
  for (const entry of patch) {
    if (!fixtureDefinitions[entry.definitionId]) {
      throw new ShowFileError(`patch ${entry.id} referencia definitionId inexistente: ${entry.definitionId}`);
    }
  }

  if (!Array.isArray(raw.cues)) throw new ShowFileError('cues debe ser un array');
  const cues = raw.cues.map((cue, i) => parseCue(cue, `cues[${i}]`));

  const atmosphere = isRecord(raw.atmosphere)
    ? {
        hazeDensity: assertNumber(raw.atmosphere.hazeDensity, 'atmosphere.hazeDensity'),
        ambientIntensity: assertNumber(raw.atmosphere.ambientIntensity, 'atmosphere.ambientIntensity'),
      }
    : undefined;

  if (raw.models !== undefined && !Array.isArray(raw.models)) {
    throw new ShowFileError('models debe ser un array');
  }
  const models = raw.models as unknown[] | undefined;
  const parsedModels = models?.map((model, i) => parseModel(model, `models[${i}]`));
  const flyBarScenes = Array.isArray(raw.flyBarScenes)
    ? raw.flyBarScenes.map((scene, i) =>
        parseFlyBarScene(scene, `flyBarScenes[${i}]`),
      )
    : [];

  return {
    version: assertString(raw.version, 'version'),
    stage: {
      width,
      depth,
      height,
      trusses: stage.trusses.map((truss, i) => parseTruss(truss, `stage.trusses[${i}]`)),
      scenicElements,
      preset,
      embouchureHeight,
      masking,
    },
    fixtureDefinitions,
    patch,
    cues,
    ...(Array.isArray(raw.fx) ? { fx: raw.fx as ShowFile['fx'] } : {}),
    ...(atmosphere ? { atmosphere } : {}),
    ...(parsedModels ? { models: parsedModels } : {}),
    flyBarScenes,
  };
}

/** Serializa el estado del show a JSON legible. */
export function serializeShowFile(show: ShowFile): string {
  return JSON.stringify(show, null, 2);
}

/** Clon profundo para historial Undo/Redo y cargas destructivas. */
export function cloneShow(show: ShowFile): ShowFile {
  return structuredClone(show);
}

/** Show de demostración alineado con el esquema base de AGENTS.md. */
export function createDefaultShow(): ShowFile {
  const beamColors = ['#00D5FF', '#FF2FD0', '#00D5FF', '#FF2FD0', '#FFC400', '#00D5FF'];
  const beamOffsets = [-5, -3, -1, 1, 3, 5];
  const beamIds = beamOffsets.map((_, i) => `fix-${String(i + 1).padStart(2, '0')}`);
  const washIds = ['wash-01', 'wash-02'];

  const openingStates: Cue['states'] = {};
  const sweepStates: Cue['states'] = {};
  const blackoutStates: Cue['states'] = {};

  beamIds.forEach((id, i) => {
    openingStates[id] = {
      dimmer: 0.9,
      color: beamColors[i],
      pan: -18 + i * 7,
      tilt: 28,
      zoom: 4,
      strobe: 0,
    };
    sweepStates[id] = {
      dimmer: 1,
      color: i % 2 === 0 ? '#FFB300' : '#FF3B6B',
      pan: 20 - i * 8,
      tilt: 12,
      zoom: 6,
      strobe: i === 2 || i === 3 ? 8 : 0,
    };
    blackoutStates[id] = { dimmer: 0, strobe: 0 };
  });
  washIds.forEach((id, i) => {
    openingStates[id] = { dimmer: 0.25, color: '#1E50FF', pan: i === 0 ? -25 : 25, tilt: 45, zoom: 42 };
    sweepStates[id] = { dimmer: 0.45, color: '#FF7A18', pan: i === 0 ? 30 : -30, tilt: 35, zoom: 50 };
    blackoutStates[id] = { dimmer: 0 };
  });

  return {
    version: SHOW_FILE_VERSION,
    stage: {
      width: 14,
      depth: 10,
      height: 8,
      trusses: [
        {
          id: 'truss-front',
          position: [0, 6.5, 4],
          length: 12,
          rotation: [0, 0, 0],
          profile: 'triangle',
        },
      ],
      scenicElements: [],
      preset: 'standard',
      embouchureHeight: 8,
      masking: {
        enabled: false,
        houseCurtain: true,
        leftLegs: true,
        rightLegs: true,
        borders: true,
        backdrop: true,
        cyclorama: true,
      },
    },
    fixtureDefinitions: {
      'beam-230': {
        type: 'moving-head-beam',
        minBeamAngle: 2,
        maxBeamAngle: 8,
        panRange: 540,
        tiltRange: 270,
        hasColorWheel: true,
        hasDimmer: true,
        hasZoom: true,
        hasStrobe: true,
      },
      'wash-led': {
        type: 'moving-head-wash',
        minBeamAngle: 15,
        maxBeamAngle: 60,
        panRange: 540,
        tiltRange: 270,
        hasColorWheel: true,
        hasDimmer: true,
        hasZoom: true,
        hasStrobe: true,
      },
      'spot-575': {
        type: 'moving-head-spot',
        minBeamAngle: 8,
        maxBeamAngle: 30,
        panRange: 540,
        tiltRange: 270,
        hasColorWheel: true,
        hasDimmer: true,
        hasZoom: true,
        hasStrobe: true,
      },
      'led-bar-8': {
        type: 'led-bar-blinder',
        minBeamAngle: 30,
        maxBeamAngle: 90,
        panRange: 0,
        tiltRange: 180,
        hasColorWheel: true,
        hasDimmer: true,
        hasStrobe: true,
        pixelCount: 8,
      },
    },
    patch: [
      ...beamIds.map((id, i) => ({
        id,
        definitionId: 'beam-230',
        trussId: 'truss-front',
        offsetX: beamOffsets[i] ?? 0,
        universe: 1,
        dmxAddress: 1 + i * 10,
        mount: 'down' as const,
        label: `Beam ${String(i + 1).padStart(2, '0')}`,
      })),
      {
        id: 'wash-01',
        definitionId: 'wash-led',
        trussId: 'truss-front',
        offsetX: -4,
        offsetZ: -0.8,
        universe: 1,
        dmxAddress: 61,
        mount: 'down',
        label: 'Wash L',
      },
      {
        id: 'wash-02',
        definitionId: 'wash-led',
        trussId: 'truss-front',
        offsetX: 4,
        offsetZ: -0.8,
        universe: 1,
        dmxAddress: 71,
        mount: 'down',
        label: 'Wash R',
      },
    ],
    cues: [
      {
        id: 'cue-1',
        name: 'Apertura',
        number: 1,
        fadeTime: 2,
        delay: 0,
        curve: 's-curve',
        states: openingStates,
      },
      {
        id: 'cue-2',
        name: 'Barrido',
        number: 2,
        fadeTime: 1.5,
        delay: 0,
        curve: 'linear',
        states: sweepStates,
      },
      {
        id: 'cue-3',
        name: 'Blackout',
        number: 3,
        fadeTime: 0.8,
        delay: 0,
        curve: 'linear',
        states: blackoutStates,
      },
    ],
    atmosphere: { hazeDensity: 0.35, ambientIntensity: 0.22 },
    flyBarScenes: [],
    models: [
      { id: 'actor-01', name: 'Intérprete 1', position: [0, 0, 0], height: 1.75, rotationY: 0 },
    ],
  };
}

/** Estado inicial de un aparato, combinando valores por defecto y ones del cue. */
export function resolveFixtureState(patch: Partial<FixtureState>): FixtureState {
  return { ...DEFAULT_FIXTURE_STATE, ...patch };
}
