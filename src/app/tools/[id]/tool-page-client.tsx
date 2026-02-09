"use client";

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Tool } from '@/types';
import { Sidebar } from '@/components/sidebar';
import { ToolExecutor } from '@/components/tool-executor';
import { JWTInteractive } from '@/toolkits/jwt/jwt-interactive';
import { JWTEncode } from '@/toolkits/jwt/jwt-encode';
import { CommandPalette } from '@/components/command-palette';
import { categories as allCategories, allTools, getToolById } from '@/core/registry';
import { useRecentTools } from '@/hooks/use-recent-tools';
import { useFavorites } from '@/hooks/use-favorites';
import { useKeyboardShortcuts } from '@/hooks/use-keyboard-shortcuts';
import { ToolStructuredData } from '@/components/tool-structured-data';

interface ToolPageClientProps {
    toolId: string;
}

export function ToolPageClient({ toolId }: ToolPageClientProps) {
    const router = useRouter();
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
    const [toolInput, setToolInput] = useState('');

    const { addRecentTool, getRecentTools } = useRecentTools();
    const { favorites } = useFavorites();

    // Get the tool from registry
    const selectedTool = useMemo(() => getToolById(toolId) || null, [toolId]);

    // Add to recent tools on mount
    useEffect(() => {
        if (selectedTool) {
            addRecentTool(selectedTool);
        }
    }, [selectedTool, addRecentTool]);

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

    const handleToolSelect = (tool: Tool) => {
        setIsSidebarOpen(false);
        addRecentTool(tool);
        // Navigate to the new tool's page
        router.push(`/tools/${tool.id}`);
    };

    const handleBackFromTool = () => {
        router.push('/');
    };

    const toggleSidebar = () => {
        setIsSidebarOpen(!isSidebarOpen);
    };

    const goHome = () => {
        router.push('/');
    };

    const handleSearch = () => {
        // Search is handled by the Sidebar component
    };

    if (!selectedTool) {
        return (
            <div className="flex h-screen items-center justify-center bg-background">
                <div className="text-center">
                    <h1 className="text-2xl font-bold mb-2">Tool Not Found</h1>
                    <p className="text-muted-foreground mb-4">The requested tool could not be found.</p>
                    <Link href="/" className="text-primary hover:underline">
                        Go back to home
                    </Link>
                </div>
            </div>
        );
    }

    return (
        <div className="flex h-screen bg-background relative overflow-hidden">
            {/* Tool-specific structured data for SEO */}
            <ToolStructuredData tool={selectedTool} />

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
                    selectedTool={selectedTool}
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
                {selectedTool.customComponent === 'jwt-interactive' ? (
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
                        onPrimaryInputChange={setToolInput}
                    />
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
