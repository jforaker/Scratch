import AsyncStorage from '@react-native-async-storage/async-storage';
import { NativeModules } from 'react-native';
import {
  formatSlipLabel,
  isSlipOnPage,
  liftSlip,
  marginLabelCharacterLimit,
  marginSlipCharacterLimit,
  marginSlipLimit,
  parseMarginSlips,
  prepareSlipText,
  removeSlip,
  type MarginSlip,
} from '../src/services/margin';
import {
  loadMarginSlips,
  saveMarginSlips,
} from '../src/services/marginStorage';
import { deleteNote } from '../src/services/storage';

const native = NativeModules.ScratchPadStorage as {
  writeIndex: (json: string) => Promise<void>;
  writeNote: (id: string, content: string) => Promise<void>;
};

function slip(id: string, text: string, liftedAt: number): MarginSlip {
  return { id, text, liftedAt };
}

function ids(slips: MarginSlip[]) {
  return slips.map((item) => item.id);
}

describe('margin slips', () => {
  let nextId = 0;

  beforeEach(async () => {
    nextId = 0;
    await AsyncStorage.clear();
  });

  function createId() {
    nextId += 1;
    return `slip-${nextId}`;
  }

  it('ignores an empty lift and keeps the same list', () => {
    const current = [slip('a', 'Keep this', 1)];

    expect(liftSlip(current, '   \n', 2, createId)).toBe(current);
    expect(prepareSlipText('  \n\t ')).toBeNull();
  });

  it('trims a lift, parks it at the top, and leaves the page text unchanged', () => {
    const page = 'Buy milk\nThen walk home';
    const slips = liftSlip([], `  ${page.split('\n')[0]}  `, 10, createId);

    expect(slips).toEqual([slip('slip-1', 'Buy milk', 10)]);
    expect(isSlipOnPage(page, slips[0].text)).toBe(true);
    expect(page).toBe('Buy milk\nThen walk home');
  });

  it('stores a long selection as a prefix that can still be found on the page', () => {
    const page = `😀${'a'.repeat(marginSlipCharacterLimit)} tail`;
    const stored = prepareSlipText(page);

    expect(stored).not.toBeNull();
    expect(Array.from(stored!).length).toBe(marginSlipCharacterLimit);
    expect(page.startsWith(stored!)).toBe(true);
    expect(isSlipOnPage(page, stored!)).toBe(true);
    expect(stored!.includes('tail')).toBe(false);
  });

  it('brings a duplicate to the front instead of copying it', () => {
    const current = [slip('new', 'Newer', 3), slip('old', 'Buy milk', 1)];
    const next = liftSlip(current, 'Buy milk', 9, createId);

    expect(ids(next)).toEqual(['old', 'new']);
    expect(next[0].liftedAt).toBe(9);
    expect(nextId).toBe(0);

    expect(liftSlip(next, 'Buy milk', 12, createId)).toBe(next);
  });

  it('drops the oldest slip once the margin is full', () => {
    const current = Array.from({ length: marginSlipLimit }, (_, index) =>
      slip(`s${index}`, `Line ${index}`, index),
    );
    const next = liftSlip(current, 'Fresh line', 100, createId);

    expect(next).toHaveLength(marginSlipLimit);
    expect(ids(next)).toEqual([
      'slip-1',
      ...current.slice(0, marginSlipLimit - 1).map((item) => item.id),
    ]);
    expect(next.some((item) => item.id === `s${marginSlipLimit - 1}`)).toBe(
      false,
    );
  });

  it('removes one slip and ignores an unknown id', () => {
    const current = [slip('a', 'One', 1), slip('b', 'Two', 2)];

    expect(ids(removeSlip(current, 'a'))).toEqual(['b']);
    expect(removeSlip(current, 'missing')).toBe(current);
  });

  it('collapses a label onto one line and keeps emoji intact', () => {
    expect(formatSlipLabel('  Buy\n\nmilk  ')).toBe('Buy milk');

    const exact = 'b'.repeat(marginLabelCharacterLimit);
    const longer = `${'😀'.repeat(marginLabelCharacterLimit)}x`;

    expect(formatSlipLabel(exact)).toBe(exact);
    expect(formatSlipLabel(longer).endsWith('...')).toBe(true);
    expect(formatSlipLabel(longer).includes('x')).toBe(false);
    expect(Array.from(formatSlipLabel(longer)).length).toBe(
      marginLabelCharacterLimit,
    );
  });

  it('treats a missing passage as off the page', () => {
    expect(isSlipOnPage('Buy oat milk', 'Buy milk')).toBe(false);
    expect(isSlipOnPage('Buy milk', '')).toBe(false);
  });

  it('drops corrupt margin data and keeps a valid slip', () => {
    expect(parseMarginSlips(null)).toEqual([]);
    expect(parseMarginSlips('not json')).toEqual([]);
    expect(parseMarginSlips('{"text":"nope"}')).toEqual([]);
    expect(
      parseMarginSlips(
        JSON.stringify([
          { id: '', text: 'blank id', liftedAt: 1 },
          { id: 'ok', text: '  kept  ', liftedAt: 2 },
          { id: 'bad', text: '   ', liftedAt: 3 },
          { id: 'nan', text: 'nope', liftedAt: Number.NaN },
        ]),
      ),
    ).toEqual([slip('ok', '  kept  ', 2)]);
  });

  it('caps a stored margin at the newest slips already on top', () => {
    const stored = Array.from({ length: marginSlipLimit + 3 }, (_, index) =>
      slip(`s${index}`, `Line ${index}`, index),
    );

    expect(ids(parseMarginSlips(JSON.stringify(stored)))).toEqual(
      stored.slice(0, marginSlipLimit).map((item) => item.id),
    );
  });

  it('persists each scratch margin on its own and forgets it when the scratch is deleted', async () => {
    const milk = [slip('a', 'Buy milk', 1)];
    const names = [slip('b', 'Ada', 2), slip('c', 'Grace', 3)];

    await saveMarginSlips('note-milk', milk);
    await saveMarginSlips('note-names', names);

    expect(await loadMarginSlips('note-milk')).toEqual(milk);
    expect(await loadMarginSlips('note-names')).toEqual(names);

    await saveMarginSlips('note-milk', []);
    expect(await AsyncStorage.getItem('scratch.margin.note-milk')).toBeNull();
    await saveMarginSlips('note-milk', milk);

    await native.writeIndex(
      JSON.stringify({
        version: 1,
        notes: [
          {
            id: 'note-names',
            createdAt: 1,
            updatedAt: 2,
            shelvedAt: null,
            trashedAt: null,
          },
        ],
      }),
    );
    await native.writeNote('note-names', 'Ada');
    await deleteNote('note-names');

    expect(await loadMarginSlips('note-names')).toEqual([]);
    expect(await loadMarginSlips('note-milk')).toEqual(milk);
  });

  it('keeps the later save when two writes overlap', async () => {
    const storage = AsyncStorage as {
      setItem: (key: string, value: string) => Promise<void>;
    };
    const original = storage.setItem.bind(storage);
    let started = 0;
    let releaseFirst: () => void = () => {};
    const gate = new Promise<void>((resolve) => {
      releaseFirst = resolve;
    });

    storage.setItem = async (key, value) => {
      started += 1;
      if (started === 1) await gate;
      return original(key, value);
    };

    try {
      const first = saveMarginSlips('raced', [slip('a', 'A', 1)]);
      const second = saveMarginSlips('raced', [slip('b', 'B', 2)]);

      for (let attempt = 0; attempt < 5 && started === 0; attempt += 1) {
        await Promise.resolve();
      }
      expect(started).toBe(1);
      releaseFirst();
      await first;
      await second;

      expect(await loadMarginSlips('raced')).toEqual([slip('b', 'B', 2)]);
    } finally {
      storage.setItem = original;
    }
  });

  it('reads a corrupt stored margin as empty', async () => {
    await AsyncStorage.setItem('scratch.margin.torn', '{');

    expect(await loadMarginSlips('torn')).toEqual([]);
    expect(await loadMarginSlips('missing')).toEqual([]);
  });
});
