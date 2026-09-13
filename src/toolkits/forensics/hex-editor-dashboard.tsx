'use client';

import React, { useState, useRef, useMemo, useCallback, useEffect } from 'react';
import {
    Upload,
    Download,
    Search,
    ChevronLeft,
    ChevronRight,
    ChevronsLeft,
    ChevronsRight,
    Edit3,
    Eye,
    Check,
    Copy,
    FileCode,
    Undo2,
    Redo2,
    PanelRight,
    X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SidebarToggle } from '@/components/sidebar-toggle';
import {
    pagedHexDump,
    inspectByteAtOffset,
    findByteSequence,
    findAsciiSequence,
    type ByteInspectorData,
} from './utils';

interface HexEditorDashboardProps {
    toolId?: string;
    toolName?: string;
    toolDescription?: string;
}

interface EditRecord {
    offset: number;
    oldVal: number;
    newVal: number;
}

export function HexEditorDashboard({
    toolName = 'Hex Editor & Viewer',
    toolDescription = 'High-performance interactive binary hex viewer and editor with zero-lag chunked rendering',
}: HexEditorDashboardProps) {
    // File and binary state
    const [fileName, setFileName] = useState<string>('sample.bin');
    const [fileType, setFileType] = useState<string>('application/octet-stream');
    const [originalBuffer, setOriginalBuffer] = useState<Uint8Array>(() => {
        // Default sample data (simulating a small binary executable/PNG header)
        const sample = new Uint8Array(512);
        // Add PNG header
        const pngHeader = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
        pngHeader.forEach((b, i) => { sample[i] = b; });
        const ihdr = [0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01, 0x00];
        ihdr.forEach((b, i) => { sample[8 + i] = b; });
        for (let i = 24; i < 512; i++) {
            sample[i] = (i * 37) % 256;
        }
        return sample;
    });

    // Working buffer
    const [buffer, setBuffer] = useState<Uint8Array>(() => new Uint8Array(originalBuffer));
    const [modifiedOffsets, setModifiedOffsets] = useState<Set<number>>(new Set());

    // Undo / Redo stacks
    const [undoStack, setUndoStack] = useState<EditRecord[]>([]);
    const [redoStack, setRedoStack] = useState<EditRecord[]>([]);

    // Viewport and pagination
    const [bytesPerRow, setBytesPerRow] = useState<number>(16);
    const [isAutoCols, setIsAutoCols] = useState<boolean>(false);
    const [rowsPerPage, setRowsPerPage] = useState<number>(50);
    const [currentPage, setCurrentPage] = useState<number>(1);
    const [jumpInput, setJumpInput] = useState<string>('');
    const [showInspector, setShowInspector] = useState<boolean>(true);

    // Editing and selection
    const [isEditMode, setIsEditMode] = useState<boolean>(false);
    const [selectedOffset, setSelectedOffset] = useState<number | null>(0);
    const [editingNibble, setEditingNibble] = useState<'high' | 'low'>('high');

    // Derived statistics
    const totalBytes = buffer.length;

    // Auto-responsive column calculation
    useEffect(() => {
        if (!isAutoCols) return;
        const computeCols = () => {
            const w = window.innerWidth;
            if (w >= 1600) return 32;
            if (w >= 1280) return 24;
            if (w >= 1024) return 16;
            if (w >= 768) return 12;
            return 8;
        };
        const handleResize = () => {
            const nextCols = computeCols();
            setBytesPerRow((prev) => {
                if (prev === nextCols) return prev;
                const anchor = selectedOffset !== null && selectedOffset >= 0 && selectedOffset < totalBytes
                    ? selectedOffset
                    : (currentPage - 1) * rowsPerPage * prev;
                const targetLine = Math.floor(anchor / nextCols);
                const targetPage = Math.floor(targetLine / rowsPerPage) + 1;
                const nextTotalLines = Math.max(1, Math.ceil(totalBytes / nextCols));
                const nextTotalPages = Math.max(1, Math.ceil(nextTotalLines / rowsPerPage));
                setCurrentPage(Math.min(Math.max(1, targetPage), nextTotalPages));
                return nextCols;
            });
        };
        handleResize();
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, [isAutoCols, selectedOffset, totalBytes, currentPage, rowsPerPage]);

    const handleColsChange = (val: string) => {
        let nextCols = bytesPerRow;
        if (val === 'auto') {
            setIsAutoCols(true);
            const w = typeof window !== 'undefined' ? window.innerWidth : 1200;
            nextCols = w >= 1600 ? 32 : w >= 1280 ? 24 : w >= 1024 ? 16 : w >= 768 ? 12 : 8;
        } else {
            setIsAutoCols(false);
            nextCols = Number(val);
        }
        if (nextCols === bytesPerRow) return;
        setBytesPerRow(nextCols);

        // Retain view anchor position
        const anchor = selectedOffset !== null && selectedOffset >= 0 && selectedOffset < totalBytes
            ? selectedOffset
            : (currentPage - 1) * rowsPerPage * bytesPerRow;
        const targetLine = Math.floor(anchor / nextCols);
        const targetPage = Math.floor(targetLine / rowsPerPage) + 1;
        const nextTotalLines = Math.max(1, Math.ceil(totalBytes / nextCols));
        const nextTotalPages = Math.max(1, Math.ceil(nextTotalLines / rowsPerPage));
        setCurrentPage(Math.min(Math.max(1, targetPage), nextTotalPages));
    };

    const handleRowsChange = (val: number) => {
        if (val === rowsPerPage) return;
        setRowsPerPage(val);

        // Retain view anchor position
        const anchor = selectedOffset !== null && selectedOffset >= 0 && selectedOffset < totalBytes
            ? selectedOffset
            : (currentPage - 1) * rowsPerPage * bytesPerRow;
        const targetLine = Math.floor(anchor / bytesPerRow);
        const targetPage = Math.floor(targetLine / val) + 1;
        const nextTotalLines = Math.max(1, Math.ceil(totalBytes / bytesPerRow));
        const nextTotalPages = Math.max(1, Math.ceil(nextTotalLines / val));
        setCurrentPage(Math.min(Math.max(1, targetPage), nextTotalPages));
    };

    // Search state
    const [searchType, setSearchType] = useState<'ascii' | 'hex'>('ascii');
    const [searchQuery, setSearchQuery] = useState<string>('');
    const [searchMatches, setSearchMatches] = useState<number[]>([]);
    const [currentMatchIndex, setCurrentMatchIndex] = useState<number>(-1);

    // Notification / Copy state
    const [copied, setCopied] = useState<boolean>(false);

    const fileInputRef = useRef<HTMLInputElement>(null);

    // Derived statistics
    const totalLines = Math.max(1, Math.ceil(totalBytes / bytesPerRow));
    const totalPages = Math.max(1, Math.ceil(totalLines / rowsPerPage));

    // Keep currentPage in valid bounds
    useEffect(() => {
        if (currentPage > totalPages) {
            setCurrentPage(totalPages);
        }
    }, [totalPages, currentPage]);

    // Active page data
    const pageData = useMemo(() => {
        return pagedHexDump(buffer, {
            bytesPerLine: bytesPerRow,
            maxLines: rowsPerPage,
            page: currentPage,
        });
    }, [buffer, bytesPerRow, rowsPerPage, currentPage]);

    // Selected byte inspector
    const inspectorData: ByteInspectorData | null = useMemo(() => {
        if (selectedOffset === null || selectedOffset < 0 || selectedOffset >= buffer.length) {
            return null;
        }
        return inspectByteAtOffset(buffer, selectedOffset);
    }, [buffer, selectedOffset]);

    // File loading handler
    const handleFileUpload = useCallback((file: File) => {
        const reader = new FileReader();
        reader.onload = (e) => {
            const arrayBuffer = e.target?.result as ArrayBuffer;
            if (arrayBuffer) {
                const uint8 = new Uint8Array(arrayBuffer);
                setOriginalBuffer(uint8);
                setBuffer(new Uint8Array(uint8));
                setFileName(file.name);
                setFileType(file.type || 'application/octet-stream');
                setModifiedOffsets(new Set());
                setUndoStack([]);
                setRedoStack([]);
                setCurrentPage(1);
                setSelectedOffset(0);
                setSearchMatches([]);
                setCurrentMatchIndex(-1);
            }
        };
        reader.readAsArrayBuffer(file);
    }, []);

    const onDropFile = useCallback(
        (e: React.DragEvent<HTMLDivElement>) => {
            e.preventDefault();
            if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                handleFileUpload(e.dataTransfer.files[0]);
            }
        },
        [handleFileUpload]
    );

    // Jump to byte offset or page
    const handleJump = useCallback(() => {
        const trimmed = jumpInput.trim();
        if (!trimmed) return;

        let targetOffset = 0;
        if (trimmed.startsWith('0x') || trimmed.startsWith('0X')) {
            targetOffset = parseInt(trimmed.slice(2), 16);
        } else {
            targetOffset = parseInt(trimmed, 10);
        }

        if (isNaN(targetOffset) || targetOffset < 0) return;
        targetOffset = Math.min(targetOffset, totalBytes - 1);

        const targetLine = Math.floor(targetOffset / bytesPerRow);
        const targetPage = Math.floor(targetLine / rowsPerPage) + 1;

        setCurrentPage(Math.min(targetPage, totalPages));
        setSelectedOffset(targetOffset);
        setJumpInput('');
    }, [jumpInput, totalBytes, bytesPerRow, rowsPerPage, totalPages]);

    // Search execution
    const handleSearch = useCallback(() => {
        const query = searchQuery.trim();
        if (!query) {
            setSearchMatches([]);
            setCurrentMatchIndex(-1);
            return;
        }

        let matches: number[] = [];
        if (searchType === 'ascii') {
            matches = findAsciiSequence(buffer, query, false, 200);
        } else {
            // Hex byte string search (e.g. "4D 5A" or "4D5A")
            const cleanHex = query.replace(/[^0-9a-fA-F]/g, '');
            if (cleanHex.length >= 2 && cleanHex.length % 2 === 0) {
                const pat: number[] = [];
                for (let i = 0; i < cleanHex.length; i += 2) {
                    pat.push(parseInt(cleanHex.slice(i, i + 2), 16));
                }
                matches = findByteSequence(buffer, pat, 200);
            }
        }

        setSearchMatches(matches);
        if (matches.length > 0) {
            setCurrentMatchIndex(0);
            const first = matches[0];
            setSelectedOffset(first);
            const targetLine = Math.floor(first / bytesPerRow);
            const targetPage = Math.floor(targetLine / rowsPerPage) + 1;
            setCurrentPage(targetPage);
        } else {
            setCurrentMatchIndex(-1);
        }
    }, [searchQuery, searchType, buffer, bytesPerRow, rowsPerPage]);

    const navigateMatch = (direction: 'next' | 'prev') => {
        if (searchMatches.length === 0) return;
        let nextIdx = direction === 'next' ? currentMatchIndex + 1 : currentMatchIndex - 1;
        if (nextIdx >= searchMatches.length) nextIdx = 0;
        if (nextIdx < 0) nextIdx = searchMatches.length - 1;

        setCurrentMatchIndex(nextIdx);
        const targetOffset = searchMatches[nextIdx];
        setSelectedOffset(targetOffset);
        const targetLine = Math.floor(targetOffset / bytesPerRow);
        const targetPage = Math.floor(targetLine / rowsPerPage) + 1;
        setCurrentPage(targetPage);
    };

    // Byte modification
    const modifyByte = useCallback(
        (offset: number, newVal: number) => {
            if (offset < 0 || offset >= buffer.length) return;
            const oldVal = buffer[offset];
            if (oldVal === newVal) return;

            const nextBuf = new Uint8Array(buffer);
            nextBuf[offset] = newVal;
            setBuffer(nextBuf);

            const nextModified = new Set(modifiedOffsets);
            if (nextBuf[offset] === originalBuffer[offset]) {
                nextModified.delete(offset);
            } else {
                nextModified.add(offset);
            }
            setModifiedOffsets(nextModified);

            setUndoStack((prev) => [...prev, { offset, oldVal, newVal }]);
            setRedoStack([]);
        },
        [buffer, originalBuffer, modifiedOffsets]
    );

    const handleUndo = () => {
        if (undoStack.length === 0) return;
        const last = undoStack[undoStack.length - 1];
        setUndoStack((prev) => prev.slice(0, -1));

        const nextBuf = new Uint8Array(buffer);
        nextBuf[last.offset] = last.oldVal;
        setBuffer(nextBuf);

        const nextModified = new Set(modifiedOffsets);
        if (last.oldVal === originalBuffer[last.offset]) {
            nextModified.delete(last.offset);
        } else {
            nextModified.add(last.offset);
        }
        setModifiedOffsets(nextModified);
        setSelectedOffset(last.offset);
        setRedoStack((prev) => [...prev, last]);
    };

    const handleRedo = () => {
        if (redoStack.length === 0) return;
        const last = redoStack[redoStack.length - 1];
        setRedoStack((prev) => prev.slice(0, -1));

        const nextBuf = new Uint8Array(buffer);
        nextBuf[last.offset] = last.newVal;
        setBuffer(nextBuf);

        const nextModified = new Set(modifiedOffsets);
        if (last.newVal === originalBuffer[last.offset]) {
            nextModified.delete(last.offset);
        } else {
            nextModified.add(last.offset);
        }
        setModifiedOffsets(nextModified);
        setSelectedOffset(last.offset);
        setUndoStack((prev) => [...prev, last]);
    };

    const handleResetAll = () => {
        setBuffer(new Uint8Array(originalBuffer));
        setModifiedOffsets(new Set());
        setUndoStack([]);
        setRedoStack([]);
    };

    // Keyboard input in Edit Mode
    const handleKeyDown = useCallback(
        (e: React.KeyboardEvent<HTMLDivElement>) => {
            if (selectedOffset === null || !isEditMode) return;

            // Navigation keys
            if (e.key === 'ArrowRight') {
                e.preventDefault();
                if (selectedOffset < totalBytes - 1) setSelectedOffset(selectedOffset + 1);
                return;
            }
            if (e.key === 'ArrowLeft') {
                e.preventDefault();
                if (selectedOffset > 0) setSelectedOffset(selectedOffset - 1);
                return;
            }
            if (e.key === 'ArrowDown') {
                e.preventDefault();
                if (selectedOffset + bytesPerRow < totalBytes) setSelectedOffset(selectedOffset + bytesPerRow);
                return;
            }
            if (e.key === 'ArrowUp') {
                e.preventDefault();
                if (selectedOffset - bytesPerRow >= 0) setSelectedOffset(selectedOffset - bytesPerRow);
                return;
            }

            // Hex typing (0-9, a-f)
            const key = e.key.toUpperCase();
            if (/^[0-9A-F]$/.test(key)) {
                e.preventDefault();
                const hexVal = parseInt(key, 16);
                const currentByte = buffer[selectedOffset];

                if (editingNibble === 'high') {
                    const newHigh = (hexVal << 4) | (currentByte & 0x0f);
                    modifyByte(selectedOffset, newHigh);
                    setEditingNibble('low');
                } else {
                    const newLow = (currentByte & 0xf0) | hexVal;
                    modifyByte(selectedOffset, newLow);
                    setEditingNibble('high');
                    // Advance to next byte
                    if (selectedOffset < totalBytes - 1) {
                        setSelectedOffset(selectedOffset + 1);
                    }
                }
            }
        },
        [selectedOffset, isEditMode, totalBytes, bytesPerRow, buffer, editingNibble, modifyByte]
    );

    // Export edited binary file
    const handleDownload = () => {
        const blob = new Blob([buffer.buffer as ArrayBuffer], { type: fileType });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        const extMatch = fileName.match(/\.[^.]+$/);
        const ext = extMatch ? extMatch[0] : '';
        const base = ext ? fileName.slice(0, -ext.length) : fileName;
        a.download = modifiedOffsets.size > 0 ? `${base}_modified${ext}` : fileName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    // Copy current page hex dump
    const handleCopyPage = () => {
        navigator.clipboard.writeText(pageData.dump);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    // Format human-readable file size
    const formatSize = (bytes: number) => {
        if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
        if (bytes >= 1024) return `${(bytes / 1024).toFixed(2)} KB`;
        return `${bytes} B`;
    };

    return (
        <div
            className="flex flex-col h-full bg-background outline-none"
            tabIndex={0}
            onKeyDown={handleKeyDown}
        >
            {/* Header */}
            <div className="px-4 py-3 border-b flex flex-wrap items-center justify-between gap-3 bg-card">
                <div className="flex items-center gap-3">
                    <SidebarToggle />
                    <div>
                        <h2 className="text-lg font-bold">{toolName}</h2>
                        <p className="text-xs text-muted-foreground">{toolDescription}</p>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <input
                        type="file"
                        ref={fileInputRef}
                        onChange={(e) => {
                            if (e.target.files && e.target.files[0]) {
                                handleFileUpload(e.target.files[0]);
                            }
                        }}
                        className="hidden"
                    />

                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => fileInputRef.current?.click()}
                        className="h-8 gap-1.5"
                    >
                        <Upload className="h-3.5 w-3.5" />
                        <span>Open File</span>
                    </Button>

                    <Button
                        variant={isEditMode ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => setIsEditMode(!isEditMode)}
                        className="h-8 gap-1.5"
                    >
                        {isEditMode ? <Edit3 className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                        <span>{isEditMode ? 'Edit Mode ON' : 'View Mode'}</span>
                    </Button>

                    <Button
                        variant="outline"
                        size="sm"
                        onClick={handleDownload}
                        className="h-8 gap-1.5"
                    >
                        <Download className="h-3.5 w-3.5" />
                        <span>Export Binary</span>
                    </Button>
                </div>
            </div>

            {/* Main Content Layout */}
            <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
                {/* Left Area: Controls, Search, Hex Grid */}
                <div className="flex-1 flex flex-col min-w-0 min-h-0 border-r border-border">
                    {/* Toolbar Row 1: Navigation, Jump, Search */}
                    <div className="px-3 py-2 border-b bg-muted/20 flex items-center gap-2 text-xs overflow-x-auto">
                        {/* Pagination controls */}
                        <div className="flex items-center gap-1 shrink-0">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setCurrentPage(1)}
                                disabled={currentPage <= 1}
                                className="h-7 w-7 p-0"
                            >
                                <ChevronsLeft className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                                disabled={currentPage <= 1}
                                className="h-7 w-7 p-0"
                            >
                                <ChevronLeft className="h-3.5 w-3.5" />
                            </Button>

                            <span className="font-mono px-2 py-0.5 bg-card border rounded text-xs whitespace-nowrap">
                                Page {currentPage.toLocaleString()} / {totalPages.toLocaleString()}
                            </span>

                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                                disabled={currentPage >= totalPages}
                                className="h-7 w-7 p-0"
                            >
                                <ChevronRight className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setCurrentPage(totalPages)}
                                disabled={currentPage >= totalPages}
                                className="h-7 w-7 p-0"
                            >
                                <ChevronsRight className="h-3.5 w-3.5" />
                            </Button>
                        </div>

                        <div className="w-px h-5 bg-border shrink-0" />

                        {/* Jump to offset */}
                        <div className="flex items-center gap-1 shrink-0">
                            <input
                                type="text"
                                placeholder="Jump to 0x..."
                                value={jumpInput}
                                onChange={(e) => setJumpInput(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') handleJump();
                                }}
                                className="h-7 w-28 px-2 text-xs font-mono bg-background border rounded outline-none focus:ring-1 focus:ring-primary"
                            />
                            <Button variant="secondary" size="sm" onClick={handleJump} className="h-7 px-2 text-xs">
                                Jump
                            </Button>
                        </div>

                        <div className="w-px h-5 bg-border shrink-0" />

                        {/* Search bar */}
                        <div className="flex items-center gap-1 shrink-0">
                            <select
                                value={searchType}
                                onChange={(e) => setSearchType(e.target.value as 'ascii' | 'hex')}
                                className="h-7 px-1.5 text-xs bg-background border rounded outline-none"
                            >
                                <option value="ascii">Text</option>
                                <option value="hex">Hex</option>
                            </select>
                            <input
                                type="text"
                                placeholder={searchType === 'ascii' ? 'Search...' : '4D 5A...'}
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') handleSearch();
                                }}
                                className="h-7 w-28 px-2 text-xs font-mono bg-background border rounded outline-none focus:ring-1 focus:ring-primary"
                            />
                            <Button variant="secondary" size="sm" onClick={handleSearch} className="h-7 w-7 p-0">
                                <Search className="h-3 w-3" />
                            </Button>

                            {searchMatches.length > 0 && (
                                <div className="flex items-center gap-0.5 text-[11px] font-mono text-muted-foreground ml-0.5">
                                    <span>{currentMatchIndex + 1}/{searchMatches.length}</span>
                                    <Button variant="ghost" size="sm" onClick={() => navigateMatch('prev')} className="h-6 w-6 p-0">
                                        <ChevronLeft className="h-3 w-3" />
                                    </Button>
                                    <Button variant="ghost" size="sm" onClick={() => navigateMatch('next')} className="h-6 w-6 p-0">
                                        <ChevronRight className="h-3 w-3" />
                                    </Button>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Toolbar Row 2: Display Settings + Actions */}
                    <div className="px-3 py-1.5 border-b bg-muted/10 flex items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-3">
                            <div className="flex items-center gap-1.5">
                                <span className="text-muted-foreground text-[11px] font-medium">Cols:</span>
                                <select
                                    value={isAutoCols ? 'auto' : bytesPerRow}
                                    onChange={(e) => handleColsChange(e.target.value)}
                                    className="h-7 px-2 text-xs bg-background border rounded outline-none font-medium text-foreground"
                                >
                                    <option value="auto">Auto</option>
                                    <option value={8}>8</option>
                                    <option value={12}>12</option>
                                    <option value={16}>16</option>
                                    <option value={20}>20</option>
                                    <option value={24}>24</option>
                                    <option value={32}>32</option>
                                </select>
                            </div>

                            <div className="flex items-center gap-1.5">
                                <span className="text-muted-foreground text-[11px] font-medium">Rows:</span>
                                <select
                                    value={rowsPerPage}
                                    onChange={(e) => handleRowsChange(Number(e.target.value))}
                                    className="h-7 px-2 text-xs bg-background border rounded outline-none font-medium text-foreground"
                                >
                                    <option value={25}>25</option>
                                    <option value={50}>50</option>
                                    <option value={100}>100</option>
                                    <option value={200}>200</option>
                                    <option value={500}>500</option>
                                </select>
                            </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                            <Button variant="ghost" size="sm" onClick={handleCopyPage} className="h-7 px-2 text-xs gap-1">
                                {copied ? <Check className="h-3 w-3 text-green-500" /> : <Copy className="h-3 w-3" />}
                                <span>Copy Page</span>
                            </Button>

                            <Button
                                variant={showInspector ? 'secondary' : 'ghost'}
                                size="sm"
                                onClick={() => setShowInspector(!showInspector)}
                                className="h-7 px-2 text-xs gap-1"
                                title={showInspector ? 'Hide Data Inspector' : 'Show Data Inspector'}
                            >
                                <PanelRight className="h-3.5 w-3.5" />
                                <span>Inspector</span>
                            </Button>
                        </div>
                    </div>

                    {/* Edit mode toolbar (when in edit mode) */}
                    {isEditMode && (
                        <div className="px-3 py-1.5 bg-muted/40 border-b border-border border-l-2 border-l-primary flex items-center justify-between text-xs text-foreground transition-colors gap-3">
                            <div className="flex items-center gap-2 min-w-0">
                                <span className="font-semibold flex items-center gap-1.5 text-foreground shrink-0">
                                    <span className="inline-block w-2 h-2 rounded-full bg-primary animate-pulse" />
                                    Edit Mode:
                                </span>
                                <span className="text-muted-foreground text-[11px] truncate">
                                    Click a byte or press 0-9 / A-F to edit. Use arrows to navigate.
                                </span>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                                <span className="font-mono text-[11px] font-medium text-foreground bg-background px-2 py-0.5 rounded border border-border shrink-0">
                                    {modifiedOffsets.size} modified bytes
                                </span>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={handleUndo}
                                    disabled={undoStack.length === 0}
                                    className="h-6 px-2 text-[11px] gap-1 shrink-0"
                                >
                                    <Undo2 className="h-3 w-3" /> Undo
                                </Button>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={handleRedo}
                                    disabled={redoStack.length === 0}
                                    className="h-6 px-2 text-[11px] gap-1 shrink-0"
                                >
                                    <Redo2 className="h-3 w-3" /> Redo
                                </Button>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={handleResetAll}
                                    disabled={modifiedOffsets.size === 0}
                                    className="h-6 px-2 text-[11px] text-destructive hover:bg-destructive/10 font-medium shrink-0"
                                >
                                    Reset All
                                </Button>
                            </div>
                        </div>
                    )}

                    {/* Hex Dump Table Viewport */}
                    <div
                        className="flex-1 overflow-auto p-4 font-mono text-xs select-text bg-muted/10 leading-relaxed"
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={onDropFile}
                    >
                        <div className="inline-block min-w-max">
                            {/* Table Header */}
                            <div className="flex items-center text-muted-foreground font-semibold pb-1.5 mb-2 border-b border-border/60 flex-nowrap">
                                <span className="w-24 shrink-0 select-none text-muted-foreground/80">Offset</span>
                                <div className="flex items-center shrink-0">
                                    {Array.from({ length: bytesPerRow }).map((_, c) => (
                                        <span
                                            key={c}
                                            className={`w-7 text-center text-muted-foreground/80 select-none ${(c + 1) % 8 === 0 && c + 1 < bytesPerRow ? 'mr-3' : 'mr-1'
                                                }`}
                                        >
                                            {c.toString(16).toUpperCase().padStart(2, '0')}
                                        </span>
                                    ))}
                                </div>
                                <div className="border-l border-border/60 ml-4 pl-4 shrink-0">
                                    <span className="text-left font-semibold text-muted-foreground/80 select-none">
                                        Decoded ASCII
                                    </span>
                                </div>
                            </div>

                            {/* Paged Lines */}
                            {Array.from({ length: pageData.linesInPage }).map((_, lineIdx) => {
                                const lineOffset = pageData.startOffset + lineIdx * bytesPerRow;
                                const offsetHex = lineOffset.toString(16).toUpperCase().padStart(8, '0');

                                return (
                                    <div
                                        key={lineIdx}
                                        className="flex items-center py-0.5 hover:bg-muted/40 rounded transition-colors group flex-nowrap"
                                    >
                                        {/* Offset column */}
                                        <span className="w-24 shrink-0 text-muted-foreground font-semibold select-none">
                                            {offsetHex}
                                        </span>

                                        {/* Hex bytes columns */}
                                        <div className="flex items-center shrink-0">
                                            {Array.from({ length: bytesPerRow }).map((_, colIdx) => {
                                                const byteOffset = lineOffset + colIdx;
                                                const inBounds = byteOffset < totalBytes;
                                                const byteVal = inBounds ? buffer[byteOffset] : null;
                                                const isSelected = selectedOffset === byteOffset;
                                                const isModified = modifiedOffsets.has(byteOffset);
                                                const isMatch = searchMatches.includes(byteOffset);
                                                const groupMargin = (colIdx + 1) % 8 === 0 && colIdx + 1 < bytesPerRow ? 'mr-3' : 'mr-1';

                                                if (!inBounds) {
                                                    return (
                                                        <span key={colIdx} className={`w-7 text-center text-muted-foreground/30 font-mono ${groupMargin}`}>
                                                            ..
                                                        </span>
                                                    );
                                                }

                                                return (
                                                    <button
                                                        key={colIdx}
                                                        type="button"
                                                        onClick={() => {
                                                            setSelectedOffset(byteOffset);
                                                            setEditingNibble('high');
                                                        }}
                                                        className={`w-7 h-5 text-center rounded transition-all select-none font-mono ${groupMargin}
                                                            ${isSelected ? 'bg-primary text-primary-foreground font-bold ring-1 ring-primary/80 ring-offset-1 ring-offset-background' : ''}
                                                            ${isModified && !isSelected ? 'bg-primary/20 text-primary font-bold border border-primary/50' : ''}
                                                            ${isMatch && !isSelected ? 'bg-blue-100 dark:bg-blue-950/60 text-blue-900 dark:text-blue-200 ring-1 ring-blue-500 font-bold' : ''}
                                                            ${!isSelected && !isModified && !isMatch ? 'hover:bg-muted-foreground/20' : ''}
                                                        `}
                                                    >
                                                        {byteVal !== null ? byteVal.toString(16).toUpperCase().padStart(2, '0') : ''}
                                                    </button>
                                                );
                                            })}
                                        </div>

                                        {/* ASCII characters column */}
                                        <div className="border-l border-border/60 ml-4 pl-4 flex items-center shrink-0">
                                            {Array.from({ length: bytesPerRow }).map((_, colIdx) => {
                                                const byteOffset = lineOffset + colIdx;
                                                const inBounds = byteOffset < totalBytes;
                                                const byteVal = inBounds ? buffer[byteOffset] : null;
                                                const isSelected = selectedOffset === byteOffset;
                                                const isModified = modifiedOffsets.has(byteOffset);

                                                if (!inBounds || byteVal === null) {
                                                    return <span key={colIdx} className="w-3 text-center text-muted-foreground/30 font-mono"> </span>;
                                                }

                                                const char = byteVal >= 32 && byteVal <= 126 ? String.fromCharCode(byteVal) : '.';

                                                return (
                                                    <button
                                                        key={colIdx}
                                                        type="button"
                                                        onClick={() => {
                                                            setSelectedOffset(byteOffset);
                                                            setEditingNibble('high');
                                                        }}
                                                        className={`w-3 h-5 text-center rounded select-none font-mono
                                                            ${isSelected ? 'bg-primary text-primary-foreground font-bold' : ''}
                                                            ${isModified && !isSelected ? 'text-primary font-bold bg-primary/20 rounded px-0.5' : ''}
                                                            ${!isSelected && !isModified ? 'hover:bg-muted-foreground/20' : ''}
                                                        `}
                                                    >
                                                        {char}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* Bottom Status Bar */}
                    <div className="px-4 py-1.5 border-t bg-card text-[11px] flex flex-wrap items-center justify-between gap-3 text-muted-foreground font-mono">
                        <div className="flex items-center gap-1.5">
                            <span>File: <strong className="text-foreground">{fileName}</strong></span>
                            <span className="text-border">|</span>
                            <span>Size: <strong className="text-foreground">{formatSize(totalBytes)}</strong> ({totalBytes.toLocaleString()} bytes)</span>
                            <span className="text-border">|</span>
                            <span>Lines: <strong className="text-foreground">{totalLines.toLocaleString()}</strong></span>
                        </div>

                        <div className="flex items-center gap-3">
                            <span>
                                Viewport: 0x{pageData.startOffset.toString(16).toUpperCase().padStart(8, '0')} - 0x{Math.max(0, pageData.endOffset - 1).toString(16).toUpperCase().padStart(8, '0')}
                            </span>
                            {selectedOffset !== null && (
                                <span>
                                    Cursor: <strong>0x{selectedOffset.toString(16).toUpperCase().padStart(8, '0')}</strong> ({selectedOffset})
                                </span>
                            )}
                        </div>
                    </div>
                </div>

                {/* Right Area: Data Inspector & Metadata Sidebar */}
                {showInspector && (
                    <div className="w-full lg:w-72 shrink-0 bg-card border-t lg:border-t-0 lg:border-l border-border p-4 flex flex-col gap-4 overflow-y-auto">
                        <div className="flex items-center justify-between">
                            <div>
                                <h3 className="text-sm font-semibold mb-0.5">Data Inspector</h3>
                                <p className="text-[11px] text-muted-foreground">Values at current selection</p>
                            </div>
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setShowInspector(false)}
                                className="h-6 w-6 p-0 text-muted-foreground hover:text-foreground shrink-0"
                                title="Close Inspector"
                            >
                                <X className="h-3.5 w-3.5" />
                            </Button>
                        </div>

                        {inspectorData ? (
                            <div className="space-y-3 font-mono text-xs">
                                <div className="p-2.5 rounded-md border bg-muted/30 space-y-0.5">
                                    <div className="text-[10px] uppercase tracking-wider text-muted-foreground/80">Selected Offset</div>
                                    <div className="font-bold text-sm text-primary tabular-nums">{inspectorData.hexOffset}</div>
                                    <div className="text-[10px] text-muted-foreground tabular-nums">Decimal: {inspectorData.offset.toLocaleString()}</div>
                                </div>

                                <div className="space-y-0">
                                    <div className="flex justify-between py-1.5 px-1.5 border-b border-border/30 rounded-sm hover:bg-muted/30 transition-colors">
                                        <span className="text-muted-foreground">ASCII Char:</span>
                                        <span className="font-bold tabular-nums">'{inspectorData.ascii}'</span>
                                    </div>
                                    <div className="flex justify-between py-1.5 px-1.5 border-b border-border/30 rounded-sm bg-muted/15 hover:bg-muted/30 transition-colors">
                                        <span className="text-muted-foreground">Binary:</span>
                                        <span className="font-bold tabular-nums">{inspectorData.binary}</span>
                                    </div>
                                    <div className="flex justify-between py-1.5 px-1.5 border-b border-border/30 rounded-sm hover:bg-muted/30 transition-colors">
                                        <span className="text-muted-foreground">uint8 (byte):</span>
                                        <span className="font-bold tabular-nums">{inspectorData.uint8}</span>
                                    </div>
                                    <div className="flex justify-between py-1.5 px-1.5 border-b border-border/30 rounded-sm bg-muted/15 hover:bg-muted/30 transition-colors">
                                        <span className="text-muted-foreground">int8:</span>
                                        <span className="font-bold tabular-nums">{inspectorData.int8}</span>
                                    </div>
                                    <div className="flex justify-between py-1.5 px-1.5 border-b border-border/30 rounded-sm hover:bg-muted/30 transition-colors">
                                        <span className="text-muted-foreground">uint16 (LE):</span>
                                        <span className="font-bold tabular-nums">{inspectorData.uint16LE}</span>
                                    </div>
                                    <div className="flex justify-between py-1.5 px-1.5 border-b border-border/30 rounded-sm bg-muted/15 hover:bg-muted/30 transition-colors">
                                        <span className="text-muted-foreground">uint16 (BE):</span>
                                        <span className="font-bold tabular-nums">{inspectorData.uint16BE}</span>
                                    </div>
                                    <div className="flex justify-between py-1.5 px-1.5 border-b border-border/30 rounded-sm hover:bg-muted/30 transition-colors">
                                        <span className="text-muted-foreground">uint32 (LE):</span>
                                        <span className="font-bold tabular-nums">{inspectorData.uint32LE}</span>
                                    </div>
                                    <div className="flex justify-between py-1.5 px-1.5 border-b border-border/30 rounded-sm bg-muted/15 hover:bg-muted/30 transition-colors">
                                        <span className="text-muted-foreground">uint32 (BE):</span>
                                        <span className="font-bold tabular-nums">{inspectorData.uint32BE}</span>
                                    </div>
                                    <div className="flex justify-between py-1.5 px-1.5 border-b border-border/30 rounded-sm hover:bg-muted/30 transition-colors">
                                        <span className="text-muted-foreground">float32 (LE):</span>
                                        <span className="font-bold tabular-nums">{inspectorData.float32LE.toFixed(4)}</span>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div className="flex-1 flex flex-col items-center justify-center p-6 text-center text-muted-foreground text-xs">
                                <FileCode className="h-8 w-8 mb-2 opacity-30" />
                                <span>Click any byte in the table to inspect its multi-type representation</span>
                            </div>
                        )}

                        {/* Quick Sample / Drop zone */}
                        <div className="mt-auto pt-4 border-t space-y-2">
                            <Button
                                variant="secondary"
                                size="sm"
                                onClick={() => {
                                    // Create sample 64KB executable-like pattern
                                    const size = 64 * 1024;
                                    const buf = new Uint8Array(size);
                                    buf[0] = 0x4d; // 'M'
                                    buf[1] = 0x5a; // 'Z'
                                    for (let i = 2; i < size; i++) {
                                        buf[i] = (i * 13) % 256;
                                    }
                                    setOriginalBuffer(buf);
                                    setBuffer(new Uint8Array(buf));
                                    setFileName('test_64kb.bin');
                                    setModifiedOffsets(new Set());
                                    setCurrentPage(1);
                                    setSelectedOffset(0);
                                }}
                                className="w-full text-xs h-7"
                            >
                                Load 64KB Sample
                            </Button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
