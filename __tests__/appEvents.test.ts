import { vi } from 'vitest';

// `vi.mock` is hoisted. The Jest-style `jest.mock` call is not, so this file
// has to ask Vitest directly.
vi.mock('react', () => ({
  useEffect: vi.fn(),
  useRef: vi.fn(),
}));

import { useEffect, useRef } from 'react';
import { emitEvent, useEvent } from '../src/services/appEvents';

const mockedUseEffect = jest.mocked(useEffect);
const mockedUseRef = jest.mocked(useRef);

describe('appEvents', () => {
  let cleanups: Array<() => void>;

  beforeEach(() => {
    cleanups = [];
    mockedUseEffect.mockImplementation((effect) => {
      const cleanup = effect();
      if (typeof cleanup === 'function') {
        cleanups.push(cleanup);
      }
    });
  });

  afterEach(() => {
    cleanups.forEach((cleanup) => cleanup());
    jest.clearAllMocks();
  });

  it('delivers emitted event data to every subscriber', () => {
    const firstHandler = jest.fn();
    const secondHandler = jest.fn();

    subscribe(firstHandler);
    subscribe(secondHandler);

    const data = { noteId: 'note-1' };
    emitEvent('focusNote', data);

    expect(firstHandler).toHaveBeenCalledWith(data);
    expect(secondHandler).toHaveBeenCalledWith(data);
  });

  it('uses the current handler ref when the handler changes', () => {
    const originalHandler = jest.fn();
    const updatedHandler = jest.fn();
    const handlerRef = { current: originalHandler };
    mockedUseRef.mockReturnValue(handlerRef);

    useEvent('focusNote', originalHandler);
    handlerRef.current = updatedHandler;

    emitEvent('focusNote');

    expect(originalHandler).not.toHaveBeenCalled();
    expect(updatedHandler).toHaveBeenCalledWith(undefined);
  });

  it('stops delivering events when the effect cleans up', () => {
    const handler = jest.fn();

    subscribe(handler);
    cleanups.forEach((cleanup) => cleanup());
    emitEvent('focusNote');

    expect(handler).not.toHaveBeenCalled();
  });
});

function subscribe(handler: (data?: unknown) => void) {
  mockedUseRef.mockReturnValue({ current: handler });
  // Test helper invokes the hook with mocked React primitives, outside a component.
  // eslint-disable-next-line react-hooks/rules-of-hooks
  useEvent('focusNote', handler);
}
