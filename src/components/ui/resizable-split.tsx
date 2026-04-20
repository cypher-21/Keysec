'use client';

/**
 * ResizableSplit — A lightweight, reusable resizable split panel.
 *
 * On desktop (≥ md): renders two children side by side with a draggable divider.
 * On mobile (< md): stacks children vertically (no divider).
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
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [minPercent, maxPercent]);

  const [first, second] = children;

  return (
    <div ref={containerRef} className={`resizable-split-root ${className}`}>
      {/* First panel */}
      <div className="resizable-split-panel resizable-split-first" style={{ flex: `0 0 ${splitPercent}%` }}>
        {first}
      </div>

      {/* Draggable divider — hidden on mobile */}
      <div className="resizable-divider" onMouseDown={handleMouseDown}>
        <div className="resizable-divider-handle" />
      </div>

      {/* Second panel */}
      <div className="resizable-split-panel resizable-split-second" style={{ flex: 1 }}>
        {second}
      </div>
    </div>
  );
}
