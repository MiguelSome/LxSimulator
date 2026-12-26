import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { SequencerBridge, useConsoleController } from '../sequencer/SequencerBridge';

function ControllerProbe() {
  const controller = useConsoleController();
  return createElement('span', null, typeof controller.goToCue);
}

describe('SequencerBridge', () => {
  it('proporciona un controlador válido desde el primer render (sin viewport)', () => {
    const html = renderToString(
      createElement(SequencerBridge, { viewport: null, children: createElement(ControllerProbe) }),
    );
    expect(html).toContain('function');
  });
});
