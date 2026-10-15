import React, { act } from 'react';
import TestRenderer from 'react-test-renderer';
import { SaveStatusIndicator } from '../src/screens/ScratchPad/components/SaveStatusIndicator';
import type { SaveStatusLabel } from '../src/screens/ScratchPad/saveStatus';

describe('SaveStatusIndicator', () => {
  async function render(label: SaveStatusLabel, darkMode = false) {
    let renderer: TestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = TestRenderer.create(
        React.createElement(SaveStatusIndicator, { label, darkMode }),
      );
    });
    return renderer!;
  }

  it('hides when there is no save status', async () => {
    expect((await render('')).toJSON()).toBeNull();
  });

  it.each([false, true])(
    'keeps autosave quiet while preserving accessible status (dark: %s)',
    async (darkMode) => {
      const labels: SaveStatusLabel[] = [
        'Saved just now',
        'Saved 1 min ago',
        'Unsaved',
        'Saving...',
        'Save failed',
      ];
      const colors: string[] = [];

      for (const label of labels) {
        const renderer = await render(label, darkMode);
        const node = renderer.toJSON() as TestRenderer.ReactTestRendererJSON;
        expect(node.type).toBe('View');
        expect(node.children).toBeNull();
        expect(node.props.accessible).toBe(true);
        expect(node.props.accessibilityLabel).toBe(label);
        colors.push(node.props.style[1].backgroundColor);
        await act(async () => renderer.unmount());
      }

      expect(colors[0]).toBe(colors[1]);
      expect(colors[2]).toBe(colors[3]);
      expect(new Set([colors[0], colors[2], colors[4]]).size).toBe(3);
    },
  );
});
