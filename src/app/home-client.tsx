"use client";

import React, { useMemo, useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { Tool } from '@/types';
import { Sidebar } from '@/components/sidebar';
import { ToolExecutor } from '@/components/tool-executor';
import { JWTInteractive } from '@/toolkits/jwt/jwt-interactive';
import { JWTEncode } from '@/toolkits/jwt/jwt-encode';
import { TopNavbar } from '@/components/TopNavbar';
import { CommandPalette } from '@/components/command-palette';
import { categories as allCategories, allTools } from '@/core/registry';
import { useRecentTools } from '@/hooks/use-recent-tools';
import { useFavorites } from '@/hooks/use-favorites';
import { useKeyboardShortcuts } from '@/hooks/use-keyboard-shortcuts';
import { useUrlState, usePopStateListener } from '@/hooks/use-url-state';
import { cn } from '@/lib/utils';
import { categoryIcons, categoryColors } from '@/lib/category-ui';
import {
    Search, Hash, Package,
    Shield, BookOpen, X, ArrowRight, Zap, ChevronDown, Wand2
} from 'lucide-react';

export function HomeClient() {
    const [selectedTool, setSelectedTool] = useState<Tool | null>(null);
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [toolInput, setToolInput] = useState('');
    const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
    const [prefilledInputs, setPrefilledInputs] = useState<Record<string, unknown> | undefined>(undefined);
    const [searchQuery, setSearchQuery] = useState('');
    const [expandedCategory, setExpandedCategory] = useState<string | null>(null);
    const [searchFocused, setSearchFocused] = useState(false);
    const [selectedSearchIndex, setSelectedSearchIndex] = useState(-1);
    const searchInputRef = useRef<HTMLInputElement>(null);
    const searchContainerRef = useRef<HTMLDivElement>(null);
    const searchResultsRef = useRef<HTMLDivElement>(null);

    const searchItemRefs = useRef<(HTMLButtonElement | null)[]>([]);
    const mainScrollRef = useRef<HTMLDivElement>(null);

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

    // URL state management for persistence
    const { toolId: urlToolId, inputs: urlInputs, updateUrl, updateInputs, clearUrl } = useUrlState();

    // Initialize state from URL on mount
    useEffect(() => {
        if (urlToolId) {
            const tool = allTools.find(t => t.id === urlToolId);
            if (tool) {
                setSelectedTool(tool);
                setPrefilledInputs(urlInputs as Record<string, unknown>);
            }
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []); // Only run on mount

    // Handle browser back/forward navigation
    usePopStateListener((state) => {
        if (state.toolId) {
            const tool = allTools.find(t => t.id === state.toolId);
            if (tool) {
                setSelectedTool(tool);
                setPrefilledInputs(state.inputs as Record<string, unknown>);
                setIsSidebarOpen(false);
            } else {
                // Invalid tool, go home
                setSelectedTool(null);
                setPrefilledInputs(undefined);
            }
        } else {
            // No tool in URL, go to landing page
            setSelectedTool(null);
            setPrefilledInputs(undefined);
        }
    });

    // All categories with tools
    const filteredCategories = useMemo(() => {
        return allCategories.filter(cat => cat.tools.length > 0);
    }, []);

    // Get recent tools as Tool objects
    const recentToolsList = useMemo(() => getRecentTools(allTools), [getRecentTools]);

    // Get favorite tools as Tool objects
    const favoriteTools = useMemo(() => {
        const favoriteIds = new Set(favorites.map(f => f.toolId));
        return allTools.filter(t => favoriteIds.has(t.id));
    }, [favorites]);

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
    }, [searchQuery]);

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

    const handleToolSelect = (tool: Tool) => {
        setSelectedTool(tool);
        setIsSidebarOpen(false);
        addRecentTool(tool);
        setPrefilledInputs(undefined);
        setSearchQuery('');
        setExpandedCategory(null);
        // Update URL for persistence
        updateUrl(tool.id, {});
    };

    const handleBackFromTool = () => {
        setSelectedTool(null);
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
            description: 'Close open panels',
            action: () => {
                if (commandPaletteOpen) {
                    setCommandPaletteOpen(false);
                    return;
                }
                if (isSidebarOpen) {
                    setIsSidebarOpen(false);
                }
            },
            scope: 'global'
        }
    ]);

    const toggleSidebar = () => {
        setIsSidebarOpen(!isSidebarOpen);
    };

    const goHome = () => {
        setSelectedTool(null);
        setIsSidebarOpen(false);
        setToolInput('');
        setSearchQuery('');
        setExpandedCategory(null);
        setPrefilledInputs(undefined);
        // Clear URL params
        clearUrl();
        // Scroll to top of landing page
        if (mainScrollRef.current) {
            mainScrollRef.current.scrollTo({ top: 0, behavior: 'smooth' });
        }
    };

    const handleSearch = () => {
        // Search is handled by the Sidebar component
    };

    const toggleCategory = (categoryId: string) => {
        setExpandedCategory(expandedCategory === categoryId ? null : categoryId);
    };

    // Total tools count
    const totalTools = filteredCategories.reduce((sum, c) => sum + c.tools.length, 0);

    return (
        <div className="flex h-screen bg-background relative overflow-hidden">
            {/* Animated background elements */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
                <div className="absolute -top-40 -right-40 w-80 h-80 rounded-full bg-gradient-to-br from-primary/10 to-transparent blur-3xl animate-pulse" />
                <div className="absolute -bottom-40 -left-40 w-80 h-80 rounded-full bg-gradient-to-tr from-primary/5 to-transparent blur-3xl animate-pulse" style={{ animationDelay: '1s' }} />
            </div>

            {/* Mobile Sidebar Overlay - Only when tool selected */}
            {selectedTool && isSidebarOpen && (
                <div
                    className="fixed inset-0 bg-black/50 z-40 lg:hidden"
                    onClick={() => setIsSidebarOpen(false)}
                />
            )}

            {/* Sidebar - Only visible when a tool is selected */}
            {selectedTool && (
                <div className={`
                    fixed lg:relative lg:translate-x-0 
                    w-80 h-full z-50 
                    transform transition-transform duration-300 ease-in-out
                    ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}
                    lg:flex-shrink-0
                `}>
                    <Sidebar
                        categories={filteredCategories}
                        selectedTool={selectedTool || undefined}
                        onToolSelect={handleToolSelect}
                        onSearch={handleSearch}
                        onClose={() => setIsSidebarOpen(false)}
                        onHome={goHome}
                        recentTools={recentToolsList}
                        favoriteTools={favoriteTools}
                    />
                </div>
            )}

            {/* Main Content */}
            <div className="flex-1 flex flex-col min-w-0 relative">
                {selectedTool ? (
                    // Tool Executor View
                    selectedTool.customComponent === 'jwt-interactive' ? (
                        <JWTInteractive
                            key={selectedTool.id}
                            onMenuToggle={toggleSidebar}
                            toolId={selectedTool.id}
                            toolName={selectedTool.name}
                            toolDescription={selectedTool.description}
                        />
                    ) : selectedTool.customComponent === 'jwt-encode' ? (
                        <JWTEncode
                            key={selectedTool.id}
                            onMenuToggle={toggleSidebar}
                            toolId={selectedTool.id}
                            toolName={selectedTool.name}
                            toolDescription={selectedTool.description}
                        />
                    ) : (
                        <ToolExecutor
                            tool={selectedTool}
                            key={selectedTool.id}
                            onBack={handleBackFromTool}
                            onMenuToggle={toggleSidebar}
                            initialInput={toolInput}
                            initialInputs={prefilledInputs}
                            onPrimaryInputChange={setToolInput}
                            onInputsChange={updateInputs}
                        />
                    )
                ) : (
                    // Landing Page View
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
                                    <h1 className="text-5xl lg:text-6xl font-bold tracking-tight">
                                        <Link href="/" className="text-gradient inline-block no-underline pb-2">
                                            Keyora
                                        </Link>
                                    </h1>
                                    <p className="text-xl lg:text-2xl text-foreground font-medium">
                                        Next-Generation Cryptographic Toolkit
                                    </p>
                                    <p className="text-base lg:text-lg text-muted-foreground max-w-3xl mx-auto leading-relaxed">
                                        Keyora is a Powerful Cryptography and Data-Transformation Toolkit for Developers, Security Testers, and Researchers.
                                        Perform Secure Hashing, Encoding, Decoding, and Cipher Operations.
                                    </p>

                                    {/* Stats Pills */}
                                    <div className="flex items-center justify-center gap-4 pt-2">
                                        <div className="flex items-center gap-2 px-4 py-2 bg-card rounded-full border border-border shadow-sm">
                                            <div className="w-2 h-2 rounded-full bg-emerald-500" />
                                            <span className="font-semibold text-foreground">{filteredCategories.length}</span>
                                            <span className="text-muted-foreground text-sm">Categories</span>
                                        </div>
                                        <div className="flex items-center gap-2 px-4 py-2 bg-card rounded-full border border-border shadow-sm">
                                            <div className="w-2 h-2 rounded-full bg-blue-500" />
                                            <span className="font-semibold text-foreground">{totalTools}</span>
                                            <span className="text-muted-foreground text-sm">Tools</span>
                                        </div>
                                    </div>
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
                                        {/* Direct Search Results Dropdown */}
                                        {searchFocused && searchQuery && searchResults.length > 0 && (
                                            <div className="absolute left-0 right-0 top-full mt-2 bg-card text-card-foreground border border-border rounded-xl shadow-xl ring-1 ring-black/5 dark:ring-white/10 backdrop-blur-sm z-50 overflow-hidden animate-scale-in">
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
                                                                setSearchFocused(false);
                                                            }}
                                                            onMouseEnter={() => setSelectedSearchIndex(index)}
                                                            className={cn(
                                                                "w-full text-left px-3 py-3 text-sm rounded-lg transition-colors flex items-center gap-3 border-2",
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
                                                                <div className={cn("font-medium truncate", selectedSearchIndex === index && "text-primary")}>{tool.name}</div>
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
                                            <div className="absolute left-0 right-0 top-full mt-2 bg-card text-card-foreground border border-border rounded-xl shadow-xl ring-1 ring-black/5 dark:ring-white/10 backdrop-blur-sm z-50 overflow-hidden animate-scale-in">
                                                <div className="p-6 text-center text-sm text-muted-foreground">
                                                    No tools found for &quot;{searchQuery}&quot;
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Recipe Highlight Section */}
                                <div className="bg-gradient-to-r from-primary/10 via-primary/5 to-purple-500/10 border-2 border-primary/30 rounded-2xl p-6 lg:p-8 hover:border-primary/50 transition-all">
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
                                            className="inline-flex w-fit items-center gap-2 px-6 py-3 bg-primary text-primary-foreground rounded-xl font-semibold hover:bg-primary/90 transition-all shadow-lg hover:shadow-primary/25 border-2 border-primary-foreground/10 hover:border-primary-foreground/20 group hover:-translate-y-0.5 active:translate-y-0 active:shadow-md"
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
                                                                        className="text-left p-4 bg-background rounded-lg border border-border hover:border-primary/50 hover:bg-accent transition-all group"
                                                                    >
                                                                        <div className="font-medium text-foreground group-hover:text-primary transition-colors">
                                                                            {tool.name}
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
                                                    <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center">
                                                        <Zap className="w-5 h-5 text-blue-500" />
                                                    </div>
                                                    <h3 className="text-lg font-bold text-foreground">Quick Start</h3>
                                                </div>
                                                <ul className="space-y-3">
                                                    <li className="flex items-start gap-3">
                                                        <span className="w-6 h-6 rounded-full bg-blue-500/10 flex items-center justify-center flex-shrink-0 text-xs font-bold text-blue-500">1</span>
                                                        <span className="text-sm text-foreground">Select tools from <strong> Search Bar </strong></span>
                                                    </li>
                                                    <li className="flex items-start gap-3">
                                                        <span className="w-6 h-6 rounded-full bg-blue-500/10 flex items-center justify-center flex-shrink-0 text-xs font-bold text-blue-500">2</span>
                                                        <span className="text-sm text-foreground">Browse tools in <strong>Sidebar</strong></span>
                                                    </li>
                                                    <li className="flex items-start gap-3">
                                                        <span className="w-6 h-6 rounded-full bg-blue-500/10 flex items-center justify-center flex-shrink-0 text-xs font-bold text-blue-500">3</span>
                                                        <span className="text-sm text-foreground">Press <kbd className="px-1.5 py-0.5 bg-muted rounded text-xs font-mono font-semibold">Ctrl+K</kbd> to search</span>
                                                    </li>
                                                    <li className="flex items-start gap-3">
                                                        <span className="w-6 h-6 rounded-full bg-blue-500/10 flex items-center justify-center flex-shrink-0 text-xs font-bold text-blue-500">4</span>
                                                        <span className="text-sm text-foreground">Add favorites with the <strong>★ Star</strong></span>
                                                    </li>
                                                    <li className="flex items-start gap-3">
                                                        <span className="w-6 h-6 rounded-full bg-blue-500/10 flex items-center justify-center flex-shrink-0 text-xs font-bold text-blue-500">5</span>
                                                        <span className="text-sm text-foreground">Copy results to clipboard instantly</span>
                                                    </li>
                                                </ul>
                                            </div>

                                            {/* Top Categories Card */}
                                            <div className="bg-card border border-border rounded-2xl p-6 shadow-md hover:shadow-lg transition-shadow">
                                                <div className="flex items-center gap-3 mb-5">
                                                    <div className="w-10 h-10 rounded-xl bg-purple-500/10 flex items-center justify-center">
                                                        <Package className="w-5 h-5 text-purple-500" />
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
                )}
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
