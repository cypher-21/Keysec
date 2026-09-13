'use client';

/**
 * DiffViewer - Professional GitHub/VS Code-style diff viewer component.
 *
 * Features:
 *  - LCS-based diff with Line-level + word-level highlighting
 *  - Unified view (git-style +/- prefixes)
 *  - Side-by-side view with synchronized scrolling and gap placeholders
 *  - Changes-only & Context hunk folding (hide long unchanged blocks)
 *  - Difference navigation toolbar (jump between changes with counter and auto-scroll)
 *  - Ignore case and ignore whitespace options
 *  - Word wrap toggle
 *  - Swap inputs (original <-> modified)
 *  - File upload and drag-and-drop loading for both sides
 *  - Copy git-compatible unified patch and download .patch file
 *  - Monospace typography, dark/light aware color system
 */

import React, {
  useState,
  useRef,
  useCallback,
  useMemo,
  useEffect,
} from 'react';

import {
  RotateCcw,
  ArrowLeftRight,
  Upload,
  Copy,
  Check,
  Download,
  ChevronUp,
  ChevronDown,
  ChevronsUpDown,
  Filter,
  WrapText,
} from 'lucide-react';
import { CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { SidebarToggle } from '@/components/sidebar-toggle';
import { ResizableSplit } from '@/components/ui/resizable-split';
import { Textarea } from '@/components/ui/textarea';

import {
  computeLineDiff,
  computeWordDiff,
  buildSideBySideRows,
  getDiffStats,
  findLineChangeHunks,
  findSbsChangeHunks,
  buildUnifiedDisplayItems,
  buildSbsDisplayItems,
  generateUnifiedPatch,
  type WordSegment,
  type SideBySideRow,
  type DiffFilterMode,
  type SbsDisplayItem,
} from './diff-engine';

// ----------------------------- Props -----------------------------

interface DiffViewerProps {
  toolId: string;
  toolName: string;
  toolDescription: string;
}

// ----------------------------- Component -----------------------------

export function DiffViewer({
  toolName,
  toolDescription,
}: DiffViewerProps) {
  // ── State ──
  const [original, setOriginal] = useState('');
  const [modified, setModified] = useState('');
  const [originalFileName, setOriginalFileName] = useState('original.txt');
  const [modifiedFileName, setModifiedFileName] = useState('modified.txt');

  const [viewMode, setViewMode] = useState<'unified' | 'split'>('unified');
  const [filterMode, setFilterMode] = useState<DiffFilterMode>('all');
  const [ignoreWhitespace, setIgnoreWhitespace] = useState(false);
  const [ignoreCase, setIgnoreCase] = useState(false);
  const [wrapLines, setWrapLines] = useState(true);

  const [activeHunkIndex, setActiveHunkIndex] = useState<number>(-1);
  const [expandedFolds, setExpandedFolds] = useState<Set<string>>(new Set());
  const [copiedPatch, setCopiedPatch] = useState(false);

  // File input refs
  const origFileRef = useRef<HTMLInputElement>(null);
  const modFileRef = useRef<HTMLInputElement>(null);

  // Synchronized scroll refs
  const leftScrollRef = useRef<HTMLDivElement>(null);
  const rightScrollRef = useRef<HTMLDivElement>(null);
  const unifiedScrollRef = useRef<HTMLDivElement>(null);
  const isSyncingScroll = useRef(false);

  // ── Compute diff ──
  const lineDiff = useMemo(
    () => computeLineDiff(original, modified, ignoreWhitespace, ignoreCase),
    [original, modified, ignoreWhitespace, ignoreCase],
  );

  const stats = useMemo(() => getDiffStats(lineDiff), [lineDiff]);

  const hunks = useMemo(
    () => findLineChangeHunks(lineDiff),
    [lineDiff],
  );

  const sideBySideRows = useMemo(
    () => (viewMode === 'split' ? buildSideBySideRows(lineDiff, ignoreCase) : []),
    [lineDiff, viewMode, ignoreCase],
  );

  const sbsHunks = useMemo(
    () => (viewMode === 'split' ? findSbsChangeHunks(sideBySideRows) : []),
    [sideBySideRows, viewMode],
  );

  const activeHunks = viewMode === 'unified' ? hunks : sbsHunks;

  // Reset active hunk when diff changes
  useEffect(() => {
    setActiveHunkIndex(activeHunks.length > 0 ? 0 : -1);
  }, [activeHunks.length]);

  // Unified items with hunk folding
  const unifiedDisplayItems = useMemo(
    () => buildUnifiedDisplayItems(lineDiff, hunks, filterMode),
    [lineDiff, hunks, filterMode],
  );

  // Side-by-side items with hunk folding
  const sbsDisplayItems = useMemo(
    () => buildSbsDisplayItems(sideBySideRows, sbsHunks, filterMode),
    [sideBySideRows, sbsHunks, filterMode],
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
          ignoreCase,
        );
        map.set(i, wordDiff.filter((s) => s.type !== 'added'));
        map.set(i + 1, wordDiff.filter((s) => s.type !== 'removed'));
        i++;
      }
    }
    return map;
  }, [lineDiff, viewMode, ignoreCase]);

  // Derived flags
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

  // ── Navigation between changes ──
  const scrollToHunk = useCallback((index: number) => {
    if (index < 0 || index >= activeHunks.length) return;
    setActiveHunkIndex(index);

    const targetEl = document.getElementById(`diff-hunk-${index}`);
    if (targetEl) {
      targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [activeHunks.length]);

  const handlePrevChange = () => {
    if (activeHunks.length === 0) return;
    const nextIdx = activeHunkIndex <= 0 ? activeHunks.length - 1 : activeHunkIndex - 1;
    scrollToHunk(nextIdx);
  };

  const handleNextChange = () => {
    if (activeHunks.length === 0) return;
    const nextIdx = activeHunkIndex >= activeHunks.length - 1 ? 0 : activeHunkIndex + 1;
    scrollToHunk(nextIdx);
  };

  // ── Input Actions ──
  const handleClear = () => {
    setOriginal('');
    setModified('');
    setOriginalFileName('original.txt');
    setModifiedFileName('modified.txt');
    setActiveHunkIndex(-1);
    setExpandedFolds(new Set());
  };

  const handleSwap = () => {
    setOriginal(modified);
    setModified(original);
    const tmp = originalFileName;
    setOriginalFileName(modifiedFileName);
    setModifiedFileName(tmp);
  };

  const handleFileUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    target: 'original' | 'modified',
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = (event.target?.result as string) || '';
      if (target === 'original') {
        setOriginal(text);
        setOriginalFileName(file.name);
      } else {
        setModified(text);
        setModifiedFileName(file.name);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleFileDrop = (
    e: React.DragEvent<HTMLDivElement>,
    target: 'original' | 'modified',
  ) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = (event.target?.result as string) || '';
      if (target === 'original') {
        setOriginal(text);
        setOriginalFileName(file.name);
      } else {
        setModified(text);
        setModifiedFileName(file.name);
      }
    };
    reader.readAsText(file);
  };

  // ── Patch actions ──
  const handleCopyPatch = () => {
    const patch = generateUnifiedPatch(
      original,
      modified,
      modifiedFileName || 'file.txt',
      ignoreWhitespace,
      ignoreCase,
    );
    navigator.clipboard.writeText(patch);
    setCopiedPatch(true);
    setTimeout(() => setCopiedPatch(false), 2000);
  };

  const handleDownloadPatch = () => {
    const patch = generateUnifiedPatch(
      original,
      modified,
      modifiedFileName || 'file.txt',
      ignoreWhitespace,
      ignoreCase,
    );
    const blob = new Blob([patch], { type: 'text/x-diff;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${modifiedFileName || 'changes'}.patch`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // ── Toggle Fold ──
  const toggleFold = (foldId: string) => {
    setExpandedFolds((prev) => {
      const next = new Set(prev);
      if (next.has(foldId)) {
        next.delete(foldId);
      } else {
        next.add(foldId);
      }
      return next;
    });
  };

  // ----------------------------- Render helpers -----------------------------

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
      <div
        className="diff-output-scroll"
        role="table"
        aria-label="Unified diff view"
        ref={unifiedScrollRef}
      >
        {unifiedDisplayItems.map((item) => {
          if (item.kind === 'fold') {
            const isExpanded = expandedFolds.has(item.foldId);
            return (
              <React.Fragment key={item.foldId}>
                <div
                  className="diff-fold-banner font-mono"
                  onClick={() => toggleFold(item.foldId)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') toggleFold(item.foldId); }}
                  title="Click to toggle unchanged lines"
                >
                  <ChevronsUpDown className="h-3.5 w-3.5 text-muted-foreground" />
                  <span>
                    {isExpanded
                      ? `Hide ${item.count} unchanged lines (folded)`
                      : `${item.count} unchanged lines hidden - click to expand`}
                  </span>
                </div>
                {isExpanded &&
                  item.lines.map((subLine) =>
                    renderUnifiedLine(subLine.line, subLine.index, gutterWidth, subLine.hunkId),
                  )}
              </React.Fragment>
            );
          }

          return renderUnifiedLine(item.line, item.index, gutterWidth, item.hunkId);
        })}
      </div>
    );
  };

  const renderUnifiedLine = (
    line: (typeof lineDiff)[0],
    index: number,
    gutterWidth: number,
    hunkId?: number,
  ) => {
    const prefix = line.type === 'added' ? '+' : line.type === 'removed' ? '-' : ' ';
    const isActiveHunk = hunkId !== undefined && hunkId === activeHunkIndex;
    const lineClass = `diff-line diff-line-${line.type} ${isActiveHunk ? 'diff-active-hunk' : ''}`;
    const oldNum = line.oldLineNumber ? String(line.oldLineNumber).padStart(gutterWidth) : ' '.repeat(gutterWidth);
    const newNum = line.newLineNumber ? String(line.newLineNumber).padStart(gutterWidth) : ' '.repeat(gutterWidth);
    const wordSegs = unifiedWordDiffs.get(index);
    const contentClass = `diff-content ${wrapLines ? 'whitespace-pre-wrap break-all' : 'whitespace-pre'}`;

    return (
      <div
        key={index}
        id={hunkId !== undefined ? `diff-hunk-${hunkId}` : undefined}
        className={lineClass}
        role="row"
      >
        <span className="diff-gutter-num" role="cell">{oldNum}</span>
        <span className="diff-gutter-num" role="cell">{newNum}</span>
        <span className="diff-prefix" role="cell">{prefix}</span>
        <span className={contentClass} role="cell">
          {wordSegs ? renderWordSegments(wordSegs) : line.content}
        </span>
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
          {sbsDisplayItems.map((item) => renderSbsItem(item, 'left'))}
        </div>
        <div
          className="diff-sbs-pane"
          ref={rightScrollRef}
          onScroll={() => syncScroll('right')}
          role="table"
          aria-label="Modified text"
        >
          {sbsDisplayItems.map((item) => renderSbsItem(item, 'right'))}
        </div>
      </div>
    );
  };

  const renderSbsItem = (item: SbsDisplayItem, side: 'left' | 'right') => {
    if (item.kind === 'fold') {
      const isExpanded = expandedFolds.has(item.foldId);
      return (
        <React.Fragment key={item.foldId}>
          <div
            className="diff-fold-banner font-mono"
            onClick={() => toggleFold(item.foldId)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') toggleFold(item.foldId); }}
            title="Click to toggle unchanged lines"
          >
            <ChevronsUpDown className="h-3.5 w-3.5 text-muted-foreground" />
            <span>
              {isExpanded
                ? `Hide ${item.count} unchanged lines`
                : `${item.count} unchanged lines hidden`}
            </span>
          </div>
          {isExpanded &&
            item.rows.map((subRow) => renderSbsRow(subRow.row, side, subRow.index, subRow.hunkId))}
        </React.Fragment>
      );
    }

    return renderSbsRow(item.row, side, item.index, item.hunkId);
  };

  const renderSbsRow = (
    row: SideBySideRow,
    side: 'left' | 'right',
    key: number,
    hunkId?: number,
  ) => {
    const entry = side === 'left' ? row.left : row.right;
    const isActiveHunk = hunkId !== undefined && hunkId === activeHunkIndex;

    if (!entry) {
      return (
        <div
          key={key}
          id={side === 'left' && hunkId !== undefined ? `diff-hunk-${hunkId}` : undefined}
          className={`diff-line diff-line-placeholder ${isActiveHunk ? 'diff-active-hunk' : ''}`}
          role="row"
        >
          <span className="diff-gutter-num" role="cell">{' '}</span>
          <span className="diff-content" role="cell">&nbsp;</span>
        </div>
      );
    }

    const lineClass = `diff-line diff-line-${entry.type} ${isActiveHunk ? 'diff-active-hunk' : ''}`;
    const lineNum = (side === 'left' ? entry.oldLineNumber : entry.newLineNumber) ?? '';
    const wordSegs = side === 'left' ? row.leftWords : row.rightWords;
    const contentClass = `diff-content ${wrapLines ? 'whitespace-pre-wrap break-all' : 'whitespace-pre'}`;

    return (
      <div
        key={key}
        id={side === 'left' && hunkId !== undefined ? `diff-hunk-${hunkId}` : undefined}
        className={lineClass}
        role="row"
      >
        <span className="diff-gutter-num" role="cell">{lineNum}</span>
        <span className={contentClass} role="cell">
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
      <p className="text-sm font-semibold text-muted-foreground">Paste or load text on both sides to compare</p>
      <p className="text-xs text-muted-foreground/60">Differences, additions, and deletions will be highlighted automatically</p>
    </div>
  );

  const renderIdenticalState = () => (
    <div className="flex flex-col items-center justify-center flex-1 gap-3 p-8 text-center">
      <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-green-500">
        <path d="M20 6 9 17l-5-5" />
      </svg>
      <p className="text-sm font-semibold text-muted-foreground">Texts are completely identical</p>
      <p className="text-xs text-muted-foreground/60">No differences detected across all lines</p>
    </div>
  );

  // ----------------------------- Main render -----------------------------

  return (
    <div className="flex flex-col h-full bg-background">
      {/* Hidden file inputs */}
      <input
        type="file"
        ref={origFileRef}
        onChange={(e) => handleFileUpload(e, 'original')}
        className="hidden"
      />
      <input
        type="file"
        ref={modFileRef}
        onChange={(e) => handleFileUpload(e, 'modified')}
        className="hidden"
      />

      {/* Mobile Header */}
      <div className="lg:hidden bg-card border-b px-4 py-2 flex items-center gap-3 animate-fade-in">
        <SidebarToggle />
        <h2 className="text-lg font-semibold truncate">{toolName}</h2>
        <div className="ml-auto flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={handleClear} className="h-8 w-8 p-0" title="Reset">
            <RotateCcw className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Desktop Header */}
      <div className="hidden lg:block px-6 py-3 border-b animate-fade-in">
        <div className="flex items-center justify-between mb-1">
          <div className="flex items-center gap-3">
            <SidebarToggle />
            <div>
              <h2 className="text-xl font-bold">{toolName}</h2>
              <p className="text-sm text-muted-foreground">{toolDescription}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleSwap}
              disabled={!hasContent}
              title="Swap original and modified texts"
            >
              <ArrowLeftRight className="h-4 w-4 mr-1.5" />
              Swap
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleCopyPatch}
              disabled={!hasChanges}
              title="Copy git-compatible unified patch"
            >
              {copiedPatch ? <Check className="h-4 w-4 mr-1.5 text-green-500" /> : <Copy className="h-4 w-4 mr-1.5" />}
              {copiedPatch ? 'Copied Patch' : 'Copy Patch'}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleDownloadPatch}
              disabled={!hasChanges}
              title="Download .patch file"
            >
              <Download className="h-4 w-4 mr-1.5" />
              Export Patch
            </Button>
            <Button variant="outline" size="sm" onClick={handleClear} title="Clear all text">
              <RotateCcw className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="relative flex-1 overflow-hidden flex flex-col min-h-0 animate-fade-in">
        <ResizableSplit defaultPercent={48} minPercent={25} maxPercent={75}>
          {/* Input Section */}
          <div className="flex-1 p-4 flex flex-col min-h-0">
            <CardHeader className="p-0">
              <div className="px-2 py-1 min-h-[42px] flex items-center justify-between">
                <div>
                  <CardTitle className="text-base">Input Texts</CardTitle>
                  <CardDescription className="text-xs">Paste or upload original and modified text</CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleSwap}
                    className="h-8 text-xs lg:hidden"
                    title="Swap"
                  >
                    <ArrowLeftRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="flex-1 flex flex-col space-y-4 min-h-0 overflow-y-auto px-2 pt-2">
              {/* Original Text Area */}
              <div
                className="space-y-1.5 flex-1 flex flex-col min-h-[140px] flex-shrink-0"
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => handleFileDrop(e, 'original')}
              >
                <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
                  <span className="font-semibold text-foreground truncate max-w-[200px]">
                    Original: {originalFileName}
                  </span>
                  <div className="flex items-center gap-2">
                    <span>{original.length.toLocaleString()} chars</span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => origFileRef.current?.click()}
                      className="h-6 px-2 text-xs"
                      title="Upload file"
                    >
                      <Upload className="h-3 w-3 mr-1" />
                      Load
                    </Button>
                  </div>
                </div>
                <div className="w-full rounded-md border border-border bg-muted/40 p-2.5 flex flex-col flex-1 min-h-[100px]">
                  <Textarea
                    placeholder="Paste original text here or drag and drop a file..."
                    value={original}
                    onChange={(e) => setOriginal(e.target.value)}
                    className="w-full bg-transparent border-0 outline-none p-0 overflow-y-auto scrollbar-thin resize-none h-full flex-1 font-mono text-xs"
                    spellCheck={false}
                  />
                </div>
              </div>

              {/* Modified Text Area */}
              <div
                className="space-y-1.5 flex-1 flex flex-col min-h-[140px] flex-shrink-0"
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => handleFileDrop(e, 'modified')}
              >
                <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
                  <span className="font-semibold text-foreground truncate max-w-[200px]">
                    Modified: {modifiedFileName}
                  </span>
                  <div className="flex items-center gap-2">
                    <span>{modified.length.toLocaleString()} chars</span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => modFileRef.current?.click()}
                      className="h-6 px-2 text-xs"
                      title="Upload file"
                    >
                      <Upload className="h-3 w-3 mr-1" />
                      Load
                    </Button>
                  </div>
                </div>
                <div className="w-full rounded-md border border-border bg-muted/40 p-2.5 flex flex-col flex-1 min-h-[100px]">
                  <Textarea
                    placeholder="Paste modified text here or drag and drop a file..."
                    value={modified}
                    onChange={(e) => setModified(e.target.value)}
                    className="w-full bg-transparent border-0 outline-none p-0 overflow-y-auto scrollbar-thin resize-none h-full flex-1 font-mono text-xs"
                    spellCheck={false}
                  />
                </div>
              </div>

              {/* Parameters / Options */}
              <div className="space-y-3 flex-shrink-0 pt-2 pb-2 border-t border-border">
                <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Comparison Settings
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* View Mode Toggle */}
                  <div className="space-y-1.5">
                    <div className="text-xs font-medium text-muted-foreground">Layout</div>
                    <div className="inline-flex rounded-lg bg-muted/80 p-1 text-muted-foreground border border-border w-full">
                      <button
                        className={`flex-1 inline-flex items-center justify-center rounded-md px-3 py-1 text-xs font-medium transition-all ${
                          viewMode === 'unified'
                            ? 'bg-background text-foreground shadow-sm ring-1 ring-border'
                            : 'hover:text-foreground'
                        }`}
                        onClick={() => setViewMode('unified')}
                      >
                        Unified
                      </button>
                      <button
                        className={`flex-1 inline-flex items-center justify-center rounded-md px-3 py-1 text-xs font-medium transition-all ${
                          viewMode === 'split'
                            ? 'bg-background text-foreground shadow-sm ring-1 ring-border'
                            : 'hover:text-foreground'
                        }`}
                        onClick={() => setViewMode('split')}
                      >
                        Side-by-Side
                      </button>
                    </div>
                  </div>

                  {/* Filter Mode Toggle */}
                  <div className="space-y-1.5">
                    <div className="text-xs font-medium text-muted-foreground flex items-center gap-1">
                      <Filter className="h-3 w-3" />
                      <span>Line Filter</span>
                    </div>
                    <div className="inline-flex rounded-lg bg-muted/80 p-1 text-muted-foreground border border-border w-full">
                      <button
                        className={`flex-1 inline-flex items-center justify-center rounded-md px-2 py-1 text-xs font-medium transition-all ${
                          filterMode === 'all'
                            ? 'bg-background text-foreground shadow-sm ring-1 ring-border'
                            : 'hover:text-foreground'
                        }`}
                        onClick={() => setFilterMode('all')}
                        title="Show all lines"
                      >
                        All
                      </button>
                      <button
                        className={`flex-1 inline-flex items-center justify-center rounded-md px-2 py-1 text-xs font-medium transition-all ${
                          filterMode === 'context3'
                            ? 'bg-background text-foreground shadow-sm ring-1 ring-border'
                            : 'hover:text-foreground'
                        }`}
                        onClick={() => setFilterMode('context3')}
                        title="Show changes with 3 lines of context"
                      >
                        Context
                      </button>
                      <button
                        className={`flex-1 inline-flex items-center justify-center rounded-md px-2 py-1 text-xs font-medium transition-all ${
                          filterMode === 'changes-only'
                            ? 'bg-background text-foreground shadow-sm ring-1 ring-border'
                            : 'hover:text-foreground'
                        }`}
                        onClick={() => setFilterMode('changes-only')}
                        title="Show only modified lines"
                      >
                        Changes Only
                      </button>
                    </div>
                  </div>
                </div>

                {/* Checkboxes */}
                <div className="flex flex-wrap items-center gap-4 pt-1">
                  <label className="flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={ignoreWhitespace}
                      onChange={(e) => setIgnoreWhitespace(e.target.checked)}
                      className="h-3.5 w-3.5 rounded border-border accent-primary"
                    />
                    <span>Ignore Whitespace</span>
                  </label>

                  <label className="flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={ignoreCase}
                      onChange={(e) => setIgnoreCase(e.target.checked)}
                      className="h-3.5 w-3.5 rounded border-border accent-primary"
                    />
                    <span>Ignore Case</span>
                  </label>

                  <label className="flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={wrapLines}
                      onChange={(e) => setWrapLines(e.target.checked)}
                      className="h-3.5 w-3.5 rounded border-border accent-primary"
                    />
                    <WrapText className="h-3 w-3" />
                    <span>Wrap Lines</span>
                  </label>
                </div>
              </div>
            </CardContent>
          </div>

          {/* Output Section */}
          <div className="flex-1 p-4 flex flex-col min-h-0">
            <CardHeader className="p-0">
              <div className="px-2 py-1 min-h-[42px] flex items-center justify-between gap-2 flex-wrap">
                <div>
                  <CardTitle className="text-base">Diff Output</CardTitle>
                  <CardDescription className="text-xs">
                    {hasChanges ? `${activeHunks.length} differences detected` : 'No differences'}
                  </CardDescription>
                </div>

                {/* Diff Navigation Toolbar & Stats */}
                <div className="flex items-center gap-2 flex-wrap ml-auto">
                  {hasContent && hasChanges && (
                    <>
                      {/* Navigation buttons */}
                      <div className="inline-flex items-center rounded-md border border-border bg-background px-1 py-0.5 text-xs font-mono">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={handlePrevChange}
                          className="h-6 w-6 p-0"
                          title="Previous difference"
                          disabled={activeHunks.length === 0}
                        >
                          <ChevronUp className="h-3.5 w-3.5" />
                        </Button>
                        <span className="px-1.5 text-[11px] text-muted-foreground whitespace-nowrap">
                          {activeHunkIndex >= 0 ? `${activeHunkIndex + 1} / ${activeHunks.length}` : `0 / ${activeHunks.length}`}
                        </span>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={handleNextChange}
                          className="h-6 w-6 p-0"
                          title="Next difference"
                          disabled={activeHunks.length === 0}
                        >
                          <ChevronDown className="h-3.5 w-3.5" />
                        </Button>
                      </div>

                      {/* Stats tags */}
                      <div className="flex items-center gap-2 text-xs font-mono">
                        <span className="text-green-500 font-semibold">+{stats.added}</span>
                        <span className="text-red-500 font-semibold">-{stats.removed}</span>
                        <span className="text-muted-foreground hidden sm:inline">{stats.unchanged} same</span>
                        <span className="text-muted-foreground/70 hidden md:inline">{stats.similarity.toFixed(0)}%</span>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent className="flex-1 flex flex-col space-y-2 overflow-hidden min-h-0 px-2 pt-2">
              <div className="w-full flex-1 min-h-[140px] rounded-md border border-border bg-muted/40 flex flex-col overflow-hidden">
                <div className="h-full overflow-y-auto scrollbar-thin">
                  {viewMode === 'unified' ? renderUnifiedView() : renderSideBySideView()}
                </div>
              </div>
            </CardContent>
          </div>
        </ResizableSplit>
      </div>
    </div>
  );
}
