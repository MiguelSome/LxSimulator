import { describe, expect, it } from 'vitest';
import { createDefaultShow, parseShowFile, serializeShowFile, ShowFileError } from '../core/serialization';

describe('serialización ShowFile', () => {
  it('round-trip conserva escenario, patch y cues exactamente', () => {
    const show = createDefaultShow();
    const restored = parseShowFile(serializeShowFile(show));
    expect(restored).toEqual(show);
  });

  it('rechaza un definitionId inexistente en el patch', () => {
    const show = createDefaultShow();
    show.patch[0]!.definitionId = 'inexistente';
    expect(() => parseShowFile(serializeShowFile(show))).toThrow(ShowFileError);
  });

  it('rechaza dimensiones de escenario no positivas', () => {
    const show = createDefaultShow();
    show.stage.width = 0;
    expect(() => parseShowFile(serializeShowFile(show))).toThrow(ShowFileError);
  });
});
