"use client";

import { useMemo, useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { Tool } from '@/types';
import { Sidebar } from '@/components/sidebar';
import { ToolExecutor } from '@/components/tool-executor';
import { JWTInteractive } from '@/components/jwt-interactive';
import { JWTEncode } from '@/components/jwt-encode';
import { MagicBar } from '@/components/magic-bar';
import { CommandPalette } from '@/components/command-palette';
import { categories as allCategories, allTools } from '@/core/registry';
import { useRecentTools } from '@/hooks/use-recent-tools';
import { useFavorites } from '@/hooks/use-favorites';
import { useKeyboardShortcuts } from '@/hooks/use-keyboard-shortcuts';
import { useSearchParams } from 'next/navigation';
import { parseShareableLink } from '@/lib/export-utils';

function HomeInner() {
  const [selectedTool, setSelectedTool] = useState<Tool | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [magicBarInput, setMagicBarInput] = useState('');
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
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
      key: '/',
      ctrlKey: true,
      description: 'Toggle sidebar',
      action: () => setIsSidebarOpen(prev => !prev),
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
                <Link href="/" className="text-gradient inline-block no-underline">Keyora</Link>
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

            <div className="p-4 lg:p-8">
              <div className="max-w-5xl mx-auto space-y-8 lg:space-y-12">
                {/* Enhanced Welcome Header */}
                <div className="text-center space-y-6 hidden lg:block">
                  <div className="space-y-4 flex flex-col items-center">
                    <div className="inline-block mx-auto">
                      <h1 className="text-6xl xl:text-7xl font-extrabold tracking-tight leading-tight animate-fade-in">
                        <Link href="/" className="text-gradient inline-block no-underline">Keyora</Link>
                      </h1>
                      <div className="h-1 w-full bg-gradient-to-r from-transparent via-primary to-transparent mt-2 animate-shimmer rounded-full" />
                    </div>
                    <p className="text-2xl text-foreground/90 font-semibold animate-slide-in-left">
                      Next‑Generation Cryptographic Toolkit
                    </p>
                    <p className="text-base text-muted-foreground max-w-3xl mx-auto animate-slide-in-right">
                      Perform Secure Hashing, Encoding/Decoding, and Cipher Operations — all in your browser. Fast, Private, and Built for Developers and Researchers.
                    </p>
                  </div>

                  <div className="flex items-center justify-center gap-4 text-sm text-muted-foreground animate-scale-in">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-success/80 animate-pulse" />
                      <span className="tabular-nums">{filteredCategories.length}</span>
                      <span>Categories</span>
                    </div>
                    <span className="opacity-50">•</span>
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-info/80 animate-pulse" style={{ animationDelay: '0.5s' }} />
                      <span className="tabular-nums">{filteredCategories.reduce((sum, c) => sum + c.tools.length, 0)}</span>
                      <span>Tools</span>
                    </div>
                    <span className="opacity-50">•</span>
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-warning/80 animate-pulse" style={{ animationDelay: '1s' }} />
                      <span>Real‑Time Processing</span>
                    </div>
                  </div>
                </div>

                {/* Enhanced Magic Bar - Always visible when no tool selected */}
                <div id="magic-bar" className="animate-fade-in">
                  <MagicBar
                    onToolSelect={handleToolSelectFromMagicBar}
                    onInputChange={setMagicBarInput}
                    initialInput={magicBarInput}
                  />
                </div>

                {/* Enhanced Feature Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
                  {/* Quick Start Guide */}
                  <div className="glass-card p-6 rounded-xl border border-border/60 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all animate-slide-in-left">
                    <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-primary" />
                      Quick Start
                    </h3>
                    <ul className="space-y-3 text-sm text-muted-foreground">
                      <li className="flex items-start gap-3">
                        <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                          <span className="text-xs font-bold text-primary">1</span>
                        </div>
                        <span>Paste or drop your data into the <span className="font-medium text-foreground">Magic Bar</span> — Keyora will suggest the right tools automatically.</span>
                      </li>
                      <li className="flex items-start gap-3">
                        <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                          <span className="text-xs font-bold text-primary">2</span>
                        </div>
                        <span>Browse or Search the Left Sidebar to Discover Tools and Categories.</span>
                      </li>
                      <li className="flex items-start gap-3">
                        <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                          <span className="text-xs font-bold text-primary">3</span>
                        </div>
                        <span>Press <span className="font-medium text-foreground">Ctrl+K</span> to open the command palette for quick access.</span>
                      </li>
                    </ul>
                  </div>

                  {/* Popular Categories */}
                  <div className="glass-card p-6 rounded-xl border border-border/60 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all animate-scale-in">
                    <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-info" />
                      Popular Categories
                    </h3>
                    <div className="space-y-2">
                      {filteredCategories.slice(0, 6).map((category) => (
                        <div key={category.id} className="flex items-center justify-between text-sm py-1">
                          <span className="font-medium">{category.name}</span>
                          <span className="text-muted-foreground bg-muted px-2 py-0.5 rounded-full text-xs">
                            {category.tools.length}
                          </span>
                        </div>
                      ))}
                      {filteredCategories.length > 6 && (
                        <div className="text-xs text-muted-foreground pt-2 border-t">
                          +{filteredCategories.length - 6} more categories
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Key Features */}
                  <div className="glass-card p-6 rounded-xl border border-border/60 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all animate-slide-in-right">
                    <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-success" />
                      Key Features
                    </h3>
                    <ul className="space-y-3 text-sm text-muted-foreground">
                      <li className="flex items-center gap-2">
                        <div className="w-1.5 h-1.5 rounded-full bg-success flex-shrink-0" />
                        <span>100% client‑side — your data never leaves the browser</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <div className="w-1.5 h-1.5 rounded-full bg-success flex-shrink-0" />
                        <span>Dark/Light themes with system preference</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <div className="w-1.5 h-1.5 rounded-full bg-success flex-shrink-0" />
                        <span>Mobile‑first, responsive UI</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <div className="w-1.5 h-1.5 rounded-full bg-success flex-shrink-0" />
                        <span>Real‑time processing as you type</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <div className="w-1.5 h-1.5 rounded-full bg-success flex-shrink-0" />
                        <span>No tracking, logging, or external requests</span>
                      </li>
                    </ul>
                  </div>
                </div>

                {/* Pro Tips Section */}
                <div className="glass-card p-6 rounded-xl border border-border/60 shadow-sm hover:shadow-md transition-all animate-fade-in">
                  <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-warning" />
                    Pro Tips
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-muted-foreground">
                    <div className="flex items-start gap-3">
                      <div className="w-6 h-6 rounded-full bg-warning/10 flex items-center justify-center flex-shrink-0">
                        <span className="text-xs">💡</span>
                      </div>
                      <div>
                        <div className="font-medium text-foreground mb-1">Chain operations</div>
                        <div>Pipe Results Between Tools to Build Multi‑Step Transformations.</div>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <div className="w-6 h-6 rounded-full bg-info/10 flex items-center justify-center flex-shrink-0">
                        <span className="text-xs">🔍</span>
                      </div>
                      <div>
                        <div className="font-medium text-foreground mb-1">Smart search</div>
                        <div>Search by keywords, algorithm names, or input/output formats to find the right tool faster.</div>
                      </div>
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
    </div>
  );
}

export default function Home() {
  return (
    <Suspense fallback={null}>
      <HomeInner />
    </Suspense>
  );
}
