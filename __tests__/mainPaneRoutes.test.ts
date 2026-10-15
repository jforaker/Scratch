import {
  isListDestination,
  isSubviewRoute,
  resolveMainPaneRoute,
} from '../src/screens/ScratchPad/routes';

describe('main pane routes', () => {
  it('treats sidebar groups as list destinations and settings as its own pane', () => {
    expect(isListDestination('shelf')).toBe(true);
    expect(isListDestination('trash')).toBe(true);
    expect(isListDestination('settings')).toBe(false);
    expect(isListDestination('scratch')).toBe(false);

    expect(resolveMainPaneRoute('archive')).toMatchObject({
      kind: 'list',
      key: 'archive',
      copy: { title: 'Archive' },
    });
    expect(resolveMainPaneRoute('settings')).toMatchObject({
      kind: 'settings',
      copy: { title: 'Settings' },
    });
  });

  it('shows a Back button on every subview but not on the open scratch', () => {
    expect(isSubviewRoute('scratch')).toBe(false);

    for (const route of [
      'settings',
      'today',
      'yesterday',
      'past7',
      'shelf',
      'archive',
      'forgotten',
      'trash',
    ] as const) {
      expect(isSubviewRoute(route)).toBe(true);
    }
  });
});
