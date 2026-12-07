"use client";

import { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import { Command } from 'cmdk';
import { Search, Hash, Code, Key, FileText, Zap, Clock, Star, FileCheck, Lock, Layers, Palette, Terminal, Calculator, FileCode, BookOpen, Sparkles, Globe, Package } from 'lucide-react';
import type { DiscoveryCategory, ToolSummary } from '@/core/discovery';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import * as VisuallyHidden from '@radix-ui/react-visually-hidden';

import { fuzzySearchTools } from '@/lib/search-utils';

interface CommandPaletteProps<T extends ToolSummary> {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categories: DiscoveryCategory<T>[];
  onToolSelect: (tool: T) => void;
  recentTools?: T[];
  favoriteTools?: T[];
}

export function CommandPalette<T extends ToolSummary>({
  open,
  onOpenChange,
  categories,
  onToolSelect,
  recentTools = [],
  favoriteTools = []
}: CommandPaletteProps<T>) {
  const [search, setSearch] = useState('');
  const allTools = useMemo(() => categories.flatMap(c => c.tools), [categories]);
  const fuzzyResults = useMemo(() => search ? fuzzySearchTools(search, allTools) : [], [search, allTools]);

  // Reset search when dialog closes
  useEffect(() => {
    if (!open) {
      setSearch('');
    }
  }, [open]);

  const listRef = useRef<HTMLDivElement>(null);

  // Reset scroll when search changes - use requestAnimationFrame to ensure DOM is updated
  useEffect(() => {
    requestAnimationFrame(() => {
      if (listRef.current) {
        listRef.current.scrollTop = 0;
      }
    });
  }, [search]);

  const getCategoryIcon = (categoryId: string) => {
    switch (categoryId) {
      case 'hash':
        return Hash;
      case 'encoding':
        return Code;
      case 'cipher':
        return Key;
      case 'compression':
        return Package;
      case 'formats':
        return FileCode;
      case 'parsers':
        return BookOpen;
      case 'generators':
        return Sparkles;
      case 'password-hashing':
        return Lock;
      case 'certificates':
        return FileCheck;
      case 'blockchain':
        return Layers;
      case 'color':
        return Palette;
      case 'developer':
        return Terminal;
      case 'math':
        return Calculator;
      case 'networking':
        return Globe;
      case 'text':
        return FileText;
      default:
        return Zap;
    }
  };

  const handleSelect = useCallback((tool: T) => {
    onToolSelect(tool);
    onOpenChange(false);
  }, [onToolSelect, onOpenChange]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="overflow-hidden p-0 shadow-lg max-w-2xl">
        <VisuallyHidden.Root>
          <DialogTitle>Command Palette - Search Tools</DialogTitle>
        </VisuallyHidden.Root>
        <Command shouldFilter={!search} className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-muted-foreground [&_[cmdk-group]:not([hidden])_~[cmdk-group]]:pt-0 [&_[cmdk-group]]:px-2 [&_[cmdk-input-wrapper]_svg]:h-5 [&_[cmdk-input-wrapper]_svg]:w-5 [&_[cmdk-input]]:h-12 [&_[cmdk-item]]:px-2 [&_[cmdk-item]]:py-3 [&_[cmdk-item]_svg]:h-5 [&_[cmdk-item]_svg]:w-5 [&_[cmdk-item][data-selected=true]]:bg-primary/15 [&_[cmdk-item][data-selected=true]]:border-2 [&_[cmdk-item][data-selected=true]]:border-primary/50 [&_[cmdk-item][data-selected=true]]:shadow-md [&_[cmdk-item][data-selected=true]]:ring-2 [&_[cmdk-item][data-selected=true]]:ring-primary/20">
          <div className="flex items-center border-b px-3">
            <Search className="mr-2 h-4 w-4 shrink-0 opacity-50" />
            <Command.Input
              value={search}
              onValueChange={setSearch}
              placeholder="Search tools..."
              className="flex h-11 w-full rounded-md bg-transparent py-3 text-sm outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50"
            />
          </div>
          <Command.List ref={listRef} className="max-h-[400px] overflow-y-auto overflow-x-hidden p-2">
            <Command.Empty className="py-6 text-center text-sm text-muted-foreground">
              No tools found.
            </Command.Empty>

            {/* Fuzzy Search Results */}
            {search && fuzzyResults.length > 0 && (
              <Command.Group heading="Search Results">
                {fuzzyResults.map(({ tool }) => {
                  const CatIcon = getCategoryIcon(tool.category);
                  return (
                    <Command.Item
                      key={`result-${tool.id}`}
                      value={`${tool.name} ${tool.description} ${tool.keywords?.join(' ')}`}
                      onSelect={() => handleSelect(tool)}
                      className="flex items-center gap-3 rounded-lg px-3 py-2 cursor-pointer hover:bg-accent"
                    >
                      <CatIcon className="h-4 w-4 text-muted-foreground" />
                      <div className="flex-1">
                        <div className="font-medium">{tool.name}</div>
                        <div className="text-xs text-muted-foreground line-clamp-1">
                          {tool.description}
                        </div>
                      </div>
                    </Command.Item>
                  );
                })}
              </Command.Group>
            )}

            {/* Recent Tools */}
            {recentTools.length > 0 && !search && (
              <Command.Group heading="Recent">
                {recentTools.map((tool) => {
                  const Icon = Clock;
                  return (
                    <Command.Item
                      key={`recent-${tool.id}`}
                      value={`recent-${tool.name}-${tool.keywords?.join(' ')}`}
                      onSelect={() => handleSelect(tool)}
                      className="flex items-center gap-3 rounded-lg px-3 py-2 cursor-pointer hover:bg-accent"
                    >
                      <Icon className="h-4 w-4 text-muted-foreground" />
                      <div className="flex-1">
                        <div className="font-medium">{tool.name}</div>
                        <div className="text-xs text-muted-foreground line-clamp-1">
                          {tool.description}
                        </div>
                      </div>
                      <kbd className="pointer-events-none hidden h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium opacity-100 sm:flex">
                        <span className="text-xs">↵</span>
                      </kbd>
                    </Command.Item>
                  );
                })}
              </Command.Group>
            )}

            {/* Favorite Tools */}
            {favoriteTools.length > 0 && !search && (
              <Command.Group heading="Favorites">
                {favoriteTools.map((tool) => {
                  const Icon = Star;
                  return (
                    <Command.Item
                      key={`favorite-${tool.id}`}
                      value={`favorite-${tool.name}-${tool.keywords?.join(' ')}`}
                      onSelect={() => handleSelect(tool)}
                      className="flex items-center gap-3 rounded-lg px-3 py-2 cursor-pointer hover:bg-accent"
                    >
                      <Icon className="h-4 w-4 text-warning fill-warning" />
                      <div className="flex-1">
                        <div className="font-medium">{tool.name}</div>
                        <div className="text-xs text-muted-foreground line-clamp-1">
                          {tool.description}
                        </div>
                      </div>
                    </Command.Item>
                  );
                })}
              </Command.Group>
            )}

            {/* All Categories - only show when NOT searching */}
            {!search && categories.map((category) => {
              const Icon = getCategoryIcon(category.id);
              return (
                <Command.Group key={category.id} heading={category.name}>
                  {category.tools.map((tool) => (
                    <Command.Item
                      key={tool.id}
                      value={`${tool.name} ${tool.description} ${tool.keywords?.join(' ')}`}
                      onSelect={() => handleSelect(tool)}
                      className="flex items-center gap-3 rounded-lg px-3 py-2 cursor-pointer hover:bg-accent"
                    >
                      <Icon className="h-4 w-4 text-muted-foreground" />
                      <div className="flex-1">
                        <div className="font-medium">{tool.name}</div>
                        <div className="text-xs text-muted-foreground line-clamp-1">
                          {tool.description}
                        </div>
                      </div>
                    </Command.Item>
                  ))}
                </Command.Group>
              );
            })}
          </Command.List>

          <div className="border-t p-2 text-xs text-muted-foreground flex items-center justify-between">
            <div className="flex gap-4">
              <div className="flex items-center gap-1">
                <kbd className="pointer-events-none inline-flex h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium">
                  ↑↓
                </kbd>
                <span>Navigate</span>
              </div>
              <div className="flex items-center gap-1">
                <kbd className="pointer-events-none inline-flex h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium">
                  Enter
                </kbd>
                <span>Select</span>
              </div>
              <div className="flex items-center gap-1">
                <kbd className="pointer-events-none inline-flex h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium">
                  Esc
                </kbd>
                <span>Close</span>
              </div>
            </div>
          </div>
        </Command>
      </DialogContent>
    </Dialog>
  );
}
