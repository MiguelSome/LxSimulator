import { describe, expect, it } from 'vitest';
import {
  FIXTURE_LIBRARY,
  createGenericFixtureDefinition,
  createGenericFixtureMode,
} from '../fixtures/fixtureLibrary';

describe('biblioteca de luminarias', () => {
  it('incluye categorías profesionales y identifica variantes pendientes', () => {
    expect(FIXTURE_LIBRARY.length).toBeGreaterThan(40);
    expect(FIXTURE_LIBRARY.some((entry) => entry.category === 'beam')).toBe(true);
    expect(FIXTURE_LIBRARY.some((entry) => entry.category === 'pixel')).toBe(true);
    expect(FIXTURE_LIBRARY.some((entry) => entry.category === 'strobe')).toBe(true);
    expect(FIXTURE_LIBRARY.some((entry) => entry.category === 'followspot')).toBe(true);
    expect(FIXTURE_LIBRARY.some((entry) => entry.category === 'effect')).toBe(true);
  });

  it('crea perfiles genéricos sin canales DMX inventados', () => {
    const entry = FIXTURE_LIBRARY.find((item) => item.modelName === 'Sharpy');
    expect(entry).toBeDefined();
    const mode = createGenericFixtureMode(entry!);
    const definition = createGenericFixtureDefinition(entry!);
    expect(mode.dmxFootprint).toBe(0);
    expect(mode.channelDefinitions).toEqual([]);
    expect(definition.verificationStatus).toBe('generic');
    expect(definition.simulationProfile?.approximate).toBe(true);
  });
});
