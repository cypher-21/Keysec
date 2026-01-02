"use client";

import { useMemo, useState, useEffect } from 'react';
import Link from 'next/link';
import { Tool } from '@/types';
import { Sidebar } from '@/components/sidebar';
import { ToolExecutor } from '@/components/tool-executor';
import { JWTInteractive } from '@/toolkits/jwt/jwt-interactive';
import { JWTEncode } from '@/toolkits/jwt/jwt-encode';
import { MagicBar } from '@/components/magic-bar';
import { CommandPalette } from '@/components/command-palette';
import { AllToolsModal } from '@/components/all-tools-modal';
import { categories as allCategories, allTools } from '@/core/registry';
import { useRecentTools } from '@/hooks/use-recent-tools';
import { useFavorites } from '@/hooks/use-favorites';
import { useKeyboardShortcuts } from '@/hooks/use-keyboard-shortcuts';
import { useSearchParams } from 'next/navigation';
import { parseShareableLink } from '@/lib/export-utils';

export function HomeClient() {
    const [selectedTool, setSelectedTool] = useState<Tool | null>(null);
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [magicBarInput, setMagicBarInput] = useState('');
    const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
    const [allToolsModalOpen, setAllToolsModalOpen] = useState(false);
    const [prefilledInputs, setPrefilledInputs] = useState<Record<string, unknown> | undefined>(undefined);
    const { addRecentTool, getRecentTools } = useRecentTools();
    const { favorites } = useFavorites();

    // Parse shareable link params and prefill tool/inputs
    const searchParams = useSearchParams();
    useEffect(() => {
        try {
            const config = parseShareableLink(searchParams as unknown as URLSearchParams);
            if (config?.toolId) {
                const tool = allTools.find(t => t.id === config.toolId);
                if (tool) {
                    setSelectedTool(tool);
                    setPrefilledInputs(config.inputs as Record<string, unknown>);
                }
            }
        } catch { }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);



    // All categories with all tools - no filtering
    const filteredCategories = useMemo(() => {
        return allCategories.filter(cat => cat.tools.length > 0);
    }, []);

    // Get recent tools as Tool objects
    const recentToolsList = useMemo(() => getRecentTools(allTools), [getRecentTools]);

    const handleToolSelect = (tool: Tool) => {
        setSelectedTool(tool);
        setIsSidebarOpen(false); // Close sidebar on mobile when tool is selected
        addRecentTool(tool); // Track recent tool
        // Preserve Magic Bar input so it can prefill the newly selected tool's first field
        setPrefilledInputs(undefined);
    };

    // Preserve Magic Bar input when selecting a detected suggestion from the Magic Bar
    const handleToolSelectFromMagicBar = (tool: Tool) => {
        setSelectedTool(tool);
        setIsSidebarOpen(false);
        addRecentTool(tool);
        // Intentionally do NOT clear magicBarInput here so ToolExecutor receives it via initialInput
        setPrefilledInputs(undefined);
    };

    const handleBackFromTool = () => {
        setSelectedTool(null);
        // Keep magicBarInput so user can continue where they left off
    };

    const handleSendToMagicBar = (value: string) => {
        setMagicBarInput(value || '');
        setSelectedTool(null);
        // Focus and scroll to Magic Bar
        setTimeout(() => {
            const el = document.getElementById('magic-bar');
            el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            // try focus inside MagicBar input if it exposes an input
            const input = el?.querySelector('textarea, input') as HTMLTextAreaElement | HTMLInputElement | null;
            input?.focus();
        }, 50);
    };

    // Get favorite tools as Tool objects
    const favoriteTools = useMemo(() => {
        const favoriteIds = new Set(favorites.map(f => f.toolId));
        return allTools.filter(t => favoriteIds.has(t.id));
    }, [favorites]);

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
            key: 'a',
            ctrlKey: true,
            shiftKey: true,
            description: 'Open all tools',
            action: () => setAllToolsModalOpen(true),
            scope: 'global'
        },
        {
            key: 'Escape',
            description: 'Close open panels',
            action: () => {
                if (allToolsModalOpen) {
                    setAllToolsModalOpen(false);
                    return;
                }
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
        setMagicBarInput('');
        setTimeout(() => {
            const el = document.getElementById('magic-bar');
            el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            const input = el?.querySelector('textarea, input') as HTMLTextAreaElement | HTMLInputElement | null;
            input?.focus();
        }, 50);
    };

    const handleSearch = () => {
        // Search is handled by the Sidebar component
        // This function is passed to maintain the interface
    };

    return (
        <div className="flex h-screen bg-background relative overflow-hidden">
            {/* Animated background elements */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
                <div className="absolute -top-40 -right-40 w-80 h-80 rounded-full bg-gradient-to-br from-primary/10 to-transparent blur-3xl animate-pulse" />
                <div className="absolute -bottom-40 -left-40 w-80 h-80 rounded-full bg-gradient-to-tr from-primary/5 to-transparent blur-3xl animate-pulse" style={{ animationDelay: '1s' }} />
            </div>
            {/* Mobile Sidebar Overlay */}
            {isSidebarOpen && (
                <div
                    className="fixed inset-0 bg-black/50 z-40 lg:hidden"
                    onClick={() => setIsSidebarOpen(false)}
                />
            )}

            {/* Sidebar */}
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

            {/* Main Content */}
            <div className="flex-1 flex flex-col min-w-0 relative">
                {/* Magic Bar - Always accessible in a floating button when tool is selected */}
                {/* Floating 'New Paste' removed; action moved into Tool header as 'Magic Bar Input' */}

                {selectedTool ? (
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
                            initialInput={magicBarInput}
                            initialInputs={prefilledInputs}
                            onSendToMagicBar={handleSendToMagicBar}
                            onPrimaryInputChange={setMagicBarInput}
                        />
                    )
                ) : (
                    <div className="flex-1 overflow-auto">
                        {/* Enhanced Mobile Header */}
                        <div className="lg:hidden bg-card/80 backdrop-blur-md border-b px-4 py-3 flex items-center justify-between sticky top-0 z-30">
                            <h1 className="text-lg font-bold">
                                <Link href="/" className="text-gradient inline-block no-underline pb-1">Keyora</Link>
                            </h1>
                            <button
                                onClick={toggleSidebar}
                                className="p-2 hover:bg-accent rounded-lg transition-all duration-200 hover-lift"
                            >
                                <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                                </svg>
                            </button>
                        </div>

                        <div className="p-6 lg:p-10">
                            <div className="max-w-6xl mx-auto space-y-10">
                                {/* Welcome Header */}
                                <div className="text-center space-y-5 hidden lg:block py-4">
                                    <h1 className="text-5xl xl:text-6xl font-bold tracking-tight pb-1">
                                        <Link href="/" className="text-gradient inline-block no-underline pb-2">
                                            Keyora
                                        </Link>
                                    </h1>
                                    <p className="text-xl text-foreground font-medium">
                                        Next-Generation Cryptographic Toolkit
                                    </p>
                                    <p className="text-base text-muted-foreground max-w-2xl mx-auto">
                                        Perform secure hashing, encoding, decoding, and cipher operations — all in your browser.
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
                                            <span className="font-semibold text-foreground">{filteredCategories.reduce((sum, c) => sum + c.tools.length, 0)}</span>
                                            <span className="text-muted-foreground text-sm">Tools</span>
                                        </div>
                                    </div>
                                </div>

                                {/* Magic Bar */}
                                <div id="magic-bar">
                                    <MagicBar
                                        onToolSelect={handleToolSelectFromMagicBar}
                                        onInputChange={setMagicBarInput}
                                        initialInput={magicBarInput}
                                    />
                                </div>

                                {/* Browse All Tools - Prominent Card */}
                                <div
                                    onClick={() => setAllToolsModalOpen(true)}
                                    className="bg-gradient-to-r from-primary/10 via-primary/5 to-primary/10 border-2 border-primary/30 rounded-2xl p-6 cursor-pointer hover:border-primary/50 hover:shadow-lg transition-all group"
                                >
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-4">
                                            <div className="w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center group-hover:bg-primary/30 transition-colors">
                                                <svg className="w-6 h-6 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                                                </svg>
                                            </div>
                                            <div>
                                                <h3 className="text-lg font-bold text-foreground group-hover:text-primary transition-colors">
                                                    Browse All {filteredCategories.reduce((sum, c) => sum + c.tools.length, 0)} Tools
                                                </h3>
                                                <p className="text-sm text-muted-foreground">
                                                    Explore all available cryptographic tools organized by category
                                                </p>
                                            </div>
                                        </div>
                                        <svg className="w-6 h-6 text-primary opacity-50 group-hover:opacity-100 group-hover:translate-x-1 transition-all" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                        </svg>
                                    </div>
                                </div>

                                {/* Feature Cards Grid */}
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">

                                    {/* Quick Start Card */}
                                    <div className="bg-card border border-border rounded-2xl p-6 shadow-md hover:shadow-lg transition-shadow">
                                        <div className="flex items-center gap-3 mb-5">
                                            <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center">
                                                <svg className="w-5 h-5 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                                                </svg>
                                            </div>
                                            <h3 className="text-lg font-bold text-foreground">Quick Start</h3>
                                        </div>
                                        <ul className="space-y-3">
                                            <li className="flex items-start gap-3">
                                                <span className="w-6 h-6 rounded-full bg-blue-500/10 flex items-center justify-center flex-shrink-0 text-xs font-bold text-blue-500">1</span>
                                                <span className="text-sm text-foreground">Paste data in the <strong>Magic Bar</strong></span>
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
                                                <span className="text-sm text-foreground">Click <strong>Browse All Tools</strong></span>
                                            </li>
                                            <li className="flex items-start gap-3">
                                                <span className="w-6 h-6 rounded-full bg-blue-500/10 flex items-center justify-center flex-shrink-0 text-xs font-bold text-blue-500">5</span>
                                                <span className="text-sm text-foreground">Add favorites with the <strong>★ Star</strong></span>
                                            </li>
                                            <li className="flex items-start gap-3">
                                                <span className="w-6 h-6 rounded-full bg-blue-500/10 flex items-center justify-center flex-shrink-0 text-xs font-bold text-blue-500">6</span>
                                                <span className="text-sm text-foreground">Copy results to clipboard instantly</span>
                                            </li>
                                        </ul>
                                    </div>

                                    {/* Categories Card */}
                                    <div className="bg-card border border-border rounded-2xl p-6 shadow-md hover:shadow-lg transition-shadow">
                                        <div className="flex items-center gap-3 mb-5">
                                            <div className="w-10 h-10 rounded-xl bg-purple-500/10 flex items-center justify-center">
                                                <svg className="w-5 h-5 text-purple-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                                                </svg>
                                            </div>
                                            <h3 className="text-lg font-bold text-foreground">Top Categories</h3>
                                        </div>
                                        <div className="space-y-3">
                                            {filteredCategories.slice(0, 5).map((category) => {

                                                return (
                                                    <div key={category.id} className="flex items-center justify-between py-1">
                                                        <div className="flex items-center gap-3">
                                                            <span className="text-sm font-medium text-foreground">{category.name}</span>
                                                        </div>
                                                        <span className="px-2.5 py-1 bg-muted rounded-full text-xs font-semibold text-foreground">
                                                            {category.tools.length}
                                                        </span>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    {/* Features Card */}
                                    <div className="bg-card border border-border rounded-2xl p-6 shadow-md hover:shadow-lg transition-shadow">
                                        <div className="flex items-center gap-3 mb-5">
                                            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center">
                                                <svg className="w-5 h-5 text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                                                </svg>
                                            </div>
                                            <h3 className="text-lg font-bold text-foreground">Key Features</h3>
                                        </div>
                                        <ul className="space-y-3">
                                            <li className="flex items-center gap-2">
                                                <svg className="w-4 h-4 text-emerald-500 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                                                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                                </svg>
                                                <span className="text-sm font-medium text-foreground">100% Client-Side Processing</span>
                                            </li>
                                            <li className="flex items-center gap-2">
                                                <svg className="w-4 h-4 text-emerald-500 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                                                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                                </svg>
                                                <span className="text-sm font-medium text-foreground">Your Data Never Leaves Browser</span>
                                            </li>
                                            <li className="flex items-center gap-2">
                                                <svg className="w-4 h-4 text-emerald-500 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                                                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                                </svg>
                                                <span className="text-sm font-medium text-foreground">Real-Time Processing</span>
                                            </li>
                                            <li className="flex items-center gap-2">
                                                <svg className="w-4 h-4 text-emerald-500 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                                                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                                </svg>
                                                <span className="text-sm font-medium text-foreground">Dark/Light Theme Support</span>
                                            </li>
                                            <li className="flex items-center gap-2">
                                                <svg className="w-4 h-4 text-emerald-500 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                                                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                                </svg>
                                                <span className="text-sm font-medium text-foreground">No Tracking or Logging</span>
                                            </li>
                                            <li className="flex items-center gap-2">
                                                <svg className="w-4 h-4 text-emerald-500 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                                                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                                </svg>
                                                <span className="text-sm font-medium text-foreground">Wide Tool Coverage</span>
                                            </li>
                                            <li className="flex items-center gap-2">
                                                <svg className="w-4 h-4 text-emerald-500 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                                                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                                </svg>
                                                <span className="text-sm font-medium text-foreground">No Registration Required</span>
                                            </li>
                                        </ul>
                                    </div>
                                </div>

                                {/* Pro Tips */}
                                <div className="bg-card border border-border rounded-2xl p-6 shadow-md">
                                    <div className="flex items-center gap-3 mb-5">
                                        <div className="w-10 h-10 rounded-xl bg-orange-500/10 flex items-center justify-center">
                                            <svg className="w-5 h-5 text-orange-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                                            </svg>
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
                                            <div className="text-sm text-muted-foreground">Magic Bar auto-detects input format</div>
                                        </div>
                                        <div className="p-4 bg-muted/30 rounded-xl border border-border/50">
                                            <div className="font-semibold text-foreground mb-1">Share Results</div>
                                            <div className="text-sm text-muted-foreground">Generate shareable links for tools</div>
                                        </div>
                                    </div>
                                </div>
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

            {/* All Tools Modal */}
            <AllToolsModal
                isOpen={allToolsModalOpen}
                onClose={() => setAllToolsModalOpen(false)}
                onToolSelect={handleToolSelect}
            />
        </div >
    );
}
