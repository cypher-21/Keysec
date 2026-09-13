"use client";

import React, { useMemo } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import dynamic from 'next/dynamic';
import { Sidebar } from '@/components/sidebar';
import { categories as allCategories, allTools, getToolById } from '@/core/registry';
import { useRecentTools } from '@/hooks/use-recent-tools';
import { useFavorites } from '@/hooks/use-favorites';
import { useKeyboardShortcuts } from '@/hooks/use-keyboard-shortcuts';
import { Tool } from '@/types';
import { ToolsLayoutProvider, useToolsLayout } from './tools-layout-context';
import { AnimatePresence, motion } from 'framer-motion';

const CommandPalette = dynamic(() => import('@/components/command-palette').then(m => ({ default: m.CommandPalette })));

function ToolsLayoutInner({ children }: { children: React.ReactNode }) {
    const router = useRouter();
    const pathname = usePathname();
    const { isSidebarOpen, isDesktopCollapsed, closeSidebar, toggleSidebar } = useToolsLayout();
    const [commandPaletteOpen, setCommandPaletteOpen] = React.useState(false);

    const { addRecentTool, getRecentTools } = useRecentTools();
    const { favorites } = useFavorites();

    // Derive the selected tool from the URL path
    const toolId = pathname.split('/').pop() || '';
    const selectedTool = useMemo(() => getToolById(toolId) || undefined, [toolId]);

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
            key: 'b',
            ctrlKey: true,
            description: 'Toggle sidebar',
            action: () => toggleSidebar(),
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
                    closeSidebar();
                }
            },
            scope: 'global'
        }
    ]);

    const handleToolSelect = (tool: Tool) => {
        // Only close sidebar on mobile viewport; keep sidebar open on desktop
        if (typeof window !== 'undefined' && window.innerWidth < 1024) {
            closeSidebar();
        }
        addRecentTool(tool);
        router.push(`/tools/${tool.id}`, { scroll: false });
    };

    const goHome = () => {
        router.push('/');
    };

    const handleSearch = () => {
        // Search is handled by the Sidebar component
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
                    onClick={closeSidebar}
                />
            )}

            {/* Sidebar container - animated collapse on desktop, slide-out drawer on mobile */}
            <aside
                aria-label="Navigation sidebar"
                className={`
                    fixed lg:relative z-50 h-full transition-all duration-300 ease-in-out
                    ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
                    ${isDesktopCollapsed ? 'lg:w-0 lg:opacity-0 lg:pointer-events-none' : 'lg:w-80 lg:opacity-100'}
                    lg:flex-shrink-0 overflow-hidden
                `}
            >
                <div className="w-80 h-full">
                    <Sidebar
                        categories={filteredCategories}
                        selectedTool={selectedTool}
                        onToolSelect={handleToolSelect}
                        onSearch={handleSearch}
                        onClose={toggleSidebar}
                        onHome={goHome}
                        recentTools={recentToolsList}
                        favoriteTools={favoriteTools}
                    />
                </div>
            </aside>

            {/* Main Content — animated transitions between tools */}
            <div className="flex-1 flex flex-col min-w-0 relative h-full">
                <AnimatePresence mode="wait">
                    <motion.div
                        key={pathname}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.15, ease: "easeInOut" }}
                        className="flex-1 flex flex-col min-w-0 h-full"
                    >
                        {children}
                    </motion.div>
                </AnimatePresence>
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

/**
 * Client shell for tools layout.
 * Extracted from the layout to allow the layout.tsx itself to be a server component,
 * enabling server-rendered content (SEO text, structured data) in tool pages.
 */
export function ToolsClientShell({ children }: { children: React.ReactNode }) {
    return (
        <ToolsLayoutProvider>
            <ToolsLayoutInner>{children}</ToolsLayoutInner>
        </ToolsLayoutProvider>
    );
}
