'use client';

/**
 * DiffViewer — Professional GitHub/VS Code-style diff viewer component.
 *
 * Layout mirrors the global ToolExecutor exactly:
 *   Mobile Header → Desktop Header → ResizableSplit(Input | Output)
 *
 * Features:
 *  - Proper LCS-based diff via the `diff` (jsdiff) library
 *  - Line-level + word-level highlighting
 *  - Unified view (git-style +/- prefixes)
 *  - Side-by-side view with synchronized scrolling & gap placeholders
 *  - Monospace typography, dark/light aware color system
 */

import React, {
  useState,
  useRef,
  useCallback,
  useMemo,
} from 'react';

import { RotateCcw } from 'lucide-react';
import { CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ResizableSplit } from '@/components/ui/resizable-split';
import { Textarea } from '@/components/ui/textarea';

import {
  computeLineDiff,
  computeWordDiff,
  buildSideBySideRows,
  getDiffStats,
  type WordSegment,
  type SideBySideRow,
} from './diff-engine';

// ─────────────────────────── Props ───────────────────────────

interface DiffViewerProps {
  onMenuToggle?: () => void;
  toolId: string;
  toolName: string;
  toolDescription: string;
}

// ─────────────────────────── Component ───────────────────────────

export function DiffViewer({
  onMenuToggle,
  toolName,
  toolDescription,
}: DiffViewerProps) {
  // ── State ──
  const [original, setOriginal] = useState('');
  const [modified, setModified] = useState('');
  const [viewMode, setViewMode] = useState<'unified' | 'split'>('unified');
  const [ignoreWhitespace, setIgnoreWhitespace] = useState(false);

  // ── Synchronized scroll refs ──
  const leftScrollRef = useRef<HTMLDivElement>(null);
  const rightScrollRef = useRef<HTMLDivElement>(null);
  const isSyncingScroll = useRef(false);

  // ── Compute diff ──
  const lineDiff = useMemo(
    () => computeLineDiff(original, modified, ignoreWhitespace),
    [original, modified, ignoreWhitespace],
  );

  const stats = useMemo(() => getDiffStats(lineDiff), [lineDiff]);

  const sideBySideRows = useMemo(
    () => (viewMode === 'split' ? buildSideBySideRows(lineDiff) : []),
    [lineDiff, viewMode],
  );

  // Word-level segments for unified view
  const unifiedWordDiffs = useMemo(() => {
    if (viewMode !== 'unified') return new Map<number, WordSegment[]>();
    const map = new Map<number, WordSegment[]>();

    for (let i = 0; i < lineDiff.length; i++) {
      if (
        lineDiff[i].type === 'removed' &&
        i + 1 < lineDiff.length &&
        lineDiff[i + 1].type === 'added'
      ) {
        const wordDiff = computeWordDiff(
          lineDiff[i].content,
          lineDiff[i + 1].content,
        );
        map.set(i, wordDiff.filter((s) => s.type !== 'added'));
        map.set(i + 1, wordDiff.filter((s) => s.type !== 'removed'));
        i++;
      }
    }
    return map;
  }, [lineDiff, viewMode]);

  // ── Derived ──
  const hasContent = original.length > 0 || modified.length > 0;
  const hasChanges = stats.added > 0 || stats.removed > 0;

  // ── Synchronized scroll handler ──
  const syncScroll = useCallback(
    (source: 'left' | 'right') => {
      if (isSyncingScroll.current) return;
      isSyncingScroll.current = true;

      const from = source === 'left' ? leftScrollRef.current : rightScrollRef.current;
      const to = source === 'left' ? rightScrollRef.current : leftScrollRef.current;

      if (from && to) {
        to.scrollTop = from.scrollTop;
      }

      requestAnimationFrame(() => {
        isSyncingScroll.current = false;
      });
    },
    [],
  );

  const handleClear = () => {
    setOriginal('');
    setModified('');
  };

  // ─────────────────────────── Render helpers ───────────────────────────

  const renderWordSegments = (segments: WordSegment[]) => {
    return segments.map((seg, i) => {
      if (seg.type === 'unchanged') return <span key={i}>{seg.value}</span>;
      const cls = seg.type === 'removed' ? 'diff-word-removed' : 'diff-word-added';
      return <span key={i} className={cls}>{seg.value}</span>;
    });
  };

  const renderUnifiedView = () => {
    if (!hasContent) return renderEmptyState();
    if (!hasChanges && hasContent) return renderIdenticalState();

    const gutterWidth = Math.max(
      String(stats.unchanged + stats.removed).length,
      String(stats.unchanged + stats.added).length,
      3,
    );

    return (
      <div className="diff-output-scroll" role="table" aria-label="Unified diff view">
        {lineDiff.map((line, i) => {
          const prefix = line.type === 'added' ? '+' : line.type === 'removed' ? '-' : ' ';
          const lineClass = `diff-line diff-line-${line.type}`;
          const oldNum = line.oldLineNumber ? String(line.oldLineNumber).padStart(gutterWidth) : ' '.repeat(gutterWidth);
          const newNum = line.newLineNumber ? String(line.newLineNumber).padStart(gutterWidth) : ' '.repeat(gutterWidth);
          const wordSegs = unifiedWordDiffs.get(i);

          return (
            <div key={i} className={lineClass} role="row">
              <span className="diff-gutter-num" role="cell">{oldNum}</span>
              <span className="diff-gutter-num" role="cell">{newNum}</span>
              <span className="diff-prefix" role="cell">{prefix}</span>
              <span className="diff-content" role="cell">
                {wordSegs ? renderWordSegments(wordSegs) : line.content}
              </span>
            </div>
          );
        })}
      </div>
    );
  };

  const renderSideBySideView = () => {
    if (!hasContent) return renderEmptyState();
    if (!hasChanges && hasContent) return renderIdenticalState();

    return (
      <div className="diff-sbs-container">
        <div
          className="diff-sbs-pane"
          ref={leftScrollRef}
          onScroll={() => syncScroll('left')}
          role="table"
          aria-label="Original text"
        >
          {sideBySideRows.map((row, i) => renderSbsRow(row, 'left', i))}
        </div>
        <div
          className="diff-sbs-pane"
          ref={rightScrollRef}
          onScroll={() => syncScroll('right')}
          role="table"
          aria-label="Modified text"
        >
          {sideBySideRows.map((row, i) => renderSbsRow(row, 'right', i))}
        </div>
      </div>
    );
  };

  const renderSbsRow = (row: SideBySideRow, side: 'left' | 'right', key: number) => {
    const entry = side === 'left' ? row.left : row.right;

    if (!entry) {
      return (
        <div key={key} className="diff-line diff-line-placeholder" role="row">
          <span className="diff-gutter-num" role="cell">{' '}</span>
          <span className="diff-content" role="cell">&nbsp;</span>
        </div>
      );
    }

    const lineClass = `diff-line diff-line-${entry.type}`;
    const lineNum = (side === 'left' ? entry.oldLineNumber : entry.newLineNumber) ?? '';
    const wordSegs = side === 'left' ? row.leftWords : row.rightWords;

    return (
      <div key={key} className={lineClass} role="row">
        <span className="diff-gutter-num" role="cell">{lineNum}</span>
        <span className="diff-content" role="cell">
          {wordSegs ? renderWordSegments(wordSegs) : entry.content}
        </span>
      </div>
    );
  };

  const renderEmptyState = () => (
    <div className="flex flex-col items-center justify-center flex-1 gap-3 p-8 text-center">
      <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-muted-foreground/30">
        <path d="M12 3v18M3 12h18" />
      </svg>
      <p className="text-sm font-semibold text-muted-foreground">Paste text on both sides to compare</p>
      <p className="text-xs text-muted-foreground/60">Differences will be highlighted automatically</p>
    </div>
  );

  const renderIdenticalState = () => (
    <div className="flex flex-col items-center justify-center flex-1 gap-3 p-8 text-center">
      <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-green-500">
        <path d="M20 6 9 17l-5-5" />
      </svg>
      <p className="text-sm font-semibold text-muted-foreground">Texts are identical</p>
      <p className="text-xs text-muted-foreground/60">No differences found</p>
    </div>
  );

  // ─────────────────────────── Main render ───────────────────────────

  return (
    <div className="flex flex-col h-full bg-background">
      {/* ══════════════ Mobile Header ══════════════ */}
      <div className="lg:hidden bg-card border-b px-4 py-2 flex items-center gap-3 animate-fade-in">
        <h2 className="text-lg font-semibold truncate">{toolName}</h2>
        <div className="ml-auto flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={handleClear} className="h-8 w-8 p-0">
            <RotateCcw className="h-4 w-4" />
          </Button>
          {onMenuToggle && (
            <Button variant="ghost" size="sm" onClick={onMenuToggle} className="h-8 w-8 p-0">
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </Button>
          )}
        </div>
      </div>

      {/* ══════════════ Desktop Header ══════════════ */}
      <div className="hidden lg:block px-6 py-3 border-b animate-fade-in">
        <div className="flex items-center justify-between mb-1">
          <h2 className="text-xl font-bold">{toolName}</h2>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleClear}>
              <RotateCcw className="h-4 w-4" />
            </Button>
          </div>
        </div>
        <p className="text-sm text-muted-foreground">{toolDescription}</p>
      </div>

      {/* ══════════════ Main Content ══════════════ */}
      <div className="relative flex-1 overflow-hidden flex flex-col min-h-0 animate-fade-in">
        <ResizableSplit defaultPercent={50} minPercent={25} maxPercent={75}>
          {/* ── Input Section ── */}
          <div className="flex-1 p-4 flex flex-col min-h-0">
            <CardHeader className="p-0">
              <div className="px-4 py-2 min-h-[48px] flex items-center justify-between">
                <div>
                  <CardTitle className="text-lg">Input</CardTitle>
                  <CardDescription>Paste original and modified text</CardDescription>
                </div>
                {/* Mobile action buttons */}
                <div className="flex items-center gap-2 lg:hidden">
                  <Button variant="outline" size="sm" onClick={handleClear}>
                    <RotateCcw className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="flex-1 flex flex-col space-y-4 min-h-0 overflow-y-auto">
              {/* Original Text */}
              <div className="space-y-1.5 flex-1 flex flex-col min-h-[150px] flex-shrink-0">
                <div className="text-sm font-medium text-muted-foreground">Original Text</div>
                <div className="w-full rounded-md border border-border bg-muted/40 p-3 flex flex-col flex-1 min-h-[100px]">
                  <Textarea
                    placeholder="Paste original text here…"
                    value={original}
                    onChange={(e) => setOriginal(e.target.value)}
                    className="w-full bg-transparent border-0 outline-none p-0 overflow-y-auto scrollbar-thin resize-none h-full flex-1 font-mono text-sm"
                    spellCheck={false}
                  />
                </div>
              </div>

              {/* Modified Text */}
              <div className="space-y-1.5 flex-1 flex flex-col min-h-[150px] flex-shrink-0">
                <div className="text-sm font-medium text-muted-foreground">Modified Text</div>
                <div className="w-full rounded-md border border-border bg-muted/40 p-3 flex flex-col flex-1 min-h-[100px]">
                  <Textarea
                    placeholder="Paste modified text here…"
                    value={modified}
                    onChange={(e) => setModified(e.target.value)}
                    className="w-full bg-transparent border-0 outline-none p-0 overflow-y-auto scrollbar-thin resize-none h-full flex-1 font-mono text-sm"
                    spellCheck={false}
                  />
                </div>
              </div>

              {/* Parameters */}
              <div className="space-y-3 flex-shrink-0 pt-2 pb-2">
                <CardTitle className="text-base">Parameters</CardTitle>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="space-y-1.5 md:col-span-2">
                    <div className="text-xs font-medium text-muted-foreground">View Mode</div>
                    <div className="inline-flex items-center justify-center rounded-lg bg-muted/80 p-1.5 text-muted-foreground border border-border" role="radiogroup" aria-label="View mode">
                      <button
                        className={`inline-flex items-center justify-center whitespace-nowrap rounded-md px-4 py-1.5 text-sm font-medium transition-all duration-200
  focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2
  ${viewMode === 'unified'
                            ? 'bg-background text-foreground shadow-sm ring-1 ring-border'
                            : 'hover:bg-muted/50 hover:text-foreground'
                          }`}
                        onClick={() => setViewMode('unified')}
                        role="radio"
                      >
                        Unified
                      </button>
                      <button
                        className={`inline-flex items-center justify-center whitespace-nowrap rounded-md px-4 py-1.5 text-sm font-medium transition-all ${viewMode === 'split' ? 'bg-background text-foreground shadow-md border border-foreground/30' : 'hover:text-foreground hover:bg-muted/50'}`}
                        onClick={() => setViewMode('split')}
                        role="radio"
                        aria-checked={viewMode === 'split'}
                      >
                        Side-by-Side
                      </button>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        id="ignoreWhitespace"
                        checked={ignoreWhitespace}
                        onChange={(e) => setIgnoreWhitespace(e.target.checked)}
                        className="h-4 w-4 rounded border-border accent-primary"
                      />
                      <label htmlFor="ignoreWhitespace" className="text-sm cursor-pointer select-none">
                        Ignore Whitespace
                      </label>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </div>

          {/* ── Output Section ── */}
          <div className="flex-1 p-4 flex flex-col min-h-0">
            <CardHeader className="p-0">
              <div className="px-4 py-2 min-h-[48px] flex items-center justify-between gap-3">
                <div>
                  <CardTitle className="text-lg">Output</CardTitle>
                  <CardDescription>Diff result</CardDescription>
                </div>
                {hasContent && hasChanges && (
                  <div className="flex items-center gap-3 text-xs font-mono">
                    <span className="text-green-500 font-semibold">+{stats.added}</span>
                    <span className="text-red-500 font-semibold">−{stats.removed}</span>
                    <span className="text-muted-foreground">{stats.unchanged} same</span>
                    <span className="text-muted-foreground/70 hidden sm:inline">~{stats.similarity.toFixed(0)}%</span>
                  </div>
                )}
              </div>
            </CardHeader>
            <CardContent className="flex-1 flex flex-col space-y-4 overflow-hidden min-h-0">
              <div className="space-y-1.5 flex-1 flex flex-col min-h-0">
                <div className="text-sm font-medium text-muted-foreground">Result</div>
                <div className="w-full flex-1 min-h-[120px] rounded-md border border-border bg-muted/40 flex flex-col overflow-hidden">
                  <div className="h-full overflow-y-auto scrollbar-thin">
                    {viewMode === 'unified' ? renderUnifiedView() : renderSideBySideView()}
                  </div>
                </div>
              </div>
            </CardContent>
          </div>
        </ResizableSplit>
      </div>
    </div>
  );
}
