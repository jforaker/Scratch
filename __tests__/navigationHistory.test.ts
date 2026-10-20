import {
  emptyHistory,
  navigationAction,
  recordVisit,
  type HistoryDirection,
  type HistoryEntry,
  type NavigationContext,
  type NavigationHistory,
} from '../src/screens/ScratchPad/navigationHistory';
import type { MainPaneRoute } from '../src/screens/ScratchPad/routes';

function context(
  gone: ReadonlySet<string> = new Set(),
  isQuickOpenVisible = false,
): NavigationContext {
  return {
    isQuickOpenVisible,
    isScratchGone: (noteId) => gone.has(noteId),
  };
}

const live = context();

function visit(
  history: NavigationHistory,
  ...steps: Array<[MainPaneRoute, string | null]>
): NavigationHistory {
  return steps.reduce(
    (current, [route, noteId]) => recordVisit(current, route, noteId),
    history,
  );
}

function place(history: NavigationHistory): string {
  if (history.kind !== 'trail') return 'empty';
  const entry = history.entries[history.index];
  if (entry === undefined) return 'missing';
  return entry.kind === 'scratch' ? entry.id : entry.route;
}

function recorded(history: NavigationHistory): HistoryEntry[] {
  return history.kind === 'trail' ? [...history.entries] : [];
}

function travelTo(
  history: NavigationHistory,
  direction: HistoryDirection,
  navigationContext: NavigationContext = live,
): {
  history: Extract<NavigationHistory, { kind: 'trail' }>;
  destination: HistoryEntry;
} {
  const action = navigationAction(history, direction, navigationContext);
  if (action.type !== 'travel' || action.history.kind !== 'trail') {
    throw new Error(`expected travel, got ${action.type}`);
  }
  return { history: action.history, destination: action.destination };
}

describe('navigation history', () => {
  it('records nothing when the scratch route has no id', () => {
    expect(recordVisit(emptyHistory, 'scratch', null)).toBe(emptyHistory);
    expect(navigationAction(emptyHistory, 'back', live)).toEqual({
      type: 'none',
    });
    expect(navigationAction(emptyHistory, 'forward', live)).toEqual({
      type: 'none',
    });

    const history = recordVisit(emptyHistory, 'scratch', 'a');
    expect(recordVisit(history, 'scratch', null)).toBe(history);
    expect(place(history)).toBe('a');
  });

  it('records a pane and ignores which scratch is selected', () => {
    const settings = recordVisit(emptyHistory, 'settings', 'a');
    expect(recorded(settings)).toEqual([{ kind: 'pane', route: 'settings' }]);
    expect(recordVisit(settings, 'settings', 'b')).toBe(settings);

    const trash = recordVisit(emptyHistory, 'trash', null);
    expect(recorded(trash)).toEqual([{ kind: 'pane', route: 'trash' }]);
    expect(recordVisit(trash, 'trash', 'later')).toBe(trash);
  });

  it('keeps the forward tail when the current place is recorded again', () => {
    const history = visit(
      emptyHistory,
      ['scratch', 'a'],
      ['settings', 'a'],
      ['scratch', 'b'],
    );
    const onSettings = travelTo(history, 'back');
    expect(place(onSettings.history)).toBe('settings');

    const samePane = recordVisit(onSettings.history, 'settings', 'other');
    expect(samePane).toBe(onSettings.history);
    expect(place(travelTo(samePane, 'forward').history)).toBe('b');

    const onScratch = travelTo(samePane, 'back');
    const sameScratch = recordVisit(onScratch.history, 'scratch', 'a');
    expect(sameScratch).toBe(onScratch.history);
    expect(place(travelTo(sameScratch, 'forward').history)).toBe('settings');
  });

  it('drops entries after the cursor when the visit is different', () => {
    const history = visit(
      emptyHistory,
      ['scratch', 'a'],
      ['scratch', 'b'],
      ['scratch', 'c'],
    );
    const onB = travelTo(history, 'back').history;
    const next = recordVisit(onB, 'scratch', 'd');

    expect(recorded(next)).toEqual([
      { kind: 'scratch', id: 'a' },
      { kind: 'scratch', id: 'b' },
      { kind: 'scratch', id: 'd' },
    ]);
    expect(navigationAction(next, 'forward', live)).toEqual({ type: 'none' });
  });

  it('keeps at most 50 entries and drops the oldest visit first', () => {
    let history = emptyHistory;
    for (let i = 1; i <= 51; i += 1) {
      history = recordVisit(history, 'scratch', `n${i}`);
    }

    expect(history.kind).toBe('trail');
    if (history.kind !== 'trail') return;
    expect(history.entries).toHaveLength(50);
    expect(history.entries[0]).toEqual({ kind: 'scratch', id: 'n2' });
    expect(place(history)).toBe('n51');

    let presses = 0;
    let cursor: NavigationHistory = history;
    while (presses < 60) {
      const action = navigationAction(cursor, 'back', live);
      if (action.type !== 'travel') break;
      cursor = action.history;
      presses += 1;
    }

    expect(presses).toBe(49);
    expect(place(cursor)).toBe('n2');
    expect(recorded(cursor)).toHaveLength(50);
  });

  it('closes Quick Open on Back without moving the cursor', () => {
    const palette = context(new Set(), true);
    expect(navigationAction(emptyHistory, 'back', palette)).toEqual({
      type: 'closeQuickOpen',
    });

    const history = visit(emptyHistory, ['scratch', 'a'], ['scratch', 'b']);
    expect(navigationAction(history, 'back', palette)).toEqual({
      type: 'closeQuickOpen',
    });
    expect(place(travelTo(history, 'back').history)).toBe('a');
  });

  it('travels Forward while Quick Open is open', () => {
    const palette = context(new Set(), true);
    const history = visit(emptyHistory, ['scratch', 'a'], ['scratch', 'b']);
    const onA = travelTo(history, 'back').history;
    const action = navigationAction(onA, 'forward', palette);

    expect(action.type).toBe('travel');
    if (action.type !== 'travel') return;
    expect(action.destination).toEqual({ kind: 'scratch', id: 'b' });
  });

  it('does nothing on Forward when Quick Open is open and nothing is ahead', () => {
    const palette = context(new Set(), true);
    const history = visit(emptyHistory, ['scratch', 'a'], ['scratch', 'b']);

    expect(navigationAction(history, 'forward', palette)).toEqual({
      type: 'none',
    });
    expect(navigationAction(emptyHistory, 'forward', palette)).toEqual({
      type: 'none',
    });
  });

  it('skips gone scratches, leaves them in the trail, and still lands on a pane', () => {
    const history = visit(
      emptyHistory,
      ['settings', null],
      ['scratch', 'a'],
      ['scratch', 'b'],
      ['scratch', 'c'],
      ['scratch', 'd'],
    );
    expect(history.kind).toBe('trail');
    if (history.kind !== 'trail') return;

    const gone = context(new Set(['b', 'c']));
    const back = travelTo(history, 'back', gone);
    expect(place(back.history)).toBe('a');
    expect(back.history).not.toBe(history);
    expect(back.history.entries).toBe(history.entries);
    expect(back.history.index).toBe(history.index - 3);
    expect(recorded(back.history)).toEqual(recorded(history));

    expect(place(travelTo(back.history, 'forward', gone).history)).toBe('d');

    const restored = travelTo(back.history, 'forward', context(new Set(['c'])));
    expect(place(restored.history)).toBe('b');
    expect(restored.history.entries).toBe(history.entries);

    const everyScratchGone = context(new Set(['a', 'b', 'c', 'd']));
    expect(place(travelTo(history, 'back', everyScratchGone).history)).toBe(
      'settings',
    );
  });

  it('reports none when every earlier scratch is gone', () => {
    const history = visit(
      emptyHistory,
      ['scratch', 'b'],
      ['scratch', 'c'],
      ['scratch', 'd'],
    );

    expect(
      navigationAction(history, 'back', context(new Set(['b', 'c']))),
    ).toEqual({ type: 'none' });
  });

  it('skips a back entry that shows the same place as the current one', () => {
    const history = visit(
      emptyHistory,
      ['scratch', 'a'],
      ['scratch', 'b'],
      ['scratch', 'a'],
    );

    expect(navigationAction(history, 'back', context(new Set(['b'])))).toEqual({
      type: 'none',
    });
  });

  it('treats the travelled place as already recorded so forward survives', () => {
    const history = visit(
      emptyHistory,
      ['scratch', 'a'],
      ['trash', 'a'],
      ['trash', 'b'],
      ['scratch', 'b'],
    );
    expect(recorded(history)).toHaveLength(3);

    const back = travelTo(history, 'back');
    expect(back.destination).toEqual({ kind: 'pane', route: 'trash' });

    const observed = recordVisit(back.history, 'trash', 'b');
    expect(observed).toBe(back.history);
    expect(place(travelTo(observed, 'forward').history)).toBe('b');

    const twice = recordVisit(observed, 'trash', 'b');
    expect(twice).toBe(observed);

    const later = recordVisit(observed, 'settings', 'b');
    expect(navigationAction(later, 'forward', live)).toEqual({ type: 'none' });
    expect(recorded(later)).toEqual([
      { kind: 'scratch', id: 'a' },
      { kind: 'pane', route: 'trash' },
      { kind: 'pane', route: 'settings' },
    ]);
  });
});
