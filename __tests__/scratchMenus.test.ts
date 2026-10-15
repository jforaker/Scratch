import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { useScratchMenus } from '../src/screens/ScratchPad/hooks/useScratchMenus';

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

type Menus = ReturnType<typeof useScratchMenus>;

function renderMenus() {
  let current: Menus | undefined;
  let renderer: TestRenderer.ReactTestRenderer | undefined;

  function Probe() {
    current = useScratchMenus();
    return null;
  }

  act(() => {
    renderer = TestRenderer.create(React.createElement(Probe));
  });

  return {
    get current(): Menus {
      if (!current) throw new Error('menus hook did not render');
      return current;
    },
    unmount() {
      act(() => {
        renderer?.unmount();
      });
    },
  };
}

describe('scratch menus', () => {
  it('manages only the note menu since the gear opens Settings directly', () => {
    const menus = renderMenus();

    try {
      expect(Object.keys(menus.current).sort()).toEqual([
        'closeMenus',
        'isNoteMenuOpen',
        'toggleNoteMenu',
      ]);
      expect(menus.current.isNoteMenuOpen).toBe(false);
    } finally {
      menus.unmount();
    }
  });

  it('toggles the note menu open and closed', () => {
    const menus = renderMenus();

    try {
      act(() => {
        menus.current.toggleNoteMenu();
      });
      expect(menus.current.isNoteMenuOpen).toBe(true);

      act(() => {
        menus.current.toggleNoteMenu();
      });
      expect(menus.current.isNoteMenuOpen).toBe(false);
    } finally {
      menus.unmount();
    }
  });

  it('closes the note menu', () => {
    const menus = renderMenus();

    try {
      act(() => {
        menus.current.toggleNoteMenu();
      });
      expect(menus.current.isNoteMenuOpen).toBe(true);

      act(() => {
        menus.current.closeMenus();
      });
      expect(menus.current.isNoteMenuOpen).toBe(false);
    } finally {
      menus.unmount();
    }
  });
});
