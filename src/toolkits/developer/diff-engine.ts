/**
 * Diff Engine - Pure TypeScript diff computation using the `diff` (jsdiff) library.
 * No React dependencies. Provides line-level + word-level diff, side-by-side alignment,
 * hunk extraction, hunk folding, and unified patch generation.
 */

import * as Diff from 'diff';

// ------------------------------ Types ------------------------------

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

export type DiffFilterMode = 'all' | 'context3' | 'changes-only';

export interface ChangeHunk {
  id: number;
  startIndex: number;
  endIndex: number;
  addedCount: number;
  removedCount: number;
}

export interface UnifiedLineItem {
  kind: 'line';
  line: LineDiff;
  index: number;
  hunkId?: number;
}

export interface UnifiedFoldItem {
  kind: 'fold';
  foldId: string;
  startIndex: number;
  endIndex: number;
  count: number;
  lines: UnifiedLineItem[];
}

export type UnifiedDisplayItem = UnifiedLineItem | UnifiedFoldItem;

export interface SbsRowItem {
  kind: 'row';
  row: SideBySideRow;
  index: number;
  hunkId?: number;
}

export interface SbsFoldItem {
  kind: 'fold';
  foldId: string;
  startIndex: number;
  endIndex: number;
  count: number;
  rows: SbsRowItem[];
}

export type SbsDisplayItem = SbsRowItem | SbsFoldItem;

// ------------------------------ Line Diff ------------------------------

/**
 * Compute a line-level diff between two texts with optional whitespace and case normalization.
 */
export function computeLineDiff(
  original: string,
  modified: string,
  ignoreWhitespace = false,
  ignoreCase = false,
): LineDiff[] {
  const options = {
    newlineIsToken: true,
    ignoreWhitespace,
    ignoreCase,
  };

  let a = original;
  let b = modified;

  if (ignoreWhitespace) {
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

// ------------------------------ Word Diff ------------------------------

/**
 * Compute word-level diff between two single lines.
 */
export function computeWordDiff(
  oldLine: string,
  newLine: string,
  ignoreCase = false,
): WordSegment[] {
  const changes = Diff.diffWords(oldLine, newLine, { ignoreCase });

  return changes.map((c) => ({
    type: c.added ? 'added' : c.removed ? 'removed' : 'unchanged',
    value: c.value,
  }));
}

// -------------------------- Side-by-Side Alignment --------------------------

/**
 * Build aligned side-by-side rows from a line diff.
 * Pairs up consecutive removed/added blocks so they sit on the same row,
 * with placeholder gaps where one side has no counterpart.
 */
export function buildSideBySideRows(
  lineDiff: LineDiff[],
  ignoreCase = false,
): SideBySideRow[] {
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
        const wordDiff = computeWordDiff(left.content, right.content, ignoreCase);
        row.leftWords = wordDiff.filter((s) => s.type !== 'added');
        row.rightWords = wordDiff.filter((s) => s.type !== 'removed');
      }

      rows.push(row);
    }
  }

  return rows;
}

// -------------------------- Stats --------------------------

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

// -------------------------- Hunks & Folding --------------------------

/**
 * Identify all contiguous change hunks (blocks of added / removed lines) in lineDiff.
 */
export function findLineChangeHunks(lines: LineDiff[]): ChangeHunk[] {
  const hunks: ChangeHunk[] = [];
  let currentHunk: { start: number; added: number; removed: number } | null = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.type === 'added' || line.type === 'removed') {
      if (!currentHunk) {
        currentHunk = { start: i, added: 0, removed: 0 };
      }
      if (line.type === 'added') currentHunk.added++;
      if (line.type === 'removed') currentHunk.removed++;
    } else {
      if (currentHunk) {
        hunks.push({
          id: hunks.length,
          startIndex: currentHunk.start,
          endIndex: i - 1,
          addedCount: currentHunk.added,
          removedCount: currentHunk.removed,
        });
        currentHunk = null;
      }
    }
  }

  if (currentHunk) {
    hunks.push({
      id: hunks.length,
      startIndex: currentHunk.start,
      endIndex: lines.length - 1,
      addedCount: currentHunk.added,
      removedCount: currentHunk.removed,
    });
  }

  return hunks;
}

/**
 * Identify all contiguous change hunks in side-by-side rows.
 */
export function findSbsChangeHunks(rows: SideBySideRow[]): ChangeHunk[] {
  const hunks: ChangeHunk[] = [];
  let currentHunk: { start: number; added: number; removed: number } | null = null;

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const isChanged = row.left?.type === 'removed' || row.right?.type === 'added';
    if (isChanged) {
      if (!currentHunk) {
        currentHunk = { start: i, added: 0, removed: 0 };
      }
      if (row.right?.type === 'added') currentHunk.added++;
      if (row.left?.type === 'removed') currentHunk.removed++;
    } else {
      if (currentHunk) {
        hunks.push({
          id: hunks.length,
          startIndex: currentHunk.start,
          endIndex: i - 1,
          addedCount: currentHunk.added,
          removedCount: currentHunk.removed,
        });
        currentHunk = null;
      }
    }
  }

  if (currentHunk) {
    hunks.push({
      id: hunks.length,
      startIndex: currentHunk.start,
      endIndex: rows.length - 1,
      addedCount: currentHunk.added,
      removedCount: currentHunk.removed,
    });
  }

  return hunks;
}

/**
 * Build unified display items supporting 'all', 'changes-only', or 'context3' hunk folding.
 */
export function buildUnifiedDisplayItems(
  lines: LineDiff[],
  hunks: ChangeHunk[],
  filterMode: DiffFilterMode,
): UnifiedDisplayItem[] {
  if (lines.length === 0) return [];

  const hunkMap = new Map<number, number>();
  for (const h of hunks) {
    for (let k = h.startIndex; k <= h.endIndex; k++) {
      hunkMap.set(k, h.id);
    }
  }

  if (filterMode === 'all') {
    return lines.map((line, index) => ({
      kind: 'line',
      line,
      index,
      hunkId: hunkMap.get(index),
    }));
  }

  const contextLines = filterMode === 'context3' ? 3 : 0;
  const keep = new Array<boolean>(lines.length).fill(false);

  for (const h of hunks) {
    for (let k = h.startIndex; k <= h.endIndex; k++) {
      keep[k] = true;
    }
    if (contextLines > 0) {
      const startCtx = Math.max(0, h.startIndex - contextLines);
      const endCtx = Math.min(lines.length - 1, h.endIndex + contextLines);
      for (let k = startCtx; k <= endCtx; k++) {
        keep[k] = true;
      }
    }
  }

  // If there are no hunks at all, fold everything into one fold block
  if (hunks.length === 0) {
    return [
      {
        kind: 'fold',
        foldId: `ufold-0-${lines.length - 1}`,
        startIndex: 0,
        endIndex: lines.length - 1,
        count: lines.length,
        lines: lines.map((line, index) => ({ kind: 'line', line, index })),
      },
    ];
  }

  const items: UnifiedDisplayItem[] = [];
  let i = 0;
  while (i < lines.length) {
    if (keep[i]) {
      items.push({
        kind: 'line',
        line: lines[i],
        index: i,
        hunkId: hunkMap.get(i),
      });
      i++;
    } else {
      let j = i;
      while (j + 1 < lines.length && !keep[j + 1]) {
        j++;
      }
      const count = j - i + 1;
      const foldLines: UnifiedLineItem[] = [];
      for (let k = i; k <= j; k++) {
        foldLines.push({ kind: 'line', line: lines[k], index: k });
      }
      items.push({
        kind: 'fold',
        foldId: `ufold-${i}-${j}`,
        startIndex: i,
        endIndex: j,
        count,
        lines: foldLines,
      });
      i = j + 1;
    }
  }

  return items;
}

/**
 * Build side-by-side display items supporting 'all', 'changes-only', or 'context3' hunk folding.
 */
export function buildSbsDisplayItems(
  rows: SideBySideRow[],
  hunks: ChangeHunk[],
  filterMode: DiffFilterMode,
): SbsDisplayItem[] {
  if (rows.length === 0) return [];

  const hunkMap = new Map<number, number>();
  for (const h of hunks) {
    for (let k = h.startIndex; k <= h.endIndex; k++) {
      hunkMap.set(k, h.id);
    }
  }

  if (filterMode === 'all') {
    return rows.map((row, index) => ({
      kind: 'row',
      row,
      index,
      hunkId: hunkMap.get(index),
    }));
  }

  const contextLines = filterMode === 'context3' ? 3 : 0;
  const keep = new Array<boolean>(rows.length).fill(false);

  for (const h of hunks) {
    for (let k = h.startIndex; k <= h.endIndex; k++) {
      keep[k] = true;
    }
    if (contextLines > 0) {
      const startCtx = Math.max(0, h.startIndex - contextLines);
      const endCtx = Math.min(rows.length - 1, h.endIndex + contextLines);
      for (let k = startCtx; k <= endCtx; k++) {
        keep[k] = true;
      }
    }
  }

  if (hunks.length === 0) {
    return [
      {
        kind: 'fold',
        foldId: `sbsfold-0-${rows.length - 1}`,
        startIndex: 0,
        endIndex: rows.length - 1,
        count: rows.length,
        rows: rows.map((row, index) => ({ kind: 'row', row, index })),
      },
    ];
  }

  const items: SbsDisplayItem[] = [];
  let i = 0;
  while (i < rows.length) {
    if (keep[i]) {
      items.push({
        kind: 'row',
        row: rows[i],
        index: i,
        hunkId: hunkMap.get(i),
      });
      i++;
    } else {
      let j = i;
      while (j + 1 < rows.length && !keep[j + 1]) {
        j++;
      }
      const count = j - i + 1;
      const foldRows: SbsRowItem[] = [];
      for (let k = i; k <= j; k++) {
        foldRows.push({ kind: 'row', row: rows[k], index: k });
      }
      items.push({
        kind: 'fold',
        foldId: `sbsfold-${i}-${j}`,
        startIndex: i,
        endIndex: j,
        count,
        rows: foldRows,
      });
      i = j + 1;
    }
  }

  return items;
}

// -------------------------- Unified Patch Generation --------------------------

/**
 * Generate standard git-compatible unified diff patch.
 */
export function generateUnifiedPatch(
  original: string,
  modified: string,
  fileName = 'file.txt',
  ignoreWhitespace = false,
  ignoreCase = false,
): string {
  return (
    Diff.createTwoFilesPatch(
      `a/${fileName}`,
      `b/${fileName}`,
      original,
      modified,
      '',
      '',
      {
        ignoreWhitespace,
        ignoreCase,
      } as unknown as Parameters<typeof Diff.createTwoFilesPatch>[6]
    ) || ''
  );
}

// -------------------------- Helpers --------------------------

/**
 * Split a string into lines, stripping a single trailing newline if present.
 */
function splitLines(text: string): string[] {
  const trimmed = text.endsWith('\n') ? text.slice(0, -1) : text;
  if (trimmed === '') return [];
  return trimmed.split('\n');
}
