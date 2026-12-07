"use client";

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { Home, Moon, Sun, HelpCircle, Clock, Star, BookOpen, ChevronDown } from 'lucide-react';
import { useTheme } from '@/components/theme-provider';
import { HelpDialog } from '@/components/help-dialog';
import type { ToolSummary } from '@/core/discovery';
import { cn } from '@/lib/utils';

interface TopNavbarProps<T extends ToolSummary> {
    onHome?: () => void;
    showHome?: boolean;
    recentTools: T[];
    favoriteTools: T[];
    onToolSelect: (tool: T) => void;
}

export function TopNavbar<T extends ToolSummary>({ onHome, showHome = false, recentTools, favoriteTools, onToolSelect }: TopNavbarProps<T>) {
    const { theme, setTheme, mounted } = useTheme();
    const [recentOpen, setRecentOpen] = useState(false);
    const [favoritesOpen, setFavoritesOpen] = useState(false);
    const recentRef = useRef<HTMLDivElement>(null);
    const favoritesRef = useRef<HTMLDivElement>(null);

    // Close dropdowns when clicking outside
    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (recentRef.current && !recentRef.current.contains(event.target as Node)) {
                setRecentOpen(false);
            }
            if (favoritesRef.current && !favoritesRef.current.contains(event.target as Node)) {
                setFavoritesOpen(false);
            }
        }
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const cycleTheme = () => {
        setTheme(theme === 'dark' ? 'light' : 'dark');
    };

    const ThemeIcon = mounted ? (theme === 'dark' ? Moon : Sun) : Sun;

    // Common button style for all nav items - consistent with outline and background
    const navButtonClass = "flex items-center gap-2 px-3 py-2 rounded-xl border border-border bg-background hover:bg-accent hover:border-primary/50 transition-all text-sm font-medium shadow-sm";

    return (
        <header className="sticky top-0 z-50 w-full border-b border-border shadow-sm">
            <div className="absolute inset-0 bg-background backdrop-blur-none  -z-10" />
            <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between relative">
                {/* Left: Home Button (only rendered when enabled) */}
                <div className="flex items-center gap-2">
                    {showHome && onHome && (
                        <button
                            onClick={onHome}
                            className={navButtonClass}
                        >
                            <Home className="h-4 w-4" />
                            <span className="hidden sm:inline">Home</span>
                        </button>
                    )}
                </div>

                {/* Right: Actions */}
                <div className="flex items-center gap-2 sm:gap-3">
                    {/* Recent Tools Dropdown */}
                    <div className="relative" ref={recentRef}>
                        <button
                            onClick={() => {
                                setRecentOpen(!recentOpen);
                                setFavoritesOpen(false);
                            }}
                            className={cn(
                                navButtonClass,
                                recentOpen && "bg-accent border-primary/50"
                            )}
                        >
                            <Clock className="h-4 w-4" />
                            <span className="hidden sm:inline">Recent</span>
                            <ChevronDown className={cn("h-3 w-3 transition-transform", recentOpen && "rotate-180")} />
                        </button>
                        {recentOpen && (
                            <div className="fixed sm:absolute top-[70px] sm:top-full left-4 right-4 sm:left-0 sm:right-auto sm:w-80 z-50 bg-card text-card-foreground border border-border rounded-xl shadow-xl ring-1 ring-black/5 dark:ring-white/10 backdrop-blur-none overflow-hidden animate-scale-in max-h-[60vh] sm:max-h-80 w-auto">
                                <div className="px-4 py-3 border-b border-border bg-muted/50">
                                    <span className="text-sm font-semibold text-foreground">Recent Tools</span>
                                </div>
                                <div className="max-h-80 overflow-y-auto p-1 scrollbar-xs">
                                    {recentTools.length > 0 ? (
                                        recentTools.map((tool) => (
                                            <button
                                                key={tool.id}
                                                onClick={() => {
                                                    onToolSelect(tool);
                                                    setRecentOpen(false);
                                                }}
                                                className="block w-full text-left px-2 py-2.5 hover:bg-accent hover:text-accent-foreground transition-colors rounded-sm flex items-center"
                                            >
                                                <div className="min-w-0 flex-1">
                                                    <div className="font-medium truncate text-foreground">{tool.name}</div>
                                                    <div className="text-xs text-muted-foreground truncate">{tool.description}</div>
                                                </div>
                                            </button>
                                        ))
                                    ) : (
                                        <div className="px-3 py-6 text-sm text-muted-foreground text-center">
                                            No recent tools yet
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Favorites Dropdown */}
                    <div className="relative" ref={favoritesRef}>
                        <button
                            onClick={() => {
                                setFavoritesOpen(!favoritesOpen);
                                setRecentOpen(false);
                            }}
                            className={cn(
                                navButtonClass,
                                favoritesOpen && "bg-accent border-primary/50"
                            )}
                        >
                            <Star className={cn("h-4 w-4", favoriteTools.length > 0 && "text-warning fill-warning")} />
                            <span className="hidden sm:inline">Favorites</span>
                            <ChevronDown className={cn("h-3 w-3 transition-transform", favoritesOpen && "rotate-180")} />
                        </button>
                        {favoritesOpen && (
                            <div className="fixed sm:absolute top-[70px] sm:top-full left-4 right-4 sm:left-0 sm:right-auto sm:w-80 z-50 bg-card text-card-foreground border border-border rounded-xl shadow-xl ring-1 ring-black/5 dark:ring-white/10 backdrop-blur-none overflow-hidden animate-scale-in max-h-[60vh] sm:max-h-80 w-auto">
                                <div className="px-4 py-3 border-b border-border bg-muted/50">
                                    <span className="text-sm font-semibold text-foreground">Favorite Tools</span>
                                </div>
                                <div className="max-h-80 overflow-y-auto p-1 scrollbar-xs">
                                    {favoriteTools.length > 0 ? (
                                        favoriteTools.map((tool) => (
                                            <button
                                                key={tool.id}
                                                onClick={() => {
                                                    onToolSelect(tool);
                                                    setFavoritesOpen(false);
                                                }}
                                                className="block w-full text-left px-2 py-2 hover:bg-accent hover:text-accent-foreground transition-colors rounded-lg flex items-center"
                                            >
                                                <div className="min-w-0 flex-1">
                                                    <div className="font-medium truncate text-foreground">{tool.name}</div>
                                                    <div className="text-xs text-muted-foreground truncate">{tool.description}</div>
                                                </div>
                                            </button>
                                        ))
                                    ) : (
                                        <div className="px-3 py-6 text-sm text-muted-foreground text-center">
                                            No favorites yet. Star a tool to add it here.
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Recipes Link */}
                    <Link
                        href="/recipes"
                        prefetch={true}
                        className={cn(navButtonClass, "hidden sm:flex")}
                    >
                        <BookOpen className="h-4 w-4" />
                        <span>Recipes</span>
                    </Link>

                    {/* Help Dialog - with same button styling */}
                    <HelpDialog>
                        <button
                            className={navButtonClass}
                            title="Help & Shortcuts"
                        >
                            <HelpCircle className="h-4 w-4" />
                            <span className="hidden sm:inline">Help</span>
                        </button>
                    </HelpDialog>

                    {/* Theme Toggle */}
                    <button
                        onClick={cycleTheme}
                        className={cn(navButtonClass, "px-2.5")}
                        title={mounted ? `Switch to ${theme === 'dark' ? 'light' : 'dark'} theme` : 'Toggle theme'}
                    >
                        {mounted ? <ThemeIcon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
                    </button>
                </div>
            </div>
        </header>
    );
}
