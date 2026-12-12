"use client";

import React, { useMemo, useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import NProgress from 'nprogress';
import type { DiscoveryCategory, ToolSummary } from '@/core/discovery';
import { TopNavbar } from '@/components/TopNavbar';
import { CommandPalette } from '@/components/command-palette';

import { useRecentTools } from '@/hooks/use-recent-tools';
import { useFavorites } from '@/hooks/use-favorites';
import { useKeyboardShortcuts } from '@/hooks/use-keyboard-shortcuts';
import { cn } from '@/lib/utils';
import { categoryIcons, categoryColors } from '@/lib/category-ui';
import {
    Search, Hash, Package,
    Shield, BookOpen, X, ArrowRight, Zap, ChevronDown, Wand2, Loader2, Star, Copy, Check
} from 'lucide-react';
import { GITHUB_REPO_URL } from '@/lib/site';
import { runMagicChain, detectEncoding, decodeJwtParts, type MagicResult, type DetectionResult } from '@/lib/magic-detection';

function looksLikeHexDigest(value: string): boolean {
    const text = value.trim();
    return [32, 40, 56, 64, 96, 128].includes(text.length) && /^[a-f\d]+$/i.test(text);
}

export function HomeClient({ categories: allCategories }: { categories: DiscoveryCategory[] }) {
    const allTools = useMemo(() => allCategories.flatMap(category => category.tools), [allCategories]);
    const router = useRouter();
    const searchParams = useSearchParams();
    const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [magicInput, setMagicInput] = useState('');
    const [magicRun, setMagicRun] = useState<{ input: string; result?: MagicResult; detection?: DetectionResult | null; error?: string }>();
    const [magicCopied, setMagicCopied] = useState(false);
    const currentMagicRun = magicRun?.input === magicInput ? magicRun : undefined;
    const magicResult = currentMagicRun?.result;
    const magicDetection = currentMagicRun?.detection;
    const magicError = currentMagicRun?.error;
    const ambiguousDigest = looksLikeHexDigest(magicInput);
    const runMagicNow = (value: string) => {
        setMagicCopied(false);
        if (value.length > 200000) {
            setMagicRun({ input: value, error: 'Input is too large for Magic detection (200,000 characters max).' });
            return;
        }
        if (looksLikeHexDigest(value)) {
            setMagicRun({ input: value });
            return;
        }
        try {
            setMagicRun({ input: value, detection: detectEncoding(value), result: runMagicChain(value, 10) });
        } catch {
            setMagicRun({ input: value, error: 'Magic detection failed on this input.' });
        }
    };
    // Same auto-detection as Recipe Builder: watch the input, detect live, then run the full chain inline.
    useEffect(() => {
        setMagicCopied(false);
        if (!magicInput.trim()) {
            setMagicRun(undefined);
            return;
        }
        const timer = setTimeout(() => runMagicNow(magicInput), 500);
        return () => clearTimeout(timer);
    }, [magicInput]);
    const jwtParts = magicResult?.chain.some((step) => step.encoding === 'jwt') ? decodeJwtParts(magicInput) : null;
    const magicCopyText = jwtParts && magicResult
        ? JSON.stringify({ header: JSON.parse(jwtParts.header), payload: JSON.parse(jwtParts.payload), signature: jwtParts.signature }, null, 2)
        : magicResult?.finalOutput ?? '';
    const [expandedCategory, setExpandedCategory] = useState<string | null>(null);
    const [searchFocused, setSearchFocused] = useState(false);
    const [selectedSearchIndex, setSelectedSearchIndex] = useState(-1);
    const [isNavigatingTo, setIsNavigatingTo] = useState<string | null>(null);
    const searchInputRef = useRef<HTMLInputElement>(null);
    const searchContainerRef = useRef<HTMLDivElement>(null);
    const searchResultsRef = useRef<HTMLDivElement>(null);

    const searchItemRefs = useRef<(HTMLButtonElement | null)[]>([]);
    const mainScrollRef = useRef<HTMLDivElement>(null);

    // Redirect legacy share URLs: /?tool=<id>&config=<base64> → /tools/<id>?config=<base64>
    useEffect(() => {
        const toolId = searchParams.get('tool');
        if (toolId) {
            const configParam = searchParams.get('config');
            const redirectUrl = configParam
                ? `/tools/${toolId}?config=${configParam}`
                : `/tools/${toolId}`;
            router.replace(redirectUrl);
        }
    }, [searchParams, router]);

    // Reset scroll and selection when search query changes
    useEffect(() => {
        if (searchResultsRef.current) {
            searchResultsRef.current.scrollTop = 0;
        }
        // Auto-select first result when searching, reset when cleared
        setSelectedSearchIndex(searchQuery.trim() ? 0 : -1);
    }, [searchQuery]);
    const { addRecentTool, getRecentTools } = useRecentTools();
    const { favorites } = useFavorites();

    // All categories with tools
    const filteredCategories = useMemo(() => {
        return allCategories.filter(cat => cat.tools.length > 0);
    }, [allCategories]);

    // Get recent tools as Tool objects
    const recentToolsList = useMemo(() => getRecentTools(allTools), [getRecentTools, allTools]);

    // Get favorite tools as Tool objects
    const favoriteTools = useMemo(() => {
        const favoriteIds = new Set(favorites.map(f => f.toolId));
        return allTools.filter(t => favoriteIds.has(t.id));
    }, [favorites, allTools]);

    // Filter categories and tools based on search
    const searchFilteredCategories = useMemo(() => {
        if (!searchQuery.trim()) return filteredCategories;

        const query = searchQuery.toLowerCase();
        return filteredCategories
            .map(category => ({
                ...category,
                tools: category.tools.filter(tool =>
                    tool.name.toLowerCase().includes(query) ||
                    tool.description.toLowerCase().includes(query) ||
                    tool.keywords.some(k => k.toLowerCase().includes(query))
                )
            }))
            .filter(category => category.tools.length > 0);
    }, [filteredCategories, searchQuery]);

    // Direct search results for dropdown
    const searchResults = useMemo(() => {
        if (!searchQuery.trim()) return [];
        const query = searchQuery.toLowerCase();
        return allTools
            .filter(tool =>
                tool.name.toLowerCase().includes(query) ||
                tool.description.toLowerCase().includes(query) ||
                tool.keywords.some(k => k.toLowerCase().includes(query))
            )
            .slice(0, 8); // Show max 8 results
    }, [searchQuery, allTools]);

    // Handle keyboard navigation in search
    const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (!searchFocused || searchResults.length === 0) return;

        switch (e.key) {
            case 'ArrowDown':
                e.preventDefault();
                setSelectedSearchIndex(prev =>
                    prev < searchResults.length - 1 ? prev + 1 : 0
                );
                break;
            case 'ArrowUp':
                e.preventDefault();
                setSelectedSearchIndex(prev =>
                    prev > 0 ? prev - 1 : searchResults.length - 1
                );
                break;
            case 'Enter':
                e.preventDefault();
                if (selectedSearchIndex >= 0 && selectedSearchIndex < searchResults.length) {
                    handleToolSelect(searchResults[selectedSearchIndex]);
                    setSearchFocused(false);
                }
                break;
            case 'Escape':
                e.preventDefault();
                setSearchFocused(false);
                setSearchQuery('');
                searchInputRef.current?.blur();
                break;
        }
    };

    // Scroll selected item into view
    useEffect(() => {
        if (selectedSearchIndex >= 0 && searchItemRefs.current[selectedSearchIndex]) {
            searchItemRefs.current[selectedSearchIndex]?.scrollIntoView({
                block: 'nearest',
                behavior: 'smooth'
            });
        }
    }, [selectedSearchIndex]);

    // Close search dropdown when clicking outside
    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (searchContainerRef.current && !searchContainerRef.current.contains(event.target as Node)) {
                setSearchFocused(false);
            }
        }
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleToolSelect = (tool: ToolSummary) => {
        addRecentTool(tool);
        setIsNavigatingTo(tool.id);
        NProgress.start();
        // Use client-side routing instead of full page reload
        router.push(`/tools/${tool.id}`);
    };

    const goHome = () => {
        setSearchQuery('');
        setExpandedCategory(null);
        // Scroll to top of landing page
        if (mainScrollRef.current) {
            mainScrollRef.current.scrollTo({ top: 0, behavior: 'smooth' });
        }
    };

    // Keyboard shortcuts
    useKeyboardShortcuts([
        {
            key: 'k',
            ctrlKey: true,
            description: 'Open command palette',
            action: () => setCommandPaletteOpen(true),
            scope: 'global'
        },
        {
            key: 'Escape',
            description: 'Close command palette',
            action: () => setCommandPaletteOpen(false),
            scope: 'global'
        }
    ]);

    const toggleCategory = (categoryId: string) => {
        setExpandedCategory(expandedCategory === categoryId ? null : categoryId);
    };

    // Total tools count
    const totalTools = filteredCategories.reduce((sum, c) => sum + c.tools.length, 0);

    return (
        <div className="flex h-screen bg-background relative overflow-hidden">
            {/* Animated background elements */}

            {/* Main Content - Landing Page Only */}
            <div className="flex-1 flex flex-col min-w-0 relative">
                <div ref={mainScrollRef} className="flex-1 flex flex-col overflow-auto">
                    {/* Top Navigation */}
                    <TopNavbar
                        onHome={goHome}
                        recentTools={recentToolsList}
                        favoriteTools={favoriteTools}
                        onToolSelect={handleToolSelect}
                    />

                    <div className="flex-1 p-3 lg:p-6">
                        <div className="max-w-6xl mx-auto space-y-5">
                            {/* Branding Section */}
                            <div className="text-center space-y-3 py-4 lg:py-6">
                                <h1 className="text-3xl lg:text-4xl font-bold tracking-tight">
                                    <Link href="/" className="text-primary inline-block no-underline pb-2">
                                        KeySec
                                    </Link>
                                </h1>
                                <p className="text-xl lg:text-2xl text-foreground font-medium">
                                    Cryptography & Developer Toolkit
                                </p>
                                <p className="text-base lg:text-lg text-muted-foreground max-w-3xl mx-auto leading-relaxed">
                                    Hash files, decode text, inspect keys, or chain operations in a recipe.
                                </p>

                                {/* Stats Pills */}
                                <div className="flex items-center justify-center gap-4 pt-2">
                                    <div className="flex items-center gap-2 px-4 py-2 bg-card rounded-full border border-border shadow-sm">
                                        <div className="w-2 h-2 rounded-full bg-emerald-500" />
                                        <span className="font-semibold text-foreground">{filteredCategories.length}</span>
                                        <span className="text-muted-foreground text-sm">Categories</span>
                                    </div>
                                    <div className="flex items-center gap-2 px-4 py-2 bg-card rounded-full border border-border shadow-sm">
                                        <div className="w-2 h-2 rounded-full bg-primary" />
                                        <span className="font-semibold text-foreground">{totalTools}</span>
                                        <span className="text-muted-foreground text-sm">Tools</span>
                                    </div>
                                </div>
                                <p className="text-sm text-muted-foreground pt-1">
                                    Free &amp; open source (MIT) —{' '}
                                    <Link href={GITHUB_REPO_URL} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-primary hover:underline">
                                        <Star className="h-3.5 w-3.5 fill-current" aria-hidden="true" /> Star on GitHub
                                    </Link>{' '}
                                    or contribute to the project.
                                </p>
                            </div>

                            {/* Central Search Bar */}
                            <div className="max-w-2xl mx-auto" ref={searchContainerRef}>
                                <div className="relative group">
                                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground transition-colors group-focus-within:text-primary z-10" />
                                    <input
                                        ref={searchInputRef}
                                        type="text"
                                        placeholder="Search tools..."
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        onFocus={() => setSearchFocused(true)}
                                        onKeyDown={handleSearchKeyDown}
                                        className="w-full h-14 pl-12 pr-24 text-lg bg-card border-2 border-border rounded-2xl outline-none transition-all duration-200 focus:border-primary focus:ring-4 focus:ring-primary/10 placeholder:text-muted-foreground"
                                    />
                                    {searchQuery ? (
                                        <button
                                            onClick={() => setSearchQuery('')}
                                            className="absolute right-4 top-1/2 -translate-y-1/2 p-1.5 rounded-lg hover:bg-muted transition-colors z-10"
                                        >
                                            <X className="h-5 w-5 text-muted-foreground" />
                                        </button>
                                    ) : (
                                        <button
                                            onClick={() => setCommandPaletteOpen(true)}
                                            className="absolute right-4 top-1/2 -translate-y-1/2 flex items-center gap-1 px-2 py-1 bg-muted rounded-lg text-xs font-medium text-muted-foreground hover:text-foreground transition-colors z-10"
                                        >
                                            <kbd className="font-mono">Ctrl</kbd>
                                            <span>+</span>
                                            <kbd className="font-mono">K</kbd>
                                        </button>
                                    )}

                                    {/* Direct Search Results Dropdown */}
                                    {searchFocused && searchQuery && searchResults.length > 0 && (
                                        <div className="absolute left-0 right-0 top-full mt-2 bg-card text-card-foreground border border-border rounded-xl shadow-xl ring-1 ring-black/5 dark:ring-white/10 backdrop-blur-none z-50 overflow-hidden animate-scale-in">
                                            <div className="px-4 py-3 border-b border-border bg-muted/50">
                                                <span className="text-sm font-semibold text-foreground">Search Results ({searchResults.length})</span>
                                            </div>
                                            <div ref={searchResultsRef} className="max-h-80 overflow-y-auto p-2">
                                                {searchResults.map((tool, index) => (
                                                    <button
                                                        key={tool.id}
                                                        ref={(el) => { searchItemRefs.current[index] = el; }}
                                                        onClick={() => {
                                                            handleToolSelect(tool);
                                                        }}
                                                        onMouseEnter={() => setSelectedSearchIndex(index)}
                                                        className={cn(
                                                            "w-full text-left px-3 py-3 text-sm rounded-lg transition-colors flex items-center gap-3 border-2 relative",
                                                            selectedSearchIndex === index
                                                                ? "bg-primary/15 border-primary/50 text-foreground shadow-md ring-2 ring-primary/20"
                                                                : "border-transparent hover:bg-accent hover:border-border"
                                                        )}
                                                    >
                                                        <div className={cn(
                                                            "w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 transition-colors",
                                                            selectedSearchIndex === index ? "bg-primary text-primary-foreground" : "bg-primary/10"
                                                        )}>
                                                            <Search className={cn("h-4 w-4", selectedSearchIndex === index ? "text-primary-foreground" : "text-primary")} />
                                                        </div>
                                                        <div className="min-w-0 flex-1">
                                                            <div className={cn("font-medium truncate", selectedSearchIndex === index && "text-primary flex items-center gap-2")}>
                                                                {tool.name}
                                                                {isNavigatingTo === tool.id && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                                                            </div>
                                                            <div className="text-xs text-muted-foreground truncate">{tool.description}</div>
                                                        </div>
                                                        <div className={cn(
                                                            "flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-all flex-shrink-0",
                                                            selectedSearchIndex === index
                                                                ? "bg-primary text-primary-foreground shadow-sm"
                                                                : "bg-muted/50 text-muted-foreground/50"
                                                        )}>
                                                            <span>Enter</span>
                                                            <span className="text-sm">↵</span>
                                                        </div>
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {/* No results message */}
                                    {searchFocused && searchQuery && searchResults.length === 0 && (
                                        <div className="absolute left-0 right-0 top-full mt-2 bg-card text-card-foreground border border-border rounded-xl shadow-xl ring-1 ring-black/5 dark:ring-white/10 backdrop-blur-none z-50 overflow-hidden animate-scale-in">
                                            <div className="p-6 text-center text-sm text-muted-foreground">
                                                No tools found for &quot;{searchQuery}&quot;
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Magic Bar */}
                            <div className="w-full bg-card border-2 border-primary/20 rounded-2xl shadow-sm p-5 md:p-6 space-y-4 text-left">
                                <div className="flex flex-wrap items-start justify-between gap-3">
                                    <div className="flex items-center gap-3">
                                        <div className="p-2.5 rounded-lg bg-primary/10 text-primary border border-primary/20">
                                            <Wand2 className="h-5 w-5" aria-hidden="true" />
                                        </div>
                                        <div>
                                            <h2 className="font-semibold text-lg tracking-tight text-foreground">Magic — Paste Anything</h2>
                                            <p className="text-sm text-muted-foreground">
                                                Detects encodings as you type and unwinds the full decode chain right here — no tool page needed.
                                            </p>
                                        </div>
                                    </div>
                                    {magicDetection && !ambiguousDigest && (
                                        <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/50 px-2.5 py-1 text-xs font-medium">
                                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                            {magicDetection.toolName} detected · {Math.round(magicDetection.confidence * 100)}%
                                        </span>
                                    )}
                                </div>
                                <textarea
                                    value={magicInput}
                                    onChange={(e) => setMagicInput(e.target.value)}
                                    rows={3}
                                    placeholder="Paste base64, hex, a JWT, morse code, brainfuck…"
                                    aria-label="Magic detection input"
                                    className="w-full resize-none rounded-xl border-2 border-border bg-background px-4 py-3 text-base outline-none transition-all focus:border-primary focus:ring-4 focus:ring-primary/10 placeholder:text-muted-foreground"
                                />
                                <div className="flex flex-wrap items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() => runMagicNow(magicInput)}
                                        disabled={!magicInput.trim()}
                                        className="inline-flex items-center gap-2 rounded-lg bg-primary text-primary-foreground px-5 py-2.5 text-sm font-semibold transition-opacity hover:opacity-90 disabled:opacity-50"
                                    >
                                        <Wand2 className="h-4 w-4" aria-hidden="true" />
                                        Detect &amp; decode
                                    </button>
                                    {magicInput && (
                                        <button
                                            type="button"
                                            onClick={() => setMagicInput('')}
                                            className="inline-flex items-center gap-1.5 rounded-lg border border-input bg-background px-3 py-2 text-sm font-medium hover:bg-accent"
                                        >
                                            <X className="h-4 w-4" aria-hidden="true" />
                                            Clear
                                        </button>
                                    )}
                                    <span className="ml-auto text-xs text-muted-foreground">{magicInput.length} chars</span>
                                </div>
                                {magicError && <p className="text-sm text-destructive">{magicError}</p>}
                                {(magicInput.trim() || magicResult) && (
                                <div className="space-y-4 border-t border-border/50 pt-4">
                                {ambiguousDigest ? (
                                    <p className="text-sm text-muted-foreground">
                                        This could be a hash or hexadecimal data. The format alone can’t tell which.
                                    </p>
                                ) : magicResult ? (magicResult.chain.length > 0 ? (
                                    <div className="space-y-4">
                                        <div>
                                            <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground/80 mb-2.5">Detected pipeline</div>
                                            <div className="flex flex-wrap items-center gap-1.5">
                                                {magicResult.chain.map((step, index) => (
                                                    <span key={index} className="inline-flex items-center gap-1.5">
                                                        {index > 0 && <ArrowRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />}
                                                        <Link href={`/tools/${step.toolId}`} title={`${step.toolName} · ${Math.round(step.confidence * 100)}% confidence`} className="inline-flex items-center gap-1 rounded-md border border-primary/20 bg-card px-2 py-1 text-xs font-medium shadow-sm hover:bg-accent/60">
                                                            {step.toolName}
                                                            <span className="text-[11px] text-muted-foreground">{Math.round(step.confidence * 100)}%</span>
                                                        </Link>
                                                    </span>
                                                ))}
                                            </div>
                                        </div>
                                        <div>
                                            <div className="flex items-center justify-between mb-2">
                                                <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground/80">Decoded output</div>
                                                <button
                                                    type="button"
                                                    onClick={async () => {
                                                        try {
                                                            await navigator.clipboard.writeText(magicCopyText);
                                                            setMagicCopied(true);
                                                        } catch { /* clipboard unavailable */ }
                                                    }}
                                                    className="inline-flex items-center gap-1.5 rounded-lg border border-input bg-background px-2.5 py-1 text-xs font-medium hover:bg-accent"
                                                >
                                                    {magicCopied ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
                                                    {magicCopied ? 'Copied' : 'Copy decoded output'}
                                                </button>
                                            </div>
                                            {jwtParts ? (
                                                <div className="grid gap-3 md:grid-cols-3">
                                                    <div>
                                                        <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground/80 mb-1.5">Header</div>
                                                        <div className="p-3 bg-background rounded-lg border-2 border-border/60 font-mono text-sm max-h-56 overflow-y-auto whitespace-pre-wrap break-all shadow-inner">{jwtParts.header}</div>
                                                    </div>
                                                    <div>
                                                        <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground/80 mb-1.5">Payload</div>
                                                        <div className="p-3 bg-background rounded-lg border-2 border-border/60 font-mono text-sm max-h-56 overflow-y-auto whitespace-pre-wrap break-all shadow-inner">{jwtParts.payload}</div>
                                                    </div>
                                                    <div>
                                                        <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground/80 mb-1.5">Signature</div>
                                                        <div title={jwtParts.signature} className="p-3 bg-background rounded-lg border-2 border-border/60 font-mono text-sm max-h-56 overflow-y-auto whitespace-pre-wrap break-all shadow-inner">{jwtParts.signature}</div>
                                                    </div>
                                                </div>
                                            ) : (
                                                <div className="p-3 bg-background rounded-lg border-2 border-border/60 font-mono text-sm max-h-56 overflow-y-auto whitespace-pre-wrap break-all shadow-inner">
                                                    {magicResult.finalOutput}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                ) : (
                                    <p className="text-sm text-muted-foreground">
                                        No confident decoding detected.
                                    </p>
                                )) : (
                                    !magicError && <p className="text-sm text-muted-foreground">Detecting…</p>
                                )}
                                </div>
                                )}
                            </div>

                            {/* Recipe Highlight Section */}
                            <div className="bg-primary/10 border-2 border-primary/30 rounded-2xl p-6 lg:p-8 hover:border-primary/50 transition-all">
                                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
                                    <div className="flex-1">
                                        <div className="flex items-center gap-3 mb-3">
                                            <div className="w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center">
                                                <BookOpen className="w-6 h-6 text-primary" />
                                            </div>
                                            <h2 className="text-2xl font-bold text-foreground">
                                                Recipes: Chain Tools Together
                                            </h2>
                                        </div>
                                        <p className="text-muted-foreground mb-4 max-w-2xl">
                                            Build multi-step data transformation pipelines by chaining tools together.
                                            Decode multi-layer encodings, create reusable transformations, and perform advanced security analysis all in one workflow.
                                        </p>
                                        <div className="flex flex-wrap gap-2 text-sm">
                                            <span className="px-3 py-1 bg-card rounded-full border border-border">Multi-layer decoding</span>
                                            <span className="px-3 py-1 bg-card rounded-full border border-border">Reusable pipelines</span>
                                            <span className="px-3 py-1 bg-card rounded-full border border-border">Auto-bake mode</span>
                                            <span className="px-3 py-1 bg-card rounded-full border border-border">Share & export</span>
                                        </div>
                                    </div>
                                    <Link
                                        href="/recipes"
                                        prefetch={true}
                                        className="inline-flex w-fit items-center gap-2 px-6 py-3 bg-primary text-primary-foreground rounded-xl font-semibold hover:bg-primary/90 transition-all shadow-sm border-2 border-primary-foreground/10 hover:border-primary-foreground/20 group active:translate-y-0 active:shadow-md"
                                    >
                                        Try Recipe Builder
                                        <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                                    </Link>
                                </div>
                            </div>

                            {/* Categories Grid */}
                            <div className="space-y-4">
                                <div className="flex items-center justify-between">
                                    <h2 className="text-xl font-bold text-foreground">
                                        Categories
                                    </h2>
                                </div>

                                <div className="flex flex-wrap gap-3">
                                    {filteredCategories.map((category) => {
                                        const IconComponent = categoryIcons[category.id] || Hash;
                                        const colorClass = categoryColors[category.id] || 'bg-muted text-muted-foreground';
                                        const isExpanded = expandedCategory === category.id;

                                        return (
                                            <React.Fragment key={category.id}>
                                                <button
                                                    onClick={() => toggleCategory(category.id)}
                                                    className={cn(
                                                        "flex-1 min-w-[calc(50%-0.375rem)] md:min-w-[calc(33.333%-0.5rem)] lg:min-w-[calc(25%-0.5625rem)] max-w-[calc(50%-0.375rem)] md:max-w-[calc(33.333%-0.5rem)] lg:max-w-[calc(25%-0.5625rem)] text-left p-4 bg-card border border-border rounded-xl hover:border-primary/50 hover:shadow-lg transition-all group",
                                                        isExpanded && "border-primary/50 shadow-lg ring-2 ring-primary/20"
                                                    )}
                                                >
                                                    <div className="flex items-center justify-between">
                                                        <div className="flex items-center gap-3">
                                                            <div className={cn("w-10 h-10 rounded-lg flex items-center justify-center", colorClass)}>
                                                                <IconComponent className="h-5 w-5" />
                                                            </div>
                                                            <div>
                                                                <h3 className="font-semibold text-foreground group-hover:text-primary transition-colors">
                                                                    {category.name}
                                                                </h3>
                                                                <p className="text-sm text-muted-foreground">
                                                                    {category.tools.length} tools
                                                                </p>
                                                            </div>
                                                        </div>
                                                        <ChevronDown className={cn(
                                                            "h-5 w-5 text-muted-foreground transition-transform duration-200",
                                                            isExpanded && "rotate-180"
                                                        )} />
                                                    </div>
                                                </button>

                                                {/* Inline expanded tools - shows right after this category */}
                                                {isExpanded && (
                                                    <div className="w-full p-5 bg-card rounded-xl border border-primary/30 shadow-lg animate-fade-in">
                                                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                                                            {category.tools.map((tool) => (
                                                                <button
                                                                    key={tool.id}
                                                                    onClick={() => handleToolSelect(tool)}
                                                                    className={cn(
                                                                        "text-left p-4 rounded-lg border transition-all group relative flex flex-col justify-center",
                                                                        isNavigatingTo === tool.id
                                                                            ? "border-primary bg-primary/10 shadow-md"
                                                                            : "bg-background border-border hover:border-primary/50 hover:bg-accent"
                                                                    )}
                                                                >
                                                                    <div className={cn(
                                                                        "font-medium transition-colors flex items-center gap-2",
                                                                        isNavigatingTo === tool.id ? "text-primary" : "text-foreground group-hover:text-primary"
                                                                    )}>
                                                                        {tool.name}
                                                                        {isNavigatingTo === tool.id && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                                                                    </div>
                                                                    <div className="text-xs text-muted-foreground line-clamp-2 mt-1">
                                                                        {tool.description}
                                                                    </div>
                                                                </button>
                                                            ))}
                                                        </div>
                                                    </div>
                                                )}
                                            </React.Fragment>
                                        );
                                    })}
                                </div>
                            </div>


                            {searchQuery && searchFilteredCategories.length === 0 && (
                                <div className="text-center py-12 text-muted-foreground">
                                    <Search className="h-12 w-12 mx-auto mb-4 opacity-50" />
                                    <p className="text-lg font-medium">No tools found for &quot;{searchQuery}&quot;</p>
                                    <p className="text-sm mt-1">Try a different search term or browse all categories</p>
                                </div>
                            )}

                            {/* Feature Cards Grid - Only show when not searching */}
                            {!searchQuery && (
                                <div className="mt-6 space-y-4">
                                    {/* Top Row - 3 Cards */}
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                        {/* Quick Start Card */}
                                        <div className="bg-card border border-border rounded-2xl p-6 shadow-md hover:shadow-lg transition-shadow">
                                            <div className="flex items-center gap-3 mb-5">
                                                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                                                    <Zap className="w-5 h-5 text-primary" />
                                                </div>
                                                <h3 className="text-lg font-bold text-foreground">Quick Start</h3>
                                            </div>
                                            <ul className="space-y-3">
                                                <li className="flex items-start gap-3">
                                                    <span className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 text-xs font-bold text-primary">1</span>
                                                    <span className="text-sm text-foreground">Select tools from <strong> Search Bar </strong></span>
                                                </li>
                                                <li className="flex items-start gap-3">
                                                    <span className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 text-xs font-bold text-primary">2</span>
                                                    <span className="text-sm text-foreground">Browse tools in <strong>Sidebar</strong></span>
                                                </li>
                                                <li className="flex items-start gap-3">
                                                    <span className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 text-xs font-bold text-primary">3</span>
                                                    <span className="text-sm text-foreground">Press <kbd className="px-1.5 py-0.5 bg-muted rounded text-xs font-mono font-semibold">Ctrl+K</kbd> to search</span>
                                                </li>
                                                <li className="flex items-start gap-3">
                                                    <span className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 text-xs font-bold text-primary">4</span>
                                                    <span className="text-sm text-foreground">Add favorites with the <strong>★ Star</strong></span>
                                                </li>
                                                <li className="flex items-start gap-3">
                                                    <span className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 text-xs font-bold text-primary">5</span>
                                                    <span className="text-sm text-foreground">Copy results to the clipboard</span>
                                                </li>
                                            </ul>
                                        </div>

                                        {/* Top Categories Card */}
                                        <div className="bg-card border border-border rounded-2xl p-6 shadow-md hover:shadow-lg transition-shadow">
                                            <div className="flex items-center gap-3 mb-5">
                                                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                                                    <Package className="w-5 h-5 text-primary" />
                                                </div>
                                                <h3 className="text-lg font-bold text-foreground">Top Categories</h3>
                                            </div>
                                            <div className="space-y-3">
                                                {filteredCategories.slice(0, 5).map((category) => (
                                                    <div key={category.id} className="flex items-center justify-between py-1">
                                                        <span className="text-sm font-medium text-foreground">{category.name}</span>
                                                        <span className="text-sm text-muted-foreground font-medium">{category.tools.length}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>

                                        {/* Key Features Card */}
                                        <div className="bg-card border border-border rounded-2xl p-6 shadow-md hover:shadow-lg transition-shadow">
                                            <div className="flex items-center gap-3 mb-5">
                                                <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center">
                                                    <Shield className="w-5 h-5 text-emerald-500" />
                                                </div>
                                                <h3 className="text-lg font-bold text-foreground">Key Features</h3>
                                            </div>
                                            <ul className="space-y-3">
                                                {[
                                                    '100% Client-Side Processing',
                                                    'Your Data Never Leaves Browser',
                                                    'Real-Time Processing',
                                                    'Dark/Light Theme Support',
                                                    'No Tracking or Logging',
                                                    'Wide Tool Coverage',
                                                ].map((feature, i) => (
                                                    <li key={i} className="flex items-center gap-2">
                                                        <svg className="w-4 h-4 text-emerald-500 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                                                            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                                        </svg>
                                                        <span className="text-sm font-medium text-foreground">{feature}</span>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    </div>

                                    {/* Pro Tips - Full Width Section */}
                                    <div className="bg-card border border-border rounded-2xl p-6 shadow-md">
                                        <div className="flex items-center gap-3 mb-5">
                                            <div className="w-10 h-10 rounded-xl bg-orange-500/10 flex items-center justify-center">
                                                <Wand2 className="w-5 h-5 text-orange-500" />
                                            </div>
                                            <h3 className="text-lg font-bold text-foreground">Pro Tips</h3>
                                        </div>
                                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                                            <div className="p-4 bg-muted/30 rounded-xl border border-border/50">
                                                <div className="font-semibold text-foreground mb-1">Chain Tools</div>
                                                <div className="text-sm text-muted-foreground">Copy output from one tool and paste into another</div>
                                            </div>
                                            <div className="p-4 bg-muted/30 rounded-xl border border-border/50">
                                                <div className="font-semibold text-foreground mb-1">Batch Mode</div>
                                                <div className="text-sm text-muted-foreground">Process multiple values at once with newlines</div>
                                            </div>
                                            <div className="p-4 bg-muted/30 rounded-xl border border-border/50">
                                                <div className="font-semibold text-foreground mb-1">Smart Detection</div>
                                                <div className="text-sm text-muted-foreground">Automatically detects input format</div>
                                            </div>
                                            <div className="p-4 bg-muted/30 rounded-xl border border-border/50">
                                                <div className="font-semibold text-foreground mb-1">Share Results</div>
                                                <div className="text-sm text-muted-foreground">Generate shareable links for tools</div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Command Palette */}
            <CommandPalette
                open={commandPaletteOpen}
                onOpenChange={setCommandPaletteOpen}
                categories={filteredCategories}
                onToolSelect={handleToolSelect}
                recentTools={recentToolsList}
                favoriteTools={favoriteTools}
            />
        </div>
    );
}
