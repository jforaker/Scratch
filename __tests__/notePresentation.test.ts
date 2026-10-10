import type { Note } from '../src/types/Note';
import {
  formatStatus,
  getCompactSidebarTitle,
  getNoteSnippet,
  getSidebarTitle,
} from '../src/screens/ScratchPad/noteUtils';

function note(content: string): Note {
  return {
    id: 'n',
    content,
    createdAt: 1,
    updatedAt: 1,
  };
}

describe('note presentation', () => {
  it('uses the first content line as the title and strips markdown markers', () => {
    expect(getSidebarTitle(note('\n\n## Shelf plan\nbody'))).toBe('Shelf plan');
    expect(getSidebarTitle(note('> quoted'))).toBe('quoted');
    expect(getSidebarTitle(note('- item'))).toBe('item');
    expect(getSidebarTitle(note('1. first'))).toBe('first');
    expect(getSidebarTitle(note('   \n\n'))).toBe('Untitled scratch');
  });

  it('truncates long sidebar titles without splitting a character', () => {
    const title = 'abcdefghijklmnopqrstuvwx😀tail';

    expect(getCompactSidebarTitle(note('Short title'))).toBe('Short title');
    expect(getCompactSidebarTitle(note(title))).toBe(
      'abcdefghijklmnopqrstuvwx😀...',
    );
  });

  it('skips the title line when building a snippet and reports the caret', () => {
    expect(getNoteSnippet(note('# Title\n\nThe body stays intact.'))).toBe(
      'The body stays intact.',
    );
    expect(getNoteSnippet(note('# Only title'))).toBe('');
    expect(formatStatus('one\ntwo')).toBe(
      'Ln 2, Col 4 • Plain Text • LF • UTF-8',
    );
  });
});
