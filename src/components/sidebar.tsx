"use client";

import { useState, useEffect, useRef, useMemo, memo, useCallback } from 'react';
import dynamic from 'next/dynamic';
import NProgress from 'nprogress';

import { Search, Hash, Moon, Sun, Star, BookOpen, Home, Clock, Loader2, Menu } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useTheme } from '@/components/theme-provider';
import { cn } from '@/lib/utils';
import { categoryIcons } from '@/lib/category-ui';
import { Category, Tool } from '@/types';
import { useFavorites } from '@/hooks/use-favorites';
import { useKeyboardShortcuts, globalShortcuts } from '@/hooks/use-keyboard-shortcuts';
import Link from 'next/link';
import { GITHUB_REPO_URL } from '@/lib/site';
import { appVersion } from '@/lib/version';

// Lazy-load the help dialog since it's only displayed on click
const HelpDialog = dynamic(() => import('@/components/help-dialog').then(m => ({ default: m.HelpDialog })));

interface SidebarProps {
  categories: Category[];
  selectedTool?: Tool;
  onToolSelect: (tool: Tool) => void;
  onSearch: (query: string) => void;
  onClose?: () => void;
  onHome?: () => void;
  recentTools?: Tool[];
  favoriteTools?: Tool[];
}


export const Sidebar = memo(function Sidebar({ categories, selectedTool, onToolSelect, onSearch, onClose, onHome, recentTools = [], favoriteTools: propFavoriteTools }: SidebarProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());
  const [manuallyExpandedCategories, setManuallyExpandedCategories] = useState<Set<string>>(new Set());
  const [isNavigatingTo, setIsNavigatingTo] = useState<string | null>(null);
  const { theme, setTheme, mounted } = useTheme();
  const { getFavoriteTools } = useFavorites();

  // Reset navigation state when the selected tool updates (navigation complete)
  useEffect(() => {
    if (selectedTool?.id === isNavigatingTo) {
      setIsNavigatingTo(null);
    }
  }, [selectedTool, isNavigatingTo]);

  const handleToolClick = useCallback((tool: Tool) => {
    setIsNavigatingTo(tool.id);
    NProgress.start();
    onToolSelect(tool);
  }, [onToolSelect]);

  // Refs for category elements to enable scroll-into-view
  const categoryRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  // Refs for individual tool elements to scroll to the exact tool
  const toolRefs = useRef<Map<string, HTMLButtonElement>>(new Map());

  // Reference to the scrollable container
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Use favorites from props if provided, otherwise get from hook
  const visibleTools = useMemo(() => categories.flatMap((c) => c.tools), [categories]);
  const favoriteTools = propFavoriteTools ?? getFavoriteTools(visibleTools);

  // ─── Memoized search: compute filtered tools ONCE per query change ───
  const filteredData = useMemo(() => {
    const queryLower = searchQuery.toLowerCase();
    const matchesTool = (tool: Tool) =>
      tool.name.toLowerCase().includes(queryLower) ||
      tool.keywords.some(kw => kw.toLowerCase().includes(queryLower)) ||
      tool.description.toLowerCase().includes(queryLower);

    const perCategory = new Map<string, Tool[]>();
    const matchingCategoryIds = new Set<string>();
    const allFiltered: (Tool & { categoryName: string; categoryId: string })[] = [];

    for (const cat of categories) {
      const filtered = searchQuery === '' ? cat.tools : cat.tools.filter(matchesTool);
      perCategory.set(cat.id, filtered);
      if (searchQuery !== '' && filtered.length > 0) {
        matchingCategoryIds.add(cat.id);
        for (const tool of filtered) {
          allFiltered.push({ ...tool, categoryName: cat.name, categoryId: cat.id });
        }
      }
    }
    return { perCategory, matchingCategoryIds, allFiltered };
  }, [searchQuery, categories]);

  // Auto-expand categories with search results, collapse when search cleared
  useEffect(() => {
    if (searchQuery !== '') {
      const categoriesToExpand = new Set(manuallyExpandedCategories);
      for (const id of filteredData.matchingCategoryIds) {
        categoriesToExpand.add(id);
      }
      setExpandedCategories(categoriesToExpand);
    } else {
      setExpandedCategories(new Set(manuallyExpandedCategories));
    }
  }, [searchQuery, manuallyExpandedCategories, filteredData.matchingCategoryIds]);

  // Auto-expand the category containing the selected tool and scroll into view
  useEffect(() => {
    if (selectedTool && searchQuery === '') {
      const category = categories.find(cat =>
        cat.tools.some(t => t.id === selectedTool.id)
      );

      if (category) {
        if (!expandedCategories.has(category.id)) {
          setManuallyExpandedCategories(new Set([category.id]));
          setExpandedCategories(new Set([category.id]));
        }

        // Scroll to the exact tool element (not just the category)
        setTimeout(() => {
          const toolEl = toolRefs.current.get(selectedTool.id);
          if (toolEl) {
            toolEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          } else {
            // Fallback: scroll to category if tool ref not yet mounted
            const categoryEl = categoryRefs.current.get(category.id);
            if (categoryEl) {
              categoryEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
          }
        }, 150); // Slightly longer delay to let category expand + tool render
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedTool, categories, searchQuery]);

  // Reset scroll position when search query changes
  useEffect(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
    }
  }, [searchQuery]);

  const handleSearch = (value: string) => {
    setSearchQuery(value);
    onSearch(value);
  };

  const toggleCategory = (categoryId: string) => {
    // Accordion behavior: only one category open at a time
    if (manuallyExpandedCategories.has(categoryId)) {
      // Clicked on already-expanded category, so collapse it
      setManuallyExpandedCategories(new Set());
      setExpandedCategories(new Set());
    } else {
      // Expand this category, collapse all others
      setManuallyExpandedCategories(new Set([categoryId]));
      setExpandedCategories(new Set([categoryId]));
    }
  };

  const getThemeIcon = () => {
    if (!mounted) return Sun;
    return theme === 'dark' ? Moon : Sun;
  };

  const cycleTheme = () => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  };

  // Keyboard shortcuts
  useKeyboardShortcuts([
    {
      key: globalShortcuts.FOCUS_SEARCH,
      ctrlKey: true,
      description: 'Focus search',
      action: () => {
        const searchInput = document.querySelector('input[placeholder*="Search"]') as HTMLInputElement;
        searchInput?.focus();
      },
      scope: 'global'
    },
    {
      key: globalShortcuts.TOGGLE_THEME,
      ctrlKey: true,
      description: 'Toggle theme',
      action: cycleTheme,
      scope: 'global'
    },
  ]);

  const ThemeIcon = getThemeIcon();



  return (
    <div className="flex flex-col h-full workbench-panel border-r border-border/50 transition-all duration-300 ease-in-out">
      {/* Enhanced Header */}
      <div className="p-4 border-b border-border/50 transition-all duration-300 ease-in-out">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold">
              <Link href="/" className="text-primary inline-block hover:opacity-90 transition-opacity no-underline" onClick={(e) => { e.preventDefault(); onHome?.(); }}>KeySec</Link>
            </h1>
          </div>
          <div className="flex items-center gap-1">
            {/* Home only; Back removed */}
            <Button asChild variant="ghost" size="icon" className="h-8 w-8 transition-all duration-200" title="Home">
              <Link href="/" onClick={(e) => { e.preventDefault(); onHome?.(); }}>
                <Home className="h-4 w-4" />
              </Link>
            </Button>
            <HelpDialog>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 transition-all duration-200"
                title="Help & Shortcuts"
              >
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </Button>
            </HelpDialog>
            <Button
              variant="ghost"
              size="icon"
              onClick={cycleTheme}
              className="h-8 w-8 transition-all duration-200"
              title={mounted ? `Switch to ${theme === 'light' ? 'dark' : theme === 'dark' ? 'system' : 'light'} theme` : 'Toggle theme'}
            >
              <ThemeIcon className="h-4 w-4" />
            </Button>
            {/* Collapse Sidebar Button (Desktop & Mobile) */}
            {onClose && (
              <Button
                variant="ghost"
                size="icon"
                onClick={onClose}
                className="h-8 w-8 transition-all duration-200 mr-1 text-muted-foreground hover:text-foreground"
                title="Collapse Sidebar (Ctrl+B)"
                aria-label="Collapse Sidebar"
              >
                <Menu className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>

        {/* Enhanced Search */}
        <div className="relative group">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground transition-colors group-focus-within:text-primary" />
          <Input
            placeholder="Search tools & algorithms..."
            value={searchQuery}
            onChange={(e) => handleSearch(e.target.value)}
            className="pl-9 transition-all duration-200 focus:ring-2 focus:ring-primary/20"
          />
          {searchQuery && (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => handleSearch('')}
              className="absolute right-1 top-1 h-6 w-6 hover:bg-muted"
            >
              <svg className="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </Button>
          )}
          {/* Recipes Button */}
          <div className="mt-3 pt-3 border-t border-border/60 grid grid-cols-2 gap-2">
            <Button
              asChild
              variant="outline"
              className="w-full justify-center gap-2 h-9 rounded-lg border-border/60 bg-muted/40 hover:bg-muted/60 text-sm px-2"
            >
              <Link href="/recipes" aria-label="Open Recipes" className="no-underline">
                <BookOpen className="h-4 w-4" />
                <span className="font-medium">Recipes</span>
              </Link>
            </Button>
            <Button
              asChild
              variant="outline"
              className="w-full justify-center gap-2 h-9 rounded-lg border-border/60 bg-muted/40 hover:bg-muted/60 text-sm px-2"
            >
              <Link href={GITHUB_REPO_URL} target="_blank" rel="noopener noreferrer" aria-label="Star KeySec on GitHub" className="no-underline">
                <Star className="h-4 w-4 fill-current" aria-hidden="true" />
                <span className="font-medium">Star on GitHub</span>
              </Link>
            </Button>
          </div>
        </div>
      </div>

      {/* Enhanced Categories */}
      <div ref={scrollContainerRef} className="flex-1 overflow-y-auto scrollbar-thin p-3 transition-all duration-300 ease-in-out">
        <div className="space-y-2">
          {/* Favorites Section - Always visible */}
          <div className="animate-fade-in">
            <button
              onClick={() => toggleCategory('favorites')}
              className={cn(
                "w-full flex items-center justify-between px-3 py-2.5 text-left text-sm font-medium rounded-xl transition-all duration-200 border border-border bg-card",
                "hover:bg-accent/80 hover:text-accent-foreground hover:border-primary/50",
                expandedCategories.has('favorites') && "bg-accent/50 text-accent-foreground shadow-sm border-primary/50"
              )}
            >
              <div className="flex items-center gap-3">
                <div className={cn(
                  "p-1.5 rounded-lg transition-all duration-200",
                  expandedCategories.has('favorites') ? "bg-warning text-warning-foreground" : "bg-muted"
                )}>
                  <Star className={cn("h-3.5 w-3.5", expandedCategories.has('favorites') ? "fill-current" : "text-warning")} />
                </div>
                <span>Favorites</span>
                <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
                  {favoriteTools.length}
                </span>
              </div>
              <div className={cn(
                "transition-transform duration-200 text-muted-foreground",
                expandedCategories.has('favorites') ? "rotate-90" : "rotate-0"
              )}>
                <svg className="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </div>
            </button>
            {expandedCategories.has('favorites') && (
              <div className="ml-6 mt-2 space-y-1 animate-slide-in-left">
                {favoriteTools.length > 0 ? (
                  favoriteTools.map((tool, index) => (
                    <button
                      key={tool.id}
                      onClick={() => handleToolClick(tool)}
                      className={cn(
                        "w-full text-left px-3 py-2 text-sm rounded-lg transition-all duration-200 group",
                        "hover:bg-muted/80 hover:text-foreground",
                        selectedTool?.id === tool.id && "bg-primary text-primary-foreground shadow-sm"
                      )}
                      style={{ animationDelay: `${index * 0.05}s` }}
                    >
                      <div className="flex items-center gap-2">
                        <Star className="h-3 w-3 text-warning fill-current shrink-0" />
                        <div className="min-w-0 flex-1">
                          <div className={cn("font-medium truncate flex items-center gap-1.5", isNavigatingTo === tool.id && "text-primary dark:text-primary-foreground")}>
                            {tool.name}
                            {isNavigatingTo === tool.id && <Loader2 className="h-3 w-3 animate-spin shrink-0" />}
                          </div>
                          <div className="text-xs opacity-75 truncate">{tool.description}</div>
                        </div>
                      </div>
                    </button>
                  ))
                ) : (
                  <div className="px-3 py-2 text-sm text-muted-foreground">
                    No favorites yet. Click the star icon on any tool to add it here.
                  </div>
                )}
              </div>
            )}
            <div className="h-px bg-border/50 my-2 mx-3" />
          </div>

          {/* Recent Tools Section */}
          {recentTools.length > 0 && searchQuery === '' && (
            <div className="animate-fade-in">
              <button
                onClick={() => toggleCategory('recent')}
                className={cn(
                  "w-full flex items-center justify-between px-3 py-2.5 text-left text-sm font-medium rounded-xl transition-all duration-200 border border-border bg-card",
                  "hover:bg-accent/80 hover:text-accent-foreground hover:border-primary/50",
                  expandedCategories.has('recent') && "bg-accent/50 text-accent-foreground shadow-sm border-primary/50"
                )}
              >
                <div className="flex items-center gap-3">
                  <div className={cn(
                    "p-1.5 rounded-lg transition-all duration-200",
                    expandedCategories.has('recent') ? "bg-primary text-primary-foreground" : "bg-muted"
                  )}>
                    <Clock className={cn("h-3.5 w-3.5", !expandedCategories.has('recent') && "text-primary")} />
                  </div>
                  <span>Recent</span>
                  <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
                    {recentTools.length}
                  </span>
                </div>
                <div className={cn(
                  "transition-transform duration-200 text-muted-foreground",
                  expandedCategories.has('recent') ? "rotate-90" : "rotate-0"
                )}>
                  <svg className="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </div>
              </button>
              {expandedCategories.has('recent') && (
                <div className="ml-6 mt-2 space-y-1 animate-slide-in-left">
                  {recentTools.map((tool, index) => (
                    <button
                      key={tool.id}
                      onClick={() => handleToolClick(tool)}
                      className={cn(
                        "w-full text-left px-3 py-2 text-sm rounded-lg transition-all duration-200 group",
                        "hover:bg-muted/80 hover:text-foreground",
                        selectedTool?.id === tool.id && "bg-primary text-primary-foreground shadow-sm"
                      )}
                      style={{ animationDelay: `${index * 0.05}s` }}
                    >
                      <div className="flex items-center gap-2">
                        <Clock className="h-3 w-3 text-muted-foreground shrink-0" />
                        <div className="min-w-0 flex-1">
                          <div className={cn("font-medium truncate flex items-center gap-1.5", isNavigatingTo === tool.id && "text-primary dark:text-primary-foreground")}>
                            {tool.name}
                            {isNavigatingTo === tool.id && <Loader2 className="h-3 w-3 animate-spin shrink-0" />}
                          </div>
                          <div className="text-xs opacity-75 truncate">{tool.description}</div>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
              <div className="h-px bg-border/50 my-2 mx-3" />
            </div>
          )}

          {/* Direct Tool Search Results - Show when searching */}
          {searchQuery !== '' && filteredData.allFiltered.length > 0 && (
            <div className="animate-fade-in mb-4">
              <div className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-muted-foreground mb-2">
                <Search className="h-4 w-4 text-primary" />
                <span>Search Results ({filteredData.allFiltered.length})</span>
              </div>
              <div className="space-y-1">
                {filteredData.allFiltered.map((tool, index) => (
                  <button
                    key={tool.id}
                    onClick={() => {
                      handleToolClick(tool);
                      if (!expandedCategories.has(tool.categoryId)) {
                        setExpandedCategories(prev => new Set([...prev, tool.categoryId]));
                      }
                    }}
                    className={cn(
                      "w-full text-left px-3 py-2.5 text-sm rounded-lg transition-all duration-200",
                      "hover:bg-muted/80 hover:text-foreground border border-transparent hover:border-border/50",
                      selectedTool?.id === tool.id && "bg-primary text-primary-foreground shadow-sm border-primary/20"
                    )}
                    style={{ animationDelay: `${index * 0.03}s` }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <div className={cn("font-medium truncate flex items-center gap-1.5", isNavigatingTo === tool.id && "text-primary dark:text-primary-foreground")}>
                          {tool.name}
                          {isNavigatingTo === tool.id && <Loader2 className="h-3 w-3 animate-spin shrink-0" />}
                        </div>
                        <div className="text-xs opacity-75 truncate mt-0.5 flex items-center gap-2">
                          <span>{tool.description}</span>
                          <span className="text-muted-foreground/60">•</span>
                          <span className="text-muted-foreground/80">{tool.categoryName}</span>
                        </div>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
              <div className="h-px bg-border my-3 mx-3" />
            </div>
          )}

          {categories.map((category, categoryIndex) => {
            const IconComponent = categoryIcons[category.id] || Hash;
            const isExpanded = expandedCategories.has(category.id);
            const filteredTools = filteredData.perCategory.get(category.id) || [];

            return (
              <div key={category.id} className="animate-fade-in" style={{ animationDelay: `${categoryIndex * 0.1}s` }}>
                <button
                  ref={(el) => {
                    if (el) categoryRefs.current.set(category.id, el);
                    else categoryRefs.current.delete(category.id);
                  }}
                  onClick={() => toggleCategory(category.id)}
                  className={cn(
                    "w-full flex items-center justify-between px-3 py-2.5 text-left text-sm font-medium rounded-xl transition-all duration-200 border border-border bg-card",
                    "hover:bg-accent/80 hover:text-accent-foreground hover:border-primary/50",
                    isExpanded && "bg-accent/50 text-accent-foreground shadow-sm border-primary/50"
                  )}
                >
                  <div className="flex items-center gap-3">
                    <div className={cn(
                      "p-1.5 rounded-lg transition-all duration-200",
                      isExpanded ? "bg-primary text-primary-foreground" : "bg-muted"
                    )}>
                      <IconComponent className="h-3.5 w-3.5" />
                    </div>
                    <span>{category.name}</span>
                    <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
                      {filteredTools.length}
                    </span>
                  </div>
                  <div className={cn(
                    "transition-transform duration-200 text-muted-foreground",
                    isExpanded ? "rotate-90" : "rotate-0"
                  )}>
                    <svg className="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </div>
                </button>

                {isExpanded && (
                  <div className="ml-6 mt-2 space-y-1 animate-slide-in-left">
                    {filteredTools.length > 0 && (
                      <div className="flex flex-col rounded-lg border border-border/40 bg-card overflow-hidden mb-2">
                        {filteredTools.map((tool, toolIndex) => (
                          <button
                            key={tool.id}
                            ref={(el) => {
                              if (el) toolRefs.current.set(tool.id, el);
                              else toolRefs.current.delete(tool.id);
                            }}
                            onClick={() => handleToolClick(tool)}
                            className={cn(
                              "w-full text-left px-3 py-3 text-sm transition-colors duration-200",
                              "hover:bg-muted/80 hover:text-foreground",
                              "border-b border-border/40 last:border-0",
                              selectedTool?.id === tool.id && "bg-primary text-primary-foreground shadow-sm"
                            )}
                            style={{ animationDelay: `${toolIndex * 0.05}s` }}
                          >
                            <div className={cn("font-medium flex items-center gap-1.5", isNavigatingTo === tool.id && "text-primary dark:text-primary-foreground")}>
                              {tool.name}
                              {isNavigatingTo === tool.id && <Loader2 className="h-3 w-3 animate-spin shrink-0" />}
                            </div>
                            <div className="text-xs opacity-75 truncate mt-0.5">{tool.description}</div>
                          </button>
                        ))}
                      </div>
                    )}


                    {category.subcategories?.map((subcategory) => {
                      const filteredSubTools = subcategory.tools.filter(tool =>
                        searchQuery === '' ||
                        tool.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                        tool.keywords.some(keyword =>
                          keyword.toLowerCase().includes(searchQuery.toLowerCase())
                        )
                      );

                      return filteredSubTools.length > 0 ? (
                        <div key={subcategory.id} className="ml-3 mt-2">
                          <div className="text-xs font-medium text-muted-foreground mb-2 px-2 py-1 bg-muted/50 rounded-md">
                            {subcategory.name}
                          </div>
                          {filteredSubTools.map((tool) => (
                            <button
                              key={tool.id}
                              ref={(el) => {
                                if (el) toolRefs.current.set(tool.id, el);
                                else toolRefs.current.delete(tool.id);
                              }}
                              onClick={() => handleToolClick(tool)}
                              className={cn(
                                "w-full text-left px-3 py-2 text-sm rounded-lg transition-all duration-200",
                                "hover:bg-muted/80 hover:text-foreground",
                                selectedTool?.id === tool.id && "bg-primary text-primary-foreground shadow-sm"
                              )}
                            >
                              <div className={cn("font-medium flex items-center gap-1.5", isNavigatingTo === tool.id && "text-primary dark:text-primary-foreground")}>
                                {tool.name}
                                {isNavigatingTo === tool.id && <Loader2 className="h-3 w-3 animate-spin shrink-0" />}
                              </div>
                              <div className="text-xs opacity-75 truncate mt-0.5">{tool.description}</div>
                            </button>
                          ))}
                        </div>
                      ) : null;
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Enhanced Footer */}
      <div className="px-4 py-3 border-t border-border/50 bg-muted/30">
        <div className="text-xs">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">
              {categories.reduce((sum, cat) => sum + cat.tools.length, 0)} tools
            </span>
            <div className="flex items-center gap-1">
              <div className="w-1.5 h-1.5 rounded-full bg-success animate-pulse" />
              <span className="text-muted-foreground">Ready</span>
            </div>
          </div>
        </div>
        {/* Credits */}
        <div className="mt-2 text-center space-y-1.5">
          <Button asChild variant="outline" size="sm" className="rounded-full w-full sm:w-auto">
            <Link href="https://buymeacoffee.com/cypher_21" target="_blank" rel="noopener noreferrer">
              <span className="mr-1" role="img" aria-label="coffee">☕</span>
              Buy me a coffee
            </Link>
          </Button>
          <p className="text-[11px] text-muted-foreground">
            Open source (MIT) · v{appVersion} ·{' '}
            <Link href={GITHUB_REPO_URL} target="_blank" rel="noopener noreferrer" className="hover:text-foreground hover:underline">
              Contribute
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
});

Sidebar.displayName = 'Sidebar';