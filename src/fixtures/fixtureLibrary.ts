import type {
  FixtureCategory,
  FixtureDefinition,
  FixtureMode,
  FixtureSimulationProfile,
  FixtureType,
  OpticalBehavior,
  SourceReference,
  VerificationStatus,
} from '../core/types';

export interface FixtureManufacturer {
  id: string;
  name: string;
  website: string;
  supportUrl: string;
}

export interface FixtureLibraryEntry {
  id: string;
  manufacturerId: string;
  modelName: string;
  revision?: string;
  category: FixtureCategory;
  opticalBehavior: OpticalBehavior;
  verificationStatus: VerificationStatus;
  sourceReferences: SourceReference[];
  description: string;
  recommendedType: FixtureType;
}

const manufacturer = (
  id: string,
  name: string,
  website: string,
  supportUrl: string,
): FixtureManufacturer => ({ id, name, website, supportUrl });

export const FIXTURE_MANUFACTURERS: FixtureManufacturer[] = [
  manufacturer('claypaky', 'Claypaky', 'https://www.claypaky.com/', 'https://www.claypaky.com/support'),
  manufacturer('robe', 'Robe', 'https://www.robe.cz/', 'https://www.robe.cz/support'),
  manufacturer('martin', 'Martin', 'https://www.martin.com/', 'https://www.martin.com/en/support'),
  manufacturer('ayrton', 'Ayrton', 'https://www.ayrton.eu/', 'https://www.ayrton.eu/support'),
  manufacturer('chauvet', 'Chauvet Professional', 'https://www.chauvetprofessional.com/', 'https://www.chauvetprofessional.com/support'),
  manufacturer('etc', 'ETC', 'https://www.etcconnect.com/', 'https://www.etcconnect.com/Support'),
  manufacturer('high-end', 'High End Systems', 'https://www.etcconnect.com/Products/High-End-Systems/', 'https://www.etcconnect.com/Support'),
  manufacturer('glp', 'GLP', 'https://www.glp.de/', 'https://www.glp.de/en/support'),
  manufacturer('elation', 'Elation', 'https://www.elationlighting.com/', 'https://www.elationlighting.com/support'),
  manufacturer('adj', 'ADJ', 'https://www.adj.com/', 'https://www.adj.com/support'),
  manufacturer('astera', 'Astera', 'https://astera-led.com/', 'https://astera-led.com/support'),
  manufacturer('acme', 'ACME', 'https://www.acmelighting.com/', 'https://www.acmelighting.com/support'),
  manufacturer('portman', 'Portman', 'https://www.portmanlights.com/', 'https://www.portmanlights.com/support'),
  manufacturer('juliat', 'Robert Juliat', 'https://robertjuliat.com/', 'https://robertjuliat.com/support'),
  manufacturer('look', 'Look Solutions', 'https://looksolutions.com/', 'https://looksolutions.com/support'),
  manufacturer('mdg', 'MDG', 'https://www.mdgfog.com/', 'https://www.mdgfog.com/support'),
];

interface CatalogSpec {
  manufacturerId: string;
  modelName: string;
  category: FixtureCategory;
  opticalBehavior: OpticalBehavior;
  recommendedType: FixtureType;
  revision?: string;
  description?: string;
}

const catalogSpecs: CatalogSpec[] = [
  { manufacturerId: 'claypaky', modelName: 'Sharpy', category: 'beam', opticalBehavior: 'beam', recommendedType: 'moving-head-beam' },
  { manufacturerId: 'claypaky', modelName: 'Xtylos', category: 'beam', opticalBehavior: 'beam', recommendedType: 'moving-head-beam' },
  { manufacturerId: 'robe', modelName: 'MegaPointe', revision: 'exact variant required', category: 'hybrid', opticalBehavior: 'mixed', recommendedType: 'moving-head-hybrid' },
  { manufacturerId: 'martin', modelName: 'MAC Viper Beam', category: 'beam', opticalBehavior: 'beam', recommendedType: 'moving-head-beam' },
  { manufacturerId: 'ayrton', modelName: 'Diablo', revision: 'exact variant required', category: 'hybrid', opticalBehavior: 'mixed', recommendedType: 'moving-head-hybrid' },
  { manufacturerId: 'robe', modelName: 'BMFL Spot', category: 'spot', opticalBehavior: 'profile', recommendedType: 'moving-head-spot' },
  { manufacturerId: 'martin', modelName: 'MAC Viper Profile', category: 'spot', opticalBehavior: 'profile', recommendedType: 'moving-head-spot' },
  { manufacturerId: 'martin', modelName: 'MAC Quantum Profile', category: 'spot', opticalBehavior: 'profile', recommendedType: 'moving-head-spot' },
  { manufacturerId: 'chauvet', modelName: 'Maverick Force', revision: 'exact variant required', category: 'spot', opticalBehavior: 'profile', recommendedType: 'moving-head-spot' },
  { manufacturerId: 'high-end', modelName: 'SolaSpot', revision: 'exact variant required', category: 'spot', opticalBehavior: 'profile', recommendedType: 'moving-head-spot' },
  { manufacturerId: 'claypaky', modelName: 'Mythos 2', category: 'hybrid', opticalBehavior: 'mixed', recommendedType: 'moving-head-hybrid' },
  { manufacturerId: 'etc', modelName: 'Source Four LED Series 3', category: 'theatre', opticalBehavior: 'profile', recommendedType: 'theatre' },
  { manufacturerId: 'robe', modelName: 'Robin LEDWash', revision: 'exact model required', category: 'wash', opticalBehavior: 'wash', recommendedType: 'moving-head-wash' },
  { manufacturerId: 'robe', modelName: 'Spiider', category: 'wash', opticalBehavior: 'wash', recommendedType: 'moving-head-wash' },
  { manufacturerId: 'robe', modelName: 'LEDBeam 150', revision: 'exact variant required', category: 'wash', opticalBehavior: 'wash', recommendedType: 'moving-head-wash' },
  { manufacturerId: 'martin', modelName: 'MAC Aura', revision: 'Aura / Aura XB variant required', category: 'wash', opticalBehavior: 'wash', recommendedType: 'moving-head-wash' },
  { manufacturerId: 'chauvet', modelName: 'Rogue R2X Wash', category: 'wash', opticalBehavior: 'wash', recommendedType: 'moving-head-wash' },
  { manufacturerId: 'ayrton', modelName: 'MagicPanel', revision: 'exact variant required', category: 'pixel', opticalBehavior: 'pixel', recommendedType: 'pixel-bar' },
  { manufacturerId: 'robe', modelName: 'Pointe', category: 'hybrid', opticalBehavior: 'mixed', recommendedType: 'moving-head-hybrid' },
  { manufacturerId: 'martin', modelName: 'MAC Axiom', revision: 'exact variant required', category: 'hybrid', opticalBehavior: 'mixed', recommendedType: 'moving-head-hybrid' },
  { manufacturerId: 'ayrton', modelName: 'Perseo', revision: 'exact variant required', category: 'hybrid', opticalBehavior: 'mixed', recommendedType: 'moving-head-hybrid' },
  { manufacturerId: 'elation', modelName: 'Proteus Hybrid', revision: 'exact variant required', category: 'hybrid', opticalBehavior: 'mixed', recommendedType: 'moving-head-hybrid' },
  { manufacturerId: 'etc', modelName: 'ColorSource PAR', category: 'par', opticalBehavior: 'flood', recommendedType: 'par' },
  { manufacturerId: 'etc', modelName: 'ColorSource Spot', category: 'spot', opticalBehavior: 'profile', recommendedType: 'theatre' },
  { manufacturerId: 'etc', modelName: 'fos/4', revision: 'exact model required', category: 'theatre', opticalBehavior: 'flood', recommendedType: 'theatre' },
  { manufacturerId: 'chauvet', modelName: 'COLORado', revision: 'exact model required', category: 'par', opticalBehavior: 'flood', recommendedType: 'par' },
  { manufacturerId: 'elation', modelName: 'SixPar', revision: 'exact variant required', category: 'par', opticalBehavior: 'flood', recommendedType: 'par' },
  { manufacturerId: 'adj', modelName: 'Encore', revision: 'exact model required', category: 'par', opticalBehavior: 'flood', recommendedType: 'par' },
  { manufacturerId: 'martin', modelName: 'RUSH PAR', revision: 'exact model required', category: 'par', opticalBehavior: 'flood', recommendedType: 'par' },
  { manufacturerId: 'glp', modelName: 'impression X4 Bar', revision: 'exact variant required', category: 'pixel', opticalBehavior: 'pixel', recommendedType: 'pixel-bar' },
  { manufacturerId: 'ayrton', modelName: 'MagicBlade', revision: 'exact variant required', category: 'pixel', opticalBehavior: 'pixel', recommendedType: 'pixel-bar' },
  { manufacturerId: 'chauvet', modelName: 'COLORado Batten', revision: 'exact variant required', category: 'pixel', opticalBehavior: 'pixel', recommendedType: 'pixel-bar' },
  { manufacturerId: 'robe', modelName: 'Tetra', revision: 'exact variant required', category: 'pixel', opticalBehavior: 'pixel', recommendedType: 'pixel-bar' },
  { manufacturerId: 'astera', modelName: 'Titan Tube', category: 'pixel', opticalBehavior: 'pixel', recommendedType: 'pixel-bar' },
  { manufacturerId: 'astera', modelName: 'Helios Tube', category: 'pixel', opticalBehavior: 'pixel', recommendedType: 'pixel-bar' },
  { manufacturerId: 'acme', modelName: 'Pixel Line', revision: 'exact variant required', category: 'pixel', opticalBehavior: 'pixel', recommendedType: 'pixel-bar' },
  { manufacturerId: 'glp', modelName: 'JDC1', category: 'strobe', opticalBehavior: 'strobe', recommendedType: 'strobe' },
  { manufacturerId: 'chauvet', modelName: 'Color STRIKE M', category: 'strobe', opticalBehavior: 'strobe', recommendedType: 'strobe' },
  { manufacturerId: 'martin', modelName: 'Atomic 3000 LED', category: 'strobe', opticalBehavior: 'strobe', recommendedType: 'strobe' },
  { manufacturerId: 'elation', modelName: 'Protron 3K', category: 'blinder', opticalBehavior: 'flood', recommendedType: 'blinder' },
  { manufacturerId: 'portman', modelName: 'P2 EVO', category: 'blinder', opticalBehavior: 'flood', recommendedType: 'blinder' },
  { manufacturerId: 'chauvet', modelName: 'Strike Array', revision: 'exact variant required', category: 'blinder', opticalBehavior: 'flood', recommendedType: 'blinder' },
  { manufacturerId: 'etc', modelName: 'Source Four', revision: 'halogen / external dimmer', category: 'theatre', opticalBehavior: 'profile', recommendedType: 'theatre' },
  { manufacturerId: 'juliat', modelName: 'Lancelot', category: 'followspot', opticalBehavior: 'followspot', recommendedType: 'followspot' },
  { manufacturerId: 'juliat', modelName: 'Roxie', category: 'followspot', opticalBehavior: 'followspot', recommendedType: 'followspot' },
  { manufacturerId: 'juliat', modelName: 'Arthur', category: 'followspot', opticalBehavior: 'followspot', recommendedType: 'followspot' },
  { manufacturerId: 'robe', modelName: 'DL7S', category: 'spot', opticalBehavior: 'profile', recommendedType: 'moving-head-spot' },
  { manufacturerId: 'look', modelName: 'Viper NT', category: 'effect', opticalBehavior: 'atmospheric', recommendedType: 'effect' },
  { manufacturerId: 'look', modelName: 'Unique', category: 'effect', opticalBehavior: 'atmospheric', recommendedType: 'effect' },
  { manufacturerId: 'mdg', modelName: 'ATMe', category: 'effect', opticalBehavior: 'atmospheric', recommendedType: 'effect' },
];

function genericSource(manufacturerId: string): SourceReference[] {
  const item = FIXTURE_MANUFACTURERS.find((entry) => entry.id === manufacturerId);
  if (!item) return [];
  return [{ label: item.name, url: item.supportUrl, kind: 'manufacturer' }];
}

export const FIXTURE_LIBRARY: FixtureLibraryEntry[] = catalogSpecs.map((spec) => {
  const id = `${spec.manufacturerId}-${spec.modelName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;
  return {
    id,
    manufacturerId: spec.manufacturerId,
    modelName: spec.modelName,
    revision: spec.revision,
    category: spec.category,
    opticalBehavior: spec.opticalBehavior,
    verificationStatus: 'unverified',
    sourceReferences: genericSource(spec.manufacturerId),
    description: spec.description ?? `${spec.modelName} — perfil técnico pendiente de documentación oficial/GDTF.`,
    recommendedType: spec.recommendedType,
  };
});

export function createGenericFixtureMode(entry: FixtureLibraryEntry): FixtureMode {
  return {
    id: `${entry.id}-generic`,
    modeName: 'Generic / Sin perfil oficial',
    dmxFootprint: 0,
    channelDefinitions: [],
    modeNotes: 'Perfil aproximado. No asignar valores DMX reales hasta importar GDTF o confirmar el manual oficial.',
  };
}

export function createGenericSimulationProfile(entry: FixtureLibraryEntry): FixtureSimulationProfile {
  const beamShape = entry.category === 'beam'
    ? 'narrow'
    : entry.category === 'spot'
      ? 'spot'
      : entry.category === 'wash'
        ? 'wash'
        : entry.category === 'pixel'
          ? 'pixel'
          : entry.category === 'strobe'
            ? 'broad'
            : 'flood';
  return {
    beamShape,
    edgeSoftness: entry.category === 'wash' ? 0.9 : entry.category === 'beam' ? 0.25 : 0.55,
    minBeamAngle: null,
    maxBeamAngle: null,
    colorMixingModel: 'unknown',
    supportedFeatures: [],
    approximate: true,
  };
}

export function createGenericFixtureDefinition(entry: FixtureLibraryEntry): FixtureDefinition {
  const moving = entry.recommendedType.startsWith('moving-head');
  const hasPanTilt = moving || entry.category === 'followspot';
  const hasDimmer = entry.category !== 'effect';
  const mode = createGenericFixtureMode(entry);
  return {
    type: entry.recommendedType,
    minBeamAngle: entry.category === 'beam' ? 2 : entry.category === 'spot' ? 8 : 15,
    maxBeamAngle: entry.category === 'beam' ? 8 : entry.category === 'spot' ? 30 : 60,
    panRange: hasPanTilt ? 540 : 0,
    tiltRange: hasPanTilt ? 270 : 0,
    hasColorWheel: entry.category === 'beam' || entry.category === 'spot' || entry.category === 'wash' || entry.category === 'hybrid',
    hasDimmer,
    hasZoom: entry.category === 'beam' || entry.category === 'spot' || entry.category === 'wash' || entry.category === 'hybrid',
    hasStrobe: entry.category === 'strobe' || entry.category === 'blinder' || entry.category === 'hybrid',
    pixelCount: entry.category === 'pixel' ? 1 : undefined,
    manufacturerId: entry.manufacturerId,
    modelName: entry.modelName,
    revision: entry.revision,
    fixtureCategory: entry.category,
    opticalBehavior: entry.opticalBehavior,
    description: entry.description,
    sourceReferences: entry.sourceReferences,
    verificationStatus: 'generic',
    modes: [mode],
    selectedModeId: mode.id,
    simulationProfile: createGenericSimulationProfile(entry),
  };
}
