'use client';

/**
 * ResizableSplit — A lightweight, reusable resizable split panel.
 *
 * When the workspace is wide enough: renders two children side by side with a draggable divider.
 * In a narrow workspace: stacks children vertically (no divider).
 *
 * Usage:
 *   <ResizableSplit defaultPercent={50} minPercent={25} maxPercent={75}>
 *     <InputPanel />
 *     <OutputPanel />
 *   </ResizableSplit>
 */

import React, { useState, useRef, useEffect, useCallback } from 'react';

interface ResizableSplitProps {
  children: [React.ReactNode, React.ReactNode];
  /** Initial width of the first panel as a percentage (default: 50) */
  defaultPercent?: number;
  /** Minimum width of the first panel as a percentage (default: 25) */
  minPercent?: number;
  /** Maximum width of the first panel as a percentage (default: 75) */
  maxPercent?: number;
  /** Additional className for the root container */
  className?: string;
}

export function ResizableSplit({
  children,
  defaultPercent = 50,
  minPercent = 25,
  maxPercent = 75,
  className = '',
}: ResizableSplitProps) {
  const [splitPercent, setSplitPercent] = useState(defaultPercent);
  const isDragging = useRef(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    isDragging.current = true;
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
  }, []);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging.current || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const pct = Math.min(
        Math.max((x / rect.width) * 100, minPercent),
        maxPercent,
      );
      setSplitPercent(pct);
    };

    const handleMouseUp = () => {
      if (isDragging.current) {
        isDragging.current = false;
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
      }
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      handleMouseUp();
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [minPercent, maxPercent]);

  const [first, second] = children;

  return (
    <div ref={containerRef} className={`resizable-split-root ${className}`}>
      {/* First panel */}
      <div className="resizable-split-panel resizable-split-first" style={{ flex: `0 0 clamp(18rem, ${splitPercent}%, calc(100% - 18.5rem))` }}>
        {first}
      </div>

      {/* Draggable divider — hidden on mobile */}
      <div
        className="resizable-divider"
        role="separator"
        aria-label="Resize input and output"
        aria-orientation="vertical"
        aria-valuemin={minPercent}
        aria-valuemax={maxPercent}
        aria-valuenow={Math.round(splitPercent)}
        tabIndex={0}
        onMouseDown={handleMouseDown}
        onKeyDown={event => {
          if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
          event.preventDefault();
          setSplitPercent(current => Math.min(maxPercent, Math.max(minPercent, current + (event.key === 'ArrowLeft' ? -5 : 5))));
        }}
      >
        <div className="resizable-divider-handle" />
      </div>

      {/* Second panel */}
      <div className="resizable-split-panel resizable-split-second" style={{ flex: 1 }}>
        {second}
      </div>
    </div>
  );
}
