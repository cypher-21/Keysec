"use client";

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Search, X, ChevronDown, Hash } from 'lucide-react';
import { categoryIcons, categoryColors } from '@/lib/category-ui';
import { cn } from '@/lib/utils';
import { TopNavbar } from '@/components/TopNavbar';
import { useFavorites } from '@/hooks/use-favorites';
import { useRecentTools } from '@/hooks/use-recent-tools';
import { allTools } from '@/core/registry';
import type { Tool } from '@/types';
import type { ToolSummary } from '@/core/discovery';

export interface ToolsIndexCategory {
    id: string;
    name: string;
    description: string;
    tools: ToolSummary[];
}

function toolMatches(tool: ToolSummary, categoryName: string, query: string): boolean {
    if (!query) return true;
    const haystacks = [tool.name, tool.description, categoryName, ...tool.keywords];
    return haystacks.some((value) => value.toLowerCase().includes(query));
}

export function ToolsIndexClient({ categories }: { categories: ToolsIndexCategory[] }) {
    const [query, setQuery] = useState('');
    const [activeCategory, setActiveCategory] = useState('all');
    const searchRef = useRef<HTMLInputElement>(null);
    const router = useRouter();
    const { addRecentTool, getRecentTools } = useRecentTools();
    const { favorites } = useFavorites();
    const recentTools = useMemo(() => getRecentTools(allTools), [getRecentTools]);
    const favoriteTools = useMemo(() => {
        const favoriteIds = new Set(favorites.map((f) => f.toolId));
        return allTools.filter((t) => favoriteIds.has(t.id));
    }, [favorites]);
    const handleToolSelect = (tool: Tool) => {
        addRecentTool(tool);
        router.push(`/tools/${tool.id}`);
    };

    const totalTools = useMemo(
        () => categories.reduce((sum, category) => sum + category.tools.length, 0),
        [categories]
    );

    // "/" focuses search from anywhere on the page (unless already typing somewhere).
    useEffect(() => {
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) return;
            const target = event.target as HTMLElement | null;
            const tag = target?.tagName;
            if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) return;
            event.preventDefault();
            searchRef.current?.focus();
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, []);

    const normalizedQuery = query.trim().toLowerCase();
    const visibleCategories = useMemo(
        () => categories
            .filter((category) => activeCategory === 'all' || category.id === activeCategory)
            .map((category) => ({
                ...category,
                tools: category.tools.filter((tool) => toolMatches(tool, category.name, normalizedQuery)),
            }))
            .filter((category) => category.tools.length > 0),
        [categories, activeCategory, normalizedQuery]
    );
    const matchedTools = visibleCategories.reduce((sum, category) => sum + category.tools.length, 0);
    const activeCategoryName = categories.find((c) => c.id === activeCategory)?.name;

    const clearFilters = () => {
        setQuery('');
        setActiveCategory('all');
        searchRef.current?.focus();
    };

    const resultsRef = useRef<HTMLDivElement>(null);
    const scrollToResults = () => {
        requestAnimationFrame(() => {
            resultsRef.current?.scrollIntoView({ behavior: 'instant', block: 'start' });
        });
    };
    const handleCategoryClick = (categoryId: string) => {
        setActiveCategory((current) => (current === categoryId ? 'all' : categoryId));
    };

    return (
        <>
        <TopNavbar
            onHome={() => router.push('/')}
            recentTools={recentTools}
            favoriteTools={favoriteTools}
            onToolSelect={handleToolSelect}
        />
        <div className="flex-1 overflow-auto p-4 lg:p-8">
            <div className="max-w-6xl mx-auto">
                <header className="text-center space-y-3 py-4 lg:py-6">
                    <h1 className="text-3xl lg:text-4xl font-bold tracking-tight text-foreground">
                        All Free Online Tools
                    </h1>
                    <p className="text-lg text-muted-foreground max-w-3xl mx-auto leading-relaxed">
                        Browse {totalTools} free online tools for hashing, encoding, decoding, encryption,
                        and security analysis. All processing happens 100% client-side — your data never
                        leaves your browser.
                    </p>
                    <div className="flex items-center justify-center gap-4 pt-2">
                        <div className="flex items-center gap-2 px-4 py-2 bg-card rounded-full border border-border shadow-sm">
                            <div className="w-2 h-2 rounded-full bg-emerald-500" />
                            <span className="font-semibold text-foreground">{categories.length}</span>
                            <span className="text-muted-foreground text-sm">Categories</span>
                        </div>
                        <div className="flex items-center gap-2 px-4 py-2 bg-card rounded-full border border-border shadow-sm">
                            <div className="w-2 h-2 rounded-full bg-primary" />
                            <span className="font-semibold text-foreground">{totalTools}</span>
                            <span className="text-muted-foreground text-sm">Tools</span>
                        </div>
                    </div>
                </header>

                <div className="max-w-2xl mx-auto mt-2">
                    <div className="relative group">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground transition-colors group-focus-within:text-primary z-10" aria-hidden="true" />
                        <input
                            ref={searchRef}
                            type="search"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            onKeyDown={(e) => { if (e.key === 'Enter') scrollToResults(); }}
                            placeholder="Search tools by name, keyword, or description…  ( / )"
                            aria-label="Search tools"
                            className="w-full h-14 pl-12 pr-24 text-lg bg-card border-2 border-border rounded-2xl outline-none transition-all focus:border-primary focus:ring-4 focus:ring-primary/10 placeholder:text-muted-foreground [&::-webkit-search-cancel-button]:hidden"
                        />
                        {query ? (
                            <button
                                type="button"
                                onClick={() => setQuery('')}
                                aria-label="Clear search"
                                className="absolute right-3 top-1/2 -translate-y-1/2 inline-flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
                            >
                                <X className="h-4 w-4" aria-hidden="true" />
                            </button>
                        ) : (
                            <kbd className="absolute right-4 top-1/2 -translate-y-1/2 rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-xs text-muted-foreground">/</kbd>
                        )}
                    </div>
                </div>

                {/* Categories */}
                <div className="space-y-4 mt-8">
                    <div className="flex items-center justify-between">
                        <h2 className="text-xl font-bold text-foreground">Categories</h2>
                        {(activeCategory !== 'all' || normalizedQuery) && (
                            <button type="button" onClick={clearFilters} className="text-sm font-medium text-primary hover:underline">
                                View all tools
                            </button>
                        )}
                    </div>
                    <div className="flex flex-wrap gap-3">
                        {categories.map((category) => {
                            const Icon = categoryIcons[category.id] || Hash;
                            const active = activeCategory === category.id;
                            return (
                                <React.Fragment key={category.id}>
                                <button
                                    type="button"
                                    aria-pressed={active}
                                    aria-label={`Filter by ${category.name}`}
                                    onClick={() => handleCategoryClick(category.id)}
                                    className={cn(
                                        "flex-1 min-w-[calc(50%-0.375rem)] md:min-w-[calc(33.333%-0.5rem)] lg:min-w-[calc(25%-0.5625rem)] max-w-[calc(50%-0.375rem)] md:max-w-[calc(33.333%-0.5rem)] lg:max-w-[calc(25%-0.5625rem)] text-left p-4 bg-card border border-border rounded-xl hover:border-primary/50 hover:shadow-lg transition-all group",
                                        active && "border-primary/50 shadow-lg ring-2 ring-primary/20"
                                    )}
                                >
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-3">
                                            <div className={cn("w-10 h-10 rounded-lg flex items-center justify-center", categoryColors[category.id] || 'bg-muted text-muted-foreground')}>
                                                <Icon className="h-5 w-5" aria-hidden="true" />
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
                                            active && "rotate-180"
                                        )} aria-hidden="true" />
                                    </div>
                                </button>
                                {active && !normalizedQuery && (
                                    <div className="w-full p-5 bg-card rounded-xl border border-primary/30 shadow-lg animate-fade-in">
                                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                                            {category.tools.map((tool) => (
                                                <Link
                                                    key={tool.id}
                                                    href={`/tools/${tool.id}`}
                                                    className="block text-left p-4 rounded-lg border bg-background border-border hover:border-primary/50 hover:bg-accent transition-all group relative"
                                                >
                                                    <div className="font-medium text-foreground group-hover:text-primary transition-colors">
                                                        {tool.name}
                                                    </div>
                                                    <div className="text-xs text-muted-foreground line-clamp-2 mt-1">
                                                        {tool.description}
                                                    </div>
                                                </Link>
                                            ))}
                                        </div>
                                    </div>
                                )}
                                </React.Fragment>
                            );
                        })}
                    </div>
                </div>

                <div ref={resultsRef} className="scroll-mt-4">
                <p className="text-sm text-muted-foreground mb-6" aria-live="polite">
                    {matchedTools} of {totalTools} tools
                    {normalizedQuery && <> matching “{query.trim()}”</>}
                    {activeCategory !== 'all' && activeCategoryName && <> in {activeCategoryName}</>}
                </p>

                {matchedTools === 0 ? (
                    <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-card px-6 py-16 text-center">
                        <Search className="h-10 w-10 text-muted-foreground" aria-hidden="true" />
                        <p className="text-lg font-medium text-foreground">No tools found</p>
                        <p className="text-sm text-muted-foreground max-w-md">
                            Nothing matches{normalizedQuery ? <> “{query.trim()}”</> : ''}
                            {activeCategoryName ? <> in {activeCategoryName}</> : ''}. Try a different spelling or browse all categories.
                        </p>
                        <button
                            type="button"
                            onClick={clearFilters}
                            className="mt-1 inline-flex items-center gap-1.5 rounded-lg bg-primary text-primary-foreground px-4 py-2 text-sm font-semibold hover:opacity-90"
                        >
                            <X className="h-4 w-4" aria-hidden="true" />
                            Clear search &amp; filters
                        </button>
                    </div>
                ) : activeCategory !== 'all' && !normalizedQuery ? null : (
                    <div className="space-y-8">
                        {visibleCategories.map(category => {
                            const Icon = categoryIcons[category.id];
                            return (
                                <section key={category.id}>
                                    <div className="flex items-center gap-2.5 mb-1">
                                        {Icon && (
                                            <span className="inline-flex rounded-lg bg-primary/10 p-1.5 text-primary">
                                                <Icon className="h-4 w-4" aria-hidden="true" />
                                            </span>
                                        )}
                                        <h2 className="text-xl font-semibold text-foreground">
                                            {category.name}
                                        </h2>
                                        <span className="text-sm text-muted-foreground">{category.tools.length} tools</span>
                                    </div>
                                    <p className="text-sm text-muted-foreground mb-3">
                                        {category.description}
                                    </p>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                                        {category.tools.map(tool => (
                                            <Link
                                                key={tool.id}
                                                href={`/tools/${tool.id}`}
                                                className="block p-4 bg-card border border-border rounded-xl hover:border-primary/50 hover:shadow-md transition-all group"
                                            >
                                                <div className="font-medium text-foreground group-hover:text-primary transition-colors">
                                                    {tool.name}
                                                </div>
                                                <div className="text-xs text-muted-foreground line-clamp-2 mt-1">
                                                    {tool.description}
                                                </div>
                                            </Link>
                                        ))}
                                    </div>
                                </section>
                            );
                        })}
                    </div>
                )}
                </div>
            </div>
        </div>
        </>
    );
}
