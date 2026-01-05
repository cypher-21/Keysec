"use client";

import { useState, useMemo } from 'react';
import type { ComponentType } from 'react';
import { Tool } from '@/types';
import { categories as allCategories } from '@/core/registry';
import {
    Hash, Code, Key, FileText, Package, FileCode, BookOpen,
    Lock, FileCheck, Layers, Palette, Terminal, Calculator,
    Sparkles, Globe, Wand2, Brain, Shield, Binary, X, Search, Folder, ArrowRight
} from 'lucide-react';
import {
    Dialog,
    DialogContent,
    DialogTitle,
} from '@/components/ui/dialog';
import { VisuallyHidden } from '@radix-ui/react-visually-hidden';

interface AllToolsModalProps {
    isOpen: boolean;
    onClose: () => void;
    onToolSelect: (tool: Tool) => void;
}

// Category icons with colors
const categoryConfig: Record<string, { icon: ComponentType<{ className?: string }>, color: string }> = {
    hash: { icon: Hash, color: 'text-blue-500 bg-blue-500/10' },
    encoding: { icon: Code, color: 'text-purple-500 bg-purple-500/10' },
    cipher: { icon: Key, color: 'text-amber-500 bg-amber-500/10' },
    text: { icon: FileText, color: 'text-emerald-500 bg-emerald-500/10' },
    compression: { icon: Package, color: 'text-cyan-500 bg-cyan-500/10' },
    formats: { icon: FileCode, color: 'text-pink-500 bg-pink-500/10' },
    parsers: { icon: BookOpen, color: 'text-orange-500 bg-orange-500/10' },
    'password-hashing': { icon: Lock, color: 'text-red-500 bg-red-500/10' },
    certificates: { icon: FileCheck, color: 'text-teal-500 bg-teal-500/10' },
    blockchain: { icon: Layers, color: 'text-indigo-500 bg-indigo-500/10' },
    color: { icon: Palette, color: 'text-rose-500 bg-rose-500/10' },
    developer: { icon: Terminal, color: 'text-slate-500 bg-slate-500/10' },
    math: { icon: Calculator, color: 'text-violet-500 bg-violet-500/10' },
    generators: { icon: Sparkles, color: 'text-yellow-500 bg-yellow-500/10' },
    networking: { icon: Globe, color: 'text-sky-500 bg-sky-500/10' },
    magic: { icon: Wand2, color: 'text-fuchsia-500 bg-fuchsia-500/10' },
    ai: { icon: Brain, color: 'text-lime-500 bg-lime-500/10' },
    'security-analysis': { icon: Shield, color: 'text-red-600 bg-red-600/10' },
    forensics: { icon: Binary, color: 'text-gray-500 bg-gray-500/10' },
};

export function AllToolsModal({ isOpen, onClose, onToolSelect }: AllToolsModalProps) {
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

    // Get all categories with tools
    const categoriesWithTools = useMemo(() => {
        return allCategories.filter(cat => cat.tools.length > 0);
    }, []);

    // Total tools count
    const totalTools = useMemo(() => {
        return categoriesWithTools.reduce((sum, cat) => sum + cat.tools.length, 0);
    }, [categoriesWithTools]);

    // Filter tools based on search and category
    const filteredCategories = useMemo(() => {
        const query = searchQuery.toLowerCase().trim();

        return categoriesWithTools.map(category => {
            let tools = category.tools;

            // Filter by category if selected
            if (selectedCategory && category.id !== selectedCategory) {
                return { ...category, tools: [] };
            }

            // Filter by search query
            if (query) {
                tools = tools.filter(tool =>
                    tool.name.toLowerCase().includes(query) ||
                    tool.description.toLowerCase().includes(query) ||
                    tool.keywords?.some(kw => kw.toLowerCase().includes(query))
                );
            }

            return { ...category, tools };
        }).filter(cat => cat.tools.length > 0);
    }, [categoriesWithTools, searchQuery, selectedCategory]);

    // Count of filtered tools
    const filteredToolsCount = useMemo(() => {
        return filteredCategories.reduce((sum, cat) => sum + cat.tools.length, 0);
    }, [filteredCategories]);

    const handleToolClick = (tool: Tool) => {
        onToolSelect(tool);
        onClose();
        setSearchQuery('');
        setSelectedCategory(null);
    };

    const getCategoryConfig = (categoryId: string) => {
        return categoryConfig[categoryId] || { icon: Folder, color: 'text-gray-500 bg-gray-500/10' };
    };

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
            <DialogContent hideClose className="max-w-7xl w-[95vw] h-[85vh] sm:h-[85vh] max-h-[95vh] p-0 gap-0 overflow-hidden flex flex-col">
                <VisuallyHidden>
                    <DialogTitle>Explore All Tools</DialogTitle>
                </VisuallyHidden>
                {/* Header */}
                <div className="flex flex-col border-b bg-card">
                    <div className="flex items-center justify-between px-4 md:px-6 py-3 md:py-4">
                        <div className="flex items-center gap-3 md:gap-4">
                            <div className="w-10 h-10 md:w-12 md:h-12 rounded-xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center">
                                <Layers className="w-5 h-5 md:w-6 md:h-6 text-primary" />
                            </div>
                            <div>
                                <h2 className="text-lg md:text-2xl font-bold text-foreground">All Tools</h2>
                                <p className="text-xs md:text-sm text-muted-foreground">
                                    {filteredToolsCount} of {totalTools} tools
                                </p>
                            </div>
                        </div>
                        <button
                            onClick={onClose}
                            className="p-2 hover:bg-muted rounded-lg transition-colors"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>
                    {/* Mobile Search */}
                    <div className="md:hidden px-4 pb-3">
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                            <input
                                type="text"
                                placeholder="Search tools..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full pl-9 pr-3 py-2 bg-background border border-input rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                            />
                        </div>
                    </div>
                </div>

                {/* Main Content - Split Layout */}
                <div className="flex-1 flex overflow-hidden">
                    {/* Left Sidebar - Categories (hidden on mobile) */}
                    <div className="hidden md:flex w-64 border-r bg-muted/30 flex-col overflow-hidden">
                        <div className="p-3 border-b">
                            <div className="relative">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                                <input
                                    type="text"
                                    placeholder="Filter tools..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className="w-full pl-9 pr-3 py-2 bg-background border border-input rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                                />
                            </div>
                        </div>

                        <div className="flex-1 overflow-y-auto p-2">
                            {/* All Categories Option */}
                            <button
                                onClick={() => setSelectedCategory(null)}
                                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-all mb-1 ${selectedCategory === null
                                    ? 'bg-primary text-primary-foreground'
                                    : 'hover:bg-muted text-foreground'
                                    }`}
                            >
                                <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${selectedCategory === null ? 'bg-primary-foreground/20' : 'bg-primary/10'}`}>
                                    <Layers className={`w-4 h-4 ${selectedCategory === null ? '' : 'text-primary'}`} />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <div className="font-medium text-sm">All Categories</div>
                                    <div className={`text-xs ${selectedCategory === null ? 'text-primary-foreground/70' : 'text-muted-foreground'}`}>
                                        {totalTools} tools
                                    </div>
                                </div>
                            </button>

                            <div className="h-px bg-border my-2" />

                            {/* Category List */}
                            {categoriesWithTools.map(cat => {
                                const config = getCategoryConfig(cat.id);
                                const Icon = config.icon;
                                const isActive = selectedCategory === cat.id;
                                const toolCount = cat.tools.filter(t => {
                                    if (!searchQuery.trim()) return true;
                                    const q = searchQuery.toLowerCase();
                                    return t.name.toLowerCase().includes(q) ||
                                        t.description.toLowerCase().includes(q) ||
                                        t.keywords?.some(kw => kw.toLowerCase().includes(q));
                                }).length;

                                if (searchQuery && toolCount === 0) return null;

                                return (
                                    <button
                                        key={cat.id}
                                        onClick={() => setSelectedCategory(isActive ? null : cat.id)}
                                        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-all mb-1 ${isActive
                                            ? 'bg-primary text-primary-foreground'
                                            : 'hover:bg-muted text-foreground'
                                            }`}
                                    >
                                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${isActive ? 'bg-primary-foreground/20' : config.color.split(' ')[1]}`}>
                                            <Icon className={`w-4 h-4 ${isActive ? '' : config.color.split(' ')[0]}`} />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <div className="font-medium text-sm truncate">{cat.name}</div>
                                            <div className={`text-xs ${isActive ? 'text-primary-foreground/70' : 'text-muted-foreground'}`}>
                                                {toolCount} tools
                                            </div>
                                        </div>
                                        {isActive && <ArrowRight className="w-4 h-4" />}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Mobile Category Tabs (visible only on mobile) */}
                    <div className="md:hidden flex-shrink-0 border-b overflow-x-auto bg-muted/30">
                        <div className="flex gap-1 p-2 min-w-max">
                            <button
                                onClick={() => setSelectedCategory(null)}
                                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${selectedCategory === null
                                    ? 'bg-primary text-primary-foreground'
                                    : 'bg-muted text-foreground hover:bg-muted/80'
                                    }`}
                            >
                                All ({totalTools})
                            </button>
                            {categoriesWithTools.map(cat => {
                                const toolCount = cat.tools.filter(t => {
                                    if (!searchQuery.trim()) return true;
                                    const q = searchQuery.toLowerCase();
                                    return t.name.toLowerCase().includes(q) ||
                                        t.description.toLowerCase().includes(q);
                                }).length;
                                if (searchQuery && toolCount === 0) return null;
                                return (
                                    <button
                                        key={cat.id}
                                        onClick={() => setSelectedCategory(selectedCategory === cat.id ? null : cat.id)}
                                        className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${selectedCategory === cat.id
                                            ? 'bg-primary text-primary-foreground'
                                            : 'bg-muted text-foreground hover:bg-muted/80'
                                            }`}
                                    >
                                        {cat.name} ({toolCount})
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Right Content - Tools Grid */}
                    <div className="flex-1 overflow-y-auto bg-background">
                        {filteredCategories.length === 0 ? (
                            <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
                                <Search className="w-16 h-16 mb-4 opacity-40" />
                                <p className="text-xl font-semibold text-foreground">No tools found</p>
                                <p className="text-sm mt-1">Try a different search term</p>
                                <button
                                    onClick={() => { setSearchQuery(''); setSelectedCategory(null); }}
                                    className="mt-4 px-4 py-2 bg-primary text-primary-foreground rounded-lg font-medium hover:bg-primary/90 transition-colors"
                                >
                                    Reset Filters
                                </button>
                            </div>
                        ) : (
                            <div className="p-6 space-y-8">
                                {filteredCategories.map(category => {
                                    const config = getCategoryConfig(category.id);
                                    const Icon = config.icon;
                                    return (
                                        <section key={category.id}>
                                            {/* Category Header */}
                                            <div className="flex items-center gap-3 mb-4">
                                                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${config.color.split(' ')[1]}`}>
                                                    <Icon className={`w-5 h-5 ${config.color.split(' ')[0]}`} />
                                                </div>
                                                <div>
                                                    <h3 className="text-lg font-bold text-foreground">{category.name}</h3>
                                                    <p className="text-xs text-muted-foreground">{category.tools.length} tools available</p>
                                                </div>
                                            </div>

                                            {/* Tools Grid */}
                                            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                                                {category.tools.map(tool => (
                                                    <button
                                                        key={tool.id}
                                                        onClick={() => handleToolClick(tool)}
                                                        className="group p-4 bg-card hover:bg-accent border border-border hover:border-primary/50 rounded-xl text-left transition-all hover:shadow-md"
                                                    >
                                                        <div className="flex items-start justify-between gap-2">
                                                            <div className="font-semibold text-sm text-foreground group-hover:text-primary transition-colors">
                                                                {tool.name}
                                                            </div>
                                                            <ArrowRight className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 group-hover:text-primary transition-all" />
                                                        </div>
                                                        <div className="text-sm text-muted-foreground mt-2 line-clamp-2">
                                                            {tool.description}
                                                        </div>
                                                    </button>
                                                ))}
                                            </div>
                                        </section>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </div>

                {/* Footer */}
                <div className="px-6 py-3 border-t bg-muted/20 flex items-center justify-between">
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <div className="flex items-center gap-2">
                            <kbd className="px-2 py-1 bg-background border border-border rounded text-xs font-mono">Esc</kbd>
                            <span>Close</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <kbd className="px-2 py-1 bg-background border border-border rounded text-xs font-mono">Ctrl+K</kbd>
                            <span>Quick Search</span>
                        </div>
                    </div>
                    <div className="text-sm text-muted-foreground">
                        Click any tool to open it
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}

// Export the trigger button component
export function AllToolsButton({ onClick }: { onClick: () => void }) {
    const totalTools = useMemo(() => {
        return allCategories.reduce((sum, cat) => sum + cat.tools.length, 0);
    }, []);

    return (
        <button
            onClick={onClick}
            className="group flex items-center gap-3 px-6 py-4 bg-card hover:bg-accent border-2 border-border hover:border-primary rounded-2xl font-semibold transition-all shadow-sm hover:shadow-lg hover:-translate-y-0.5"
        >
            <div className="w-10 h-10 rounded-xl bg-primary/10 group-hover:bg-primary/20 flex items-center justify-center transition-colors">
                <Layers className="w-5 h-5 text-primary" />
            </div>
            <div className="text-left">
                <div className="text-base font-bold text-foreground group-hover:text-primary transition-colors">
                    Browse All Tools
                </div>
                <div className="text-sm text-muted-foreground">
                    {totalTools} tools available
                </div>
            </div>
        </button>
    );
}
