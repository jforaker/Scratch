import {
  isListDestination,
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
});
