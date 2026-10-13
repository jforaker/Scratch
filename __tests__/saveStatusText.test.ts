import React, { act } from 'react';
import TestRenderer from 'react-test-renderer';
import { Animated } from 'react-native';
import { vi } from 'vitest';
import {
  SaveStatusText,
  saveStatusFadeMs,
} from '../src/screens/ScratchPad/components/SaveStatusText';
import type { SaveStatusLabel } from '../src/screens/ScratchPad/saveStatus';

type AnimationEnd = (result: { finished: boolean }) => void;

type PendingFade = {
  duration: number | undefined;
  toValue: number;
  useNativeDriver: boolean | undefined;
  finish: () => void;
};

type JsonNode = {
  type: string;
  props: { style?: unknown };
  children: Array<JsonNode | string> | null;
};

describe('SaveStatusText', () => {
  const pending: PendingFade[] = [];

  beforeEach(() => {
    pending.length = 0;
    vi.spyOn(Animated, 'timing').mockImplementation(((
      _value: unknown,
      config: {
        toValue: number;
        duration?: number;
        useNativeDriver?: boolean;
      },
    ) => {
      let end: AnimationEnd | undefined;
      let stopped = false;

      return {
        start(callback?: AnimationEnd) {
          end = callback;
          pending.push({
            duration: config.duration,
            toValue: config.toValue,
            useNativeDriver: config.useNativeDriver,
            finish() {
              if (stopped) return;
              end?.({ finished: true });
            },
          });
        },
        stop() {
          stopped = true;
        },
        reset() {},
      };
    }) as unknown as typeof Animated.timing);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  async function render(label: SaveStatusLabel, style?: object) {
    let renderer: TestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = TestRenderer.create(
        React.createElement(SaveStatusText, { label, style }),
      );
    });
    return renderer!;
  }

  function animatedLabels(renderer: TestRenderer.ReactTestRenderer) {
    const labels: string[] = [];

    const visit = (
      node: JsonNode | Array<JsonNode | string> | string | null,
    ) => {
      if (node == null || typeof node === 'string') return;
      if (Array.isArray(node)) {
        for (const child of node) visit(child);
        return;
      }

      if (node.type === 'Animated.Text') {
        const text = (node.children ?? [])
          .filter((child): child is string => typeof child === 'string')
          .join('');
        labels.push(text);
      }

      const styles = flattenStyle(node.props.style);
      for (const item of styles) {
        expect(item).not.toHaveProperty('transform');
        expect(item).not.toHaveProperty('translateX');
        expect(item).not.toHaveProperty('translateY');
      }

      visit(node.children);
    };

    visit(renderer.toJSON() as JsonNode);
    return labels;
  }

  it('cross-fades with opacity only when the label text changes', async () => {
    expect(saveStatusFadeMs).toBeGreaterThanOrEqual(150);
    expect(saveStatusFadeMs).toBeLessThanOrEqual(200);

    const renderer = await render('Saved just now');

    expect(animatedLabels(renderer)).toEqual(['Saved just now']);
    expect(pending).toHaveLength(0);

    await act(async () => {
      renderer.update(
        React.createElement(SaveStatusText, {
          label: 'Unsaved',
          style: { color: 'red' },
        }),
      );
    });

    expect(animatedLabels(renderer)).toEqual(['Unsaved', 'Saved just now']);
    expect(pending).toHaveLength(2);
    expect(pending.map((item) => item.toValue).sort()).toEqual([0, 1]);
    for (const item of pending) {
      expect(item.duration).toBe(saveStatusFadeMs);
      expect(item.useNativeDriver).toBe(true);
    }

    await act(async () => {
      renderer.update(
        React.createElement(SaveStatusText, {
          label: 'Unsaved',
          style: { color: 'blue' },
        }),
      );
    });

    expect(pending).toHaveLength(2);
    expect(animatedLabels(renderer)).toEqual(['Unsaved', 'Saved just now']);

    await act(async () => {
      for (const item of pending) item.finish();
    });

    expect(animatedLabels(renderer)).toEqual(['Unsaved']);
  });

  it('does not restart the fade while rapid typing keeps the same label', async () => {
    const renderer = await render('Saved just now');

    await act(async () => {
      renderer.update(
        React.createElement(SaveStatusText, { label: 'Unsaved' }),
      );
    });

    expect(pending).toHaveLength(2);

    await act(async () => {
      renderer.update(
        React.createElement(SaveStatusText, { label: 'Unsaved' }),
      );
      renderer.update(
        React.createElement(SaveStatusText, { label: 'Unsaved' }),
      );
      renderer.update(
        React.createElement(SaveStatusText, { label: 'Unsaved' }),
      );
    });

    expect(pending).toHaveLength(2);
    expect(animatedLabels(renderer)).toEqual(['Unsaved', 'Saved just now']);
  });

  it('replaces an in-flight fade when the label changes again', async () => {
    const renderer = await render('Saved just now');

    await act(async () => {
      renderer.update(
        React.createElement(SaveStatusText, { label: 'Unsaved' }),
      );
    });
    await act(async () => {
      renderer.update(
        React.createElement(SaveStatusText, { label: 'Saving...' }),
      );
    });

    expect(pending).toHaveLength(4);

    await act(async () => {
      for (const item of [...pending]) item.finish();
    });

    expect(animatedLabels(renderer)).toEqual(['Saving...']);
  });
});

function flattenStyle(style: unknown): Array<Record<string, unknown>> {
  if (style == null) return [];
  if (Array.isArray(style)) return style.flatMap((item) => flattenStyle(item));
  if (typeof style === 'object') return [style as Record<string, unknown>];
  return [];
}
