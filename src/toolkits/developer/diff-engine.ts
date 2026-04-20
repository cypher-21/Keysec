/**
 * Diff Engine — Pure TypeScript diff computation using the `diff` (jsdiff) library.
 * No React dependencies. Provides line-level + word-level diff and side-by-side alignment.
 */

import * as Diff from 'diff';

// ────────────────────────────── Types ──────────────────────────────

export interface LineDiff {
  type: 'added' | 'removed' | 'unchanged';
  content: string;
  /** Line number in the original text (undefined for added lines) */
  oldLineNumber?: number;
  /** Line number in the modified text (undefined for removed lines) */
  newLineNumber?: number;
}

export interface WordSegment {
  type: 'added' | 'removed' | 'unchanged';
  value: string;
}

export interface SideBySideRow {
  left?: LineDiff;
  right?: LineDiff;
  /** Word-level segments for the left side (only when both sides differ) */
  leftWords?: WordSegment[];
  /** Word-level segments for the right side (only when both sides differ) */
  rightWords?: WordSegment[];
}

export interface DiffStats {
  added: number;
  removed: number;
  unchanged: number;
  similarity: number;
}

// ────────────────────────────── Line Diff ──────────────────────────────

/**
 * Compute a line-level diff between two texts.
 */
export function computeLineDiff(
  original: string,
  modified: string,
  ignoreWhitespace = false,
): LineDiff[] {
  const options = {
    newlineIsToken: true,
  };

  let a = original;
  let b = modified;

  if (ignoreWhitespace) {
    // Normalise each line's leading/trailing whitespace for comparison,
    // but we still keep the original content for display.
    const norm = (t: string) =>
      t
        .split('\n')
        .map((l) => l.trimEnd())
        .join('\n');
    a = norm(a);
    b = norm(b);
  }

  const changes = Diff.diffLines(a, b, options);
  if (!changes) return [];

  const result: LineDiff[] = [];
  let oldLine = 1;
  let newLine = 1;

  for (const change of changes) {
    // diffLines may return values with trailing newlines — split to individual lines
    const lines = splitLines(change.value);

    for (const line of lines) {
      if (change.added) {
        result.push({ type: 'added', content: line, newLineNumber: newLine });
        newLine++;
      } else if (change.removed) {
        result.push({ type: 'removed', content: line, oldLineNumber: oldLine });
        oldLine++;
      } else {
        result.push({
          type: 'unchanged',
          content: line,
          oldLineNumber: oldLine,
          newLineNumber: newLine,
        });
        oldLine++;
        newLine++;
      }
    }
  }

  return result;
}

// ────────────────────────────── Word Diff ──────────────────────────────

/**
 * Compute word-level diff between two single lines.
 */
export function computeWordDiff(
  oldLine: string,
  newLine: string,
): WordSegment[] {
  const changes = Diff.diffWords(oldLine, newLine);

  return changes.map((c) => ({
    type: c.added ? 'added' : c.removed ? 'removed' : 'unchanged',
    value: c.value,
  }));
}

// ────────────────────────── Side-by-Side Alignment ──────────────────────────

/**
 * Build aligned side-by-side rows from a line diff.
 * Pairs up consecutive removed/added blocks so they sit on the same row,
 * with placeholder gaps where one side has no counterpart.
 */
export function buildSideBySideRows(lineDiff: LineDiff[]): SideBySideRow[] {
  const rows: SideBySideRow[] = [];
  let i = 0;

  while (i < lineDiff.length) {
    const entry = lineDiff[i];

    if (entry.type === 'unchanged') {
      rows.push({ left: entry, right: entry });
      i++;
      continue;
    }

    // Collect consecutive removed lines
    const removedBlock: LineDiff[] = [];
    while (i < lineDiff.length && lineDiff[i].type === 'removed') {
      removedBlock.push(lineDiff[i]);
      i++;
    }

    // Collect consecutive added lines
    const addedBlock: LineDiff[] = [];
    while (i < lineDiff.length && lineDiff[i].type === 'added') {
      addedBlock.push(lineDiff[i]);
      i++;
    }

    // Pair them up, longest block determines row count
    const maxLen = Math.max(removedBlock.length, addedBlock.length);
    for (let j = 0; j < maxLen; j++) {
      const left = removedBlock[j] ?? undefined;
      const right = addedBlock[j] ?? undefined;

      const row: SideBySideRow = { left, right };

      // If both sides exist, compute word-level diff for inline highlighting
      if (left && right) {
        const wordDiff = computeWordDiff(left.content, right.content);
        row.leftWords = wordDiff.filter((s) => s.type !== 'added');
        row.rightWords = wordDiff.filter((s) => s.type !== 'removed');
      }

      rows.push(row);
    }
  }

  return rows;
}

// ────────────────────────── Stats ──────────────────────────

export function getDiffStats(lineDiff: LineDiff[]): DiffStats {
  let added = 0;
  let removed = 0;
  let unchanged = 0;

  for (const l of lineDiff) {
    if (l.type === 'added') added++;
    else if (l.type === 'removed') removed++;
    else unchanged++;
  }

  const total = added + removed + unchanged;
  const similarity = total > 0 ? (unchanged / total) * 100 : 100;

  return { added, removed, unchanged, similarity };
}

// ────────────────────────── Helpers ──────────────────────────

/**
 * Split a string into lines, stripping a single trailing newline if present
 * (since diffLines chunks end with \n).
 */
function splitLines(text: string): string[] {
  // Remove a single trailing newline added by diffLines
  const trimmed = text.endsWith('\n') ? text.slice(0, -1) : text;
  if (trimmed === '') return [];
  return trimmed.split('\n');
}
