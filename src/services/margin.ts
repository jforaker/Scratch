// A margin slip is a line lifted off the open scratch so it stays in sight.
// The page itself is left alone: slips are a sidecar, not part of the note.

export const marginSlipLimit = 8;
export const marginSlipCharacterLimit = 240;
export const marginLabelCharacterLimit = 72;

export interface MarginSlip {
  id: string;
  text: string;
  liftedAt: number;
}

export type MarginSlipIdFactory = () => string;

export function createMarginSlipId(now = Date.now()): string {
  return now.toString(36) + Math.random().toString(36).slice(2, 7);
}

// Empty lifts are ignored. A long selection is cut to a prefix so the stored
// text can still be found on the page with a plain substring search.
export function prepareSlipText(raw: string): string | null {
  const trimmed = raw.trim();

  if (trimmed.length === 0) return null;

  const characters = Array.from(trimmed);

  if (characters.length <= marginSlipCharacterLimit) return trimmed;

  return characters.slice(0, marginSlipCharacterLimit).join('');
}

// Newest lift sits at the top. Lifting the same text again brings the
// existing slip forward instead of adding a second copy. Past the cap, the
// oldest slip falls off the bottom.
export function liftSlip(
  slips: MarginSlip[],
  rawText: string,
  now: number,
  createId: MarginSlipIdFactory,
): MarginSlip[] {
  const text = prepareSlipText(rawText);

  if (!text) return slips;

  const existingIndex = slips.findIndex((slip) => slip.text === text);

  if (existingIndex === 0) return slips;

  if (existingIndex > 0) {
    const existing = slips[existingIndex];

    return [
      { ...existing, liftedAt: now },
      ...slips.filter((_, index) => index !== existingIndex),
    ];
  }

  return [{ id: createId(), text, liftedAt: now }, ...slips].slice(
    0,
    marginSlipLimit,
  );
}

export function removeSlip(slips: MarginSlip[], id: string): MarginSlip[] {
  const next = slips.filter((slip) => slip.id !== id);

  return next.length === slips.length ? slips : next;
}

export function isSlipOnPage(content: string, slipText: string): boolean {
  return slipText.length > 0 && content.includes(slipText);
}

export function formatSlipLabel(text: string): string {
  const singleLine = text.replace(/\s+/g, ' ').trim();
  const characters = Array.from(singleLine);

  if (characters.length <= marginLabelCharacterLimit) return singleLine;

  return `${characters
    .slice(0, marginLabelCharacterLimit - 3)
    .join('')
    .trimEnd()}...`;
}

export function parseMarginSlips(raw: string | null): MarginSlip[] {
  if (!raw) return [];

  try {
    const parsed = JSON.parse(raw);

    if (!Array.isArray(parsed)) return [];

    return parsed.filter(isMarginSlip).slice(0, marginSlipLimit);
  } catch {
    return [];
  }
}

function isMarginSlip(value: unknown): value is MarginSlip {
  const slip = value as MarginSlip;

  return (
    typeof slip?.id === 'string' &&
    slip.id.length > 0 &&
    typeof slip?.text === 'string' &&
    slip.text.trim().length > 0 &&
    typeof slip?.liftedAt === 'number' &&
    Number.isFinite(slip.liftedAt)
  );
}
