"use client";

import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import dynamic from 'next/dynamic';
import {
  Play,
  Save,
  Download,
  Trash2,
  Settings,
  Eye,
  EyeOff,
  RotateCcw,
  Copy,
  ChevronUp,
  ChevronDown,
  AlertCircle,
  CheckCircle,
  Loader,
  GripVertical,
  Home as HomeIcon,
  Share2,
  Search,
  Star,
  Clock,
  Hash,
  Moon,
  Sun,
  X,
  Wand2,
  Plus,
  Minus
} from 'lucide-react';
import { useTheme } from '@/components/theme-provider';



import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription, DialogClose
} from '@/components/ui/dialog';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { AutoRunSwitch } from '@/components/ui/auto-run-switch';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select } from '@/components/ui/select';
import { Tool } from '@/types';
import { Recipe, RecipeOperation, RecipeEngine, RecipeExecution, getRecipeCompatibleCategories, isToolRecipeCompatible } from '@/core/recipe';
import { allTools, categories as allCategories } from '@/core/registry';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { categoryIcons } from '@/lib/category-ui';
import { useDebouncedAsync } from '@/hooks/use-debounced-async';
import { runMagicChain, detectEncoding, MagicResult, getToolById } from '@/lib/magic-detection';
import { useFavorites } from '@/hooks/use-favorites';
import { useKeyboardShortcuts } from '@/hooks/use-keyboard-shortcuts';
import Link from 'next/link';

// Lazy-load CommandPalette since it's only shown on Ctrl+K
const CommandPalette = dynamic(() => import('@/components/command-palette').then(m => ({ default: m.CommandPalette<Tool> })));


interface RecipeBuilderProps {
  initialRecipe?: Recipe;
  initialInput?: string;
  onSave?: (recipe: Recipe) => void;
  onExport?: (recipe: Recipe) => void;
  onBack?: () => void;
  className?: string;
}

export function RecipeBuilder({
  initialRecipe,
  initialInput,
  onSave,
  onExport,
  onBack,
  className
}: RecipeBuilderProps) {
  const [recipe, setRecipe] = useState<Recipe>(() =>
    initialRecipe || RecipeEngine.getInstance().createEmptyRecipe()
  );
  const [input, setInput] = useState<string>(initialInput || '');
  const [output, setOutput] = useState<string>('');
  const manualRun = useRef<AbortController | null>(null);
  useEffect(() => () => manualRun.current?.abort(), []);
  const [isExecuting, setIsExecuting] = useState(false);
  const [currentExecution, setCurrentExecution] = useState<RecipeExecution | null>(null);
  const [autoBake, setAutoBake] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [mounted, setMounted] = useState(false);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const exportMenuRef = useRef<HTMLDivElement>(null);

  // Sidebar category accordion state
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());

  // Recent tools (last 5 added to recipes)
  const [recentToolIds, setRecentToolIds] = useState<string[]>([]);

  // Magic detection state
  const [magicResult, setMagicResult] = useState<MagicResult | null>(null);
  const [showMagicSuggestion, setShowMagicSuggestion] = useState(false);
  const [inputHasMagic, setInputHasMagic] = useState(false);
  const [outputHasMagic, setOutputHasMagic] = useState(false);
  // Track tool IDs that were already applied via magic — suppress re-detection
  const appliedMagicToolIds = useRef<Set<string>>(new Set());

  // Resizable Input/Output panels state (Vertical split inside Right workspace)
  const [splitRatio, setSplitRatio] = useState(0.5); // 0.0 to 1.0, represents Input panel's share
  const [isDraggingSplit, setIsDraggingSplit] = useState(false);
  const splitContainerRef = useRef<HTMLDivElement>(null);

  // 3-Panel Resizable Layout State (Horizontal split on Desktop)
  const [leftWidthPct, setLeftWidthPct] = useState(22); // Tools Palette: default 22%
  const [centerWidthPct, setCenterWidthPct] = useState(34); // Recipe Pipeline: default 34%
  const [isDraggingLeftSplit, setIsDraggingLeftSplit] = useState(false);
  const [isDraggingRightSplit, setIsDraggingRightSplit] = useState(false);
  const mainLayoutRef = useRef<HTMLDivElement>(null);
  const [isDesktop, setIsDesktop] = useState(false);

  useEffect(() => {
    const updateIsDesktop = () => {
      setIsDesktop(window.innerWidth >= 1024);
    };
    updateIsDesktop();
    window.addEventListener('resize', updateIsDesktop);
    return () => window.removeEventListener('resize', updateIsDesktop);
  }, []);


  // Command Palette state
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);

  // Save Dialog state
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [newRecipeName, setNewRecipeName] = useState('');

  const { toast } = useToast();

  const { theme, setTheme, mounted: themeMounted } = useTheme();
  const { getFavoriteTools } = useFavorites();
  const recipeEngine = RecipeEngine.getInstance();

  // Get recent tools mapped to actual tool objects


  // Get recipe-safe categories via centralized compatibility system
  const recipeSafeCategories = useMemo(() => {
    return getRecipeCompatibleCategories(allCategories);
  }, []);

  const visibleTools = useMemo(() => recipeSafeCategories.flatMap((c) => c.tools), [recipeSafeCategories]);
  const favoriteTools = getFavoriteTools(visibleTools);

  // ─── Memoized search: compute filtered tools ONCE per query change ───
  const filteredRecipeTools = useMemo(() => {
    if (!searchQuery) return { allFiltered: [] as (Tool & { categoryName: string })[], perCategory: new Map<string, Tool[]>() };
    const q = searchQuery.toLowerCase();
    const matchesTool = (tool: Tool) =>
      tool.name.toLowerCase().includes(q) ||
      tool.description.toLowerCase().includes(q) ||
      tool.keywords.some(k => k.toLowerCase().includes(q));

    const perCategory = new Map<string, Tool[]>();
    const allFiltered: (Tool & { categoryName: string })[] = [];

    for (const cat of recipeSafeCategories) {
      const filtered = cat.tools.filter(matchesTool);
      perCategory.set(cat.id, filtered);
      for (const tool of filtered) {
        allFiltered.push({ ...tool, categoryName: cat.name });
      }
    }
    return { allFiltered, perCategory };
  }, [searchQuery, recipeSafeCategories]);

  // Get recent tools (filtered through centralized recipe compatibility)
  const recentTools = useMemo(() => {
    return recentToolIds
      .map(id => allTools.find(t => t.id === id))
      .filter((t): t is Tool => t !== undefined && isToolRecipeCompatible(t))
      .slice(0, 5);
  }, [recentToolIds]);

  const setAutoBakeMode = (next: boolean) => {
    setAutoBake(next);
    try { localStorage.setItem('keysec:autoBake', String(next)); } catch { }
    if (next) {
      if (input.trim() && recipe.operations.length > 0) {
        debouncedExec.run().catch(() => { });
      }
    } else {
      debouncedExec.cancel();
    }
  };

  useEffect(() => {
    setMounted(true);
    try {
      const saved = localStorage.getItem('keysec:autoBake');
      if (saved !== null) {
        setAutoBake(saved === 'true');
      }
      const savedRecent = localStorage.getItem('keysec:recentRecipeTools');
      if (savedRecent) {
        setRecentToolIds(JSON.parse(savedRecent));
      }
    } catch { }
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey && (e.key === 'r' || e.key === 'R')) {
        e.preventDefault();
        window.location.href = '/recipes';
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (!exportMenuOpen) return;
    const onDown = (e: MouseEvent) => {
      const el = exportMenuRef.current;
      if (el && !el.contains(e.target as Node)) {
        setExportMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExportMenuOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [exportMenuOpen]);

  // Handle split divider drag
  useEffect(() => {
    if (!isDraggingSplit) return;

    const handleMouseMove = (e: MouseEvent) => {
      if (!splitContainerRef.current) return;
      const rect = splitContainerRef.current.getBoundingClientRect();
      const y = e.clientY - rect.top;
      const containerHeight = rect.height;
      // Calculate ratio with min/max constraints (20% - 80%)
      const newRatio = Math.max(0.2, Math.min(0.8, y / containerHeight));
      setSplitRatio(newRatio);
    };

    const handleMouseUp = () => {
      setIsDraggingSplit(false);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
    document.body.style.cursor = 'row-resize';
    document.body.style.userSelect = 'none';

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };
  }, [isDraggingSplit]);

  // Handle 3-panel horizontal splitters drag (between Palette, Recipe, and I/O)
  useEffect(() => {
    if (!isDraggingLeftSplit && !isDraggingRightSplit) return;

    const handleMouseMove = (e: MouseEvent) => {
      if (!mainLayoutRef.current) return;
      const rect = mainLayoutRef.current.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const totalWidth = rect.width;
      if (totalWidth <= 0) return;

      if (isDraggingLeftSplit) {
        // Dragging divider between Left (Palette) and Center (Recipe)
        const pct = (x / totalWidth) * 100;
        const clampedLeft = Math.max(15, Math.min(35, Math.min(100 - centerWidthPct - 22, pct)));
        setLeftWidthPct(clampedLeft);
      } else if (isDraggingRightSplit) {
        // Dragging divider between Center (Recipe) and Right (I/O)
        const boundaryPct = (x / totalWidth) * 100;
        const targetCenter = boundaryPct - leftWidthPct;
        const maxCenter = 100 - leftWidthPct - 22;
        const clampedCenter = Math.max(20, Math.min(50, Math.min(maxCenter, targetCenter)));
        setCenterWidthPct(clampedCenter);
      }
    };

    const handleMouseUp = () => {
      setIsDraggingLeftSplit(false);
      setIsDraggingRightSplit(false);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };
  }, [isDraggingLeftSplit, isDraggingRightSplit, leftWidthPct, centerWidthPct]);

  // Keyboard shortcuts for Command Palette
  useKeyboardShortcuts([
    {
      key: 'k',
      ctrlKey: true,
      description: 'Open command palette',
      action: () => setCommandPaletteOpen(true),
      scope: 'global'
    }
  ]);

  // Check for magic detection availability when input/output changes
  useEffect(() => {
    // Clear applied magic history when user changes the input
    appliedMagicToolIds.current.clear();
    const inputDetection = input.trim() ? detectEncoding(input) : null;
    // Skip if this tool was already applied via magic
    if (inputDetection && appliedMagicToolIds.current.has(inputDetection.toolId)) {
      setInputHasMagic(false);
    } else {
      setInputHasMagic(!!inputDetection);
    }
  }, [input]);

  useEffect(() => {
    if (!output.trim()) {
      setOutputHasMagic(false);
      return;
    }

    const outputDetection = detectEncoding(output);
    if (outputDetection) {
      // Prevent recursion loops: Don't suggest the same tool that just produced this output
      // This is common with "viewers" like Base64 Image Viewer that return their input as output
      const lastOp = recipe.operations[recipe.operations.length - 1];
      if (lastOp && lastOp.toolId === outputDetection.toolId) {
        setOutputHasMagic(false);
        return;
      }
      // Skip if this tool was already applied via magic
      if (appliedMagicToolIds.current.has(outputDetection.toolId)) {
        setOutputHasMagic(false);
        return;
      }
      setOutputHasMagic(true);
    } else {
      setOutputHasMagic(false);
    }
  }, [output, recipe.operations]);

  const debouncedExec = useDebouncedAsync(async (signal: AbortSignal) => {
    const execution = await recipeEngine.executeRecipe(recipe, input, autoBake, signal);
    if (signal.aborted) return execution;
    setCurrentExecution(execution);
    if (execution.success) {
      setOutput(execution.output || '');
    } else {
      setOutput('');
    }
    return execution;
  }, { delay: 100 });

  const updateInput = (value: string) => {
    debouncedExec.cancel();
    manualRun.current?.abort();
    setOutput('');
    setCurrentExecution(null);
    setInput(value);
  };

  useEffect(() => {
    manualRun.current?.abort();
    if (autoBake && input.trim() && recipe.operations.length > 0) {
      debouncedExec.run().catch(() => { });
    } else {
      debouncedExec.cancel();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [input, recipe, autoBake]);

  const validateOperation = (operation: RecipeOperation): boolean => {
    const requiredInputs = operation.tool.inputs.filter(input => input.required && input.name !== operation.tool.primaryInput);
    return requiredInputs.every(input =>
      operation.inputs[input.name] !== undefined &&
      operation.inputs[input.name] !== ''
    );
  };

  const executeRecipe = async () => {
    if (!input.trim()) {
      toast({ variant: "warning", title: "No input provided", description: "Please provide some input to process" });
      return;
    }
    if (recipe.operations.length === 0) {
      toast({ variant: "warning", title: "No operations", description: "Please add some operations to your recipe" });
      return;
    }
    const validation = recipeEngine.validateRecipe(recipe);
    if (!validation.valid) {
      toast({ variant: "destructive", title: "Recipe validation failed", description: validation.errors[0] });
      return;
    }

    debouncedExec.cancel();
    manualRun.current?.abort();
    const controller = new AbortController();
    manualRun.current = controller;
    setOutput('');
    setCurrentExecution(null);
    setIsExecuting(true);
    try {
      const execution = await recipeEngine.executeRecipe(recipe, input, autoBake, controller.signal);
      if (controller.signal.aborted) return;
      setCurrentExecution(execution);
      if (execution.success) {
        setOutput(execution.output || '');
        toast({ variant: "success", title: "Recipe executed successfully", description: `Completed in ${execution.executionTime.toFixed(0)}ms` });
      } else {
        setOutput('');
        toast({ variant: "destructive", title: "Recipe execution failed", description: execution.error });
      }
    } catch (error) {
      toast({ variant: "destructive", title: "Execution error", description: error instanceof Error ? error.message : String(error) });
    } finally {
      if (manualRun.current === controller) {
        manualRun.current = null;
        setIsExecuting(false);
      }
    }
  };


  // Native drag state for pipeline reordering
  const [draggedOpId, setDraggedOpId] = useState<string | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  // Native drag state for sidebar tool → pipeline
  const [draggedToolId, setDraggedToolId] = useState<string | null>(null);
  const [isPipelineDropTarget, setIsPipelineDropTarget] = useState(false);

  // Handle reordering within recipe pipeline (native HTML5 drag)
  const reorderOperations = (fromIndex: number, toIndex: number) => {
    if (fromIndex === toIndex) return;

    const newOperations = Array.from(recipe.operations);
    const [removed] = newOperations.splice(fromIndex, 1);
    newOperations.splice(toIndex, 0, removed);
    newOperations.forEach((op, index) => { op.position = index; });

    setRecipe({
      ...recipe,
      operations: newOperations,
      metadata: { ...recipe.metadata, modified: new Date().toISOString() }
    });
  };

  const addOperation = (tool: Tool, position?: number) => {
    recipeEngine.addOperationToRecipe(recipe, tool, position);
    setRecipe({ ...recipe });

    setRecentToolIds(prev => {
      const updated = [tool.id, ...prev.filter(id => id !== tool.id)].slice(0, 10);
      try { localStorage.setItem('keysec:recentRecipeTools', JSON.stringify(updated)); } catch { }
      return updated;
    });

    toast({ variant: "success", title: "Operation added", description: `${tool.name} added to recipe` });
  };

  // Magic detection handler
  const runMagic = (source: 'input' | 'output') => {
    const textToAnalyze = source === 'input' ? input : output;
    if (!textToAnalyze.trim()) {
      toast({ variant: "warning", title: "No data", description: `${source === 'input' ? 'Input' : 'Output'} is empty` });
      return;
    }

    const result = runMagicChain(textToAnalyze);
    if (!result.success || result.chain.length === 0) {
      toast({ variant: "warning", title: "No detection", description: "Could not detect any known encoding patterns" });
      return;
    }

    setMagicResult(result);

    setShowMagicSuggestion(true);
  };

  const applyMagicSuggestion = () => {
    if (!magicResult) return;

    // Add each tool in the chain to the recipe, preserving detected inputs (e.g., delimiter)
    for (const detection of magicResult.chain) {
      const tool = getToolById(detection.toolId);
      if (tool) {
        recipeEngine.addOperationToRecipe(recipe, tool, undefined, detection.detectedInputs);
      }
      // Track this tool ID so detection won't re-suggest it
      appliedMagicToolIds.current.add(detection.toolId);
    }
    setRecipe({ ...recipe });
    setShowMagicSuggestion(false);
    setMagicResult(null);
    // Immediately hide wand icons so they don't flash back
    setInputHasMagic(false);
    setOutputHasMagic(false);

    toast({
      variant: "success",
      title: "Pipeline applied",
      description: `Added ${magicResult.chain.length} operation(s) to recipe`
    });
  };

  const dismissMagicSuggestion = () => {
    setShowMagicSuggestion(false);
    setMagicResult(null);
  };

  const removeOperation = (operationId: string) => {
    recipeEngine.removeOperationFromRecipe(recipe, operationId);
    setRecipe({ ...recipe });
    toast({ variant: "success", title: "Operation removed", description: "Operation removed from recipe" });
  };

  const updateOperationInput = (operationId: string, inputName: string, value: unknown) => {
    const operation = recipe.operations.find(op => op.id === operationId);
    if (operation) {
      const safeValue = (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean')
        ? value : String(value as unknown);
      operation.inputs[inputName] = safeValue;
      setRecipe({ ...recipe, metadata: { ...recipe.metadata, modified: new Date().toISOString() } });
    }
  };

  const toggleOperationEnabled = (operationId: string) => {
    const operation = recipe.operations.find(op => op.id === operationId);
    if (operation) {
      operation.enabled = !operation.enabled;
      setRecipe({ ...recipe });
    }
  };

  const moveOperationUp = (operationId: string) => {
    const index = recipe.operations.findIndex(op => op.id === operationId);
    if (index > 0) {
      recipeEngine.moveOperation(recipe, operationId, index - 1);
      setRecipe({ ...recipe });
    }
  };

  const moveOperationDown = (operationId: string) => {
    const index = recipe.operations.findIndex(op => op.id === operationId);
    if (index !== -1 && index < recipe.operations.length - 1) {
      recipeEngine.moveOperation(recipe, operationId, index + 1);
      setRecipe({ ...recipe });
    }
  };

  const saveRecipe = () => {
    setNewRecipeName(recipe.name || 'Untitled Recipe');
    setSaveDialogOpen(true);
  };

  const handleSaveConfirm = () => {
    if (!newRecipeName.trim()) {
      toast({ variant: "destructive", title: "Name required", description: "Please enter a name for your recipe" });
      return;
    }

    // Update recipe name and save
    const updatedRecipe = { ...recipe, name: newRecipeName.trim() };
    setRecipe(updatedRecipe);
    onSave?.(updatedRecipe);
    setSaveDialogOpen(false);
    toast({ variant: "success", title: "Recipe saved", description: `Saved as "${updatedRecipe.name}"` });
  };

  const exportRecipe = () => {
    try {
      const json = recipeEngine.exportRecipe(recipe);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${recipe.name.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.json`;
      a.click();
      URL.revokeObjectURL(url);
      onExport?.(recipe);
      toast({ variant: "success", title: "Recipe exported", description: "Recipe downloaded as JSON file" });
    } catch (error) {
      toast({ variant: "destructive", title: "Export failed", description: error instanceof Error ? error.message : String(error) });
    }
  };

  const clearRecipe = () => {
    setRecipe(recipeEngine.createEmptyRecipe());
    setInput('');
    setOutput('');
    setCurrentExecution(null);
    setMagicResult(null);
    setShowMagicSuggestion(false);
    setInputHasMagic(false);
    setOutputHasMagic(false);
    toast({ variant: "success", title: "Reset complete", description: "All fields and operations cleared" });
  };

  const clearOperations = () => {
    setRecipe(recipeEngine.createEmptyRecipe());
    setCurrentExecution(null);
    toast({ variant: "success", title: "Operations cleared", description: "Recipe pipeline cleared" });
  };

  const clearInput = () => {
    setInput('');
  };

  const clearOutput = () => {
    setOutput('');
    setCurrentExecution(null);
  };

  const filterTools = useCallback((tools: Tool[]) => {
    if (!searchQuery) return tools;
    const q = searchQuery.toLowerCase();
    return tools.filter(tool =>
      tool.name.toLowerCase().includes(q) ||
      tool.description.toLowerCase().includes(q) ||
      tool.keywords.some(k => k.toLowerCase().includes(q))
    );
  }, [searchQuery]);

  const toggleCategory = (categoryId: string) => {
    setExpandedCategories(prev => {
      const next = new Set(prev);
      if (next.has(categoryId)) {
        next.delete(categoryId);
      } else {
        // Accordion: only one category open at a time
        next.clear();
        next.add(categoryId);
      }
      return next;
    });
  };

  const panelStyles = "border border-border/60 shadow-sm bg-card dark:shadow-[0_2px_10px_rgba(0,0,0,0.25)]";

  return (
    <>
      <div className={cn("flex flex-col h-full lg:overflow-hidden", className)}>
        {/* Header */}
        <Card className="mb-2 flex-shrink-0 border border-border/60 shadow-sm">
          <CardHeader className="py-2 px-4">
            <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex-1 min-w-0">
                <h2 className="text-lg font-semibold truncate">{recipe.name || 'Untitled Recipe'}</h2>
              </div>
              <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                <Button variant="outline" size="sm" asChild title="Home" className="border-border/60 flex-shrink-0">
                  <Link href="/"><HomeIcon className="h-4 w-4" /></Link>
                </Button>
                {onBack && (
                  <Button variant="outline" size="sm" onClick={onBack} title="Back to Recipes" className="gap-1 border-border/60 flex-shrink-0">
                    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 17l-5-5m0 0l5-5m-5 5h12" />
                    </svg>
                    <span className="hidden sm:inline">Recipes</span>
                  </Button>
                )}
                <AutoRunSwitch checked={autoBake} onChange={setAutoBakeMode} label="Automatically run recipe" />
                <Button variant="outline" size="sm" onClick={saveRecipe} title="Save" className="border-border/60 flex-shrink-0"><Save className="h-4 w-4" /></Button>
                <Button variant="outline" size="sm" onClick={exportRecipe} title="Export recipe" aria-label="Export recipe" className="border-border/60 flex-shrink-0"><Download className="h-4 w-4" /></Button>
                <Button variant="outline" size="sm" onClick={async () => {
                  try {
                    const shareUrl = recipeEngine.generateShareUrl(recipe, input);
                    await navigator.clipboard.writeText(shareUrl);
                    toast({ variant: "success", title: "Link copied!", description: "Share this link with anyone" });
                  } catch (err) { toast({ variant: "destructive", title: "Failed to copy", description: String(err) }); }
                }} title="Share" className="border-border/60 flex-shrink-0"><Share2 className="h-4 w-4" /></Button>
                <Button variant="outline" size="sm" onClick={clearRecipe} title="Reset" className="border-border/60 flex-shrink-0"><RotateCcw className="h-4 w-4" /></Button>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                  className="border-border/60 flex-shrink-0"
                  title={themeMounted ? `Switch to ${theme === 'light' ? 'dark' : 'light'} theme` : 'Toggle theme'}
                >
                  {themeMounted ? (theme === 'dark' ? (
                    <Sun className="h-4 w-4" />
                  ) : (
                    <Moon className="h-4 w-4" />
                  )) : (
                    <Sun className="h-4 w-4" />
                  )}
                  <span className="sr-only">Toggle theme</span>
                </Button>
              </div>
            </div>
          </CardHeader>
        </Card>

        {/* Main layout - Mobile: stacked (Input/Output first), Desktop: 3-panel resizable flex */}
        <div
          ref={mainLayoutRef}
          className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-auto lg:overflow-hidden gap-2 lg:gap-0"
        >

          {/* MOBILE: Input/Output first for better UX */}
          <div className="lg:hidden flex flex-col gap-2 mb-2">
            {/* Mobile Input */}
            <Card className={cn("flex flex-col min-h-[200px] max-h-[300px] overflow-hidden", panelStyles)}>
              <CardHeader className="py-2 px-3 flex-shrink-0 border-b border-border/40">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-medium">Input</CardTitle>
                  <div className="flex items-center gap-1">
                    {inputHasMagic && (
                      <Button variant="ghost" size="sm" onClick={() => runMagic('input')} className="h-7 w-7 p-0 animate-pulse" title="Magic">
                        <Wand2 className="h-4 w-4 text-primary" />
                      </Button>
                    )}
                    {input && (
                      <>
                        <Button variant="ghost" size="sm" onClick={async () => {
                          try { await navigator.clipboard.writeText(input); toast({ variant: "success", title: "Copied" }); }
                          catch (err) { toast({ variant: "destructive", title: "Failed", description: String(err) }); }
                        }} className="h-7 w-7 p-0" title="Copy"><Copy className="h-4 w-4" /></Button>
                        <Button variant="ghost" size="sm" onClick={clearInput} className="h-7 w-7 p-0" title="Clear"><X className="h-4 w-4" /></Button>
                      </>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="flex-1 p-0 overflow-hidden">
                <Textarea value={input} onChange={(e) => updateInput(e.target.value)} placeholder="Enter your input..." className="h-full w-full resize-none border-0 rounded-none text-sm font-mono p-3 focus-visible:ring-0" />
              </CardContent>
            </Card>

            {/* Mobile Output */}
            <Card className={cn("flex flex-col min-h-[200px] max-h-[300px] overflow-hidden", panelStyles)}>
              <CardHeader className="py-2 px-3 flex-shrink-0 border-b border-border/40">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-medium">Output</CardTitle>
                  <div className="flex items-center gap-1">
                    {outputHasMagic && (
                      <Button variant="ghost" size="sm" onClick={() => runMagic('output')} className="h-7 w-7 p-0 animate-pulse" title="Magic">
                        <Wand2 className="h-4 w-4 text-primary" />
                      </Button>
                    )}
                    {output && (
                      <>
                        <Button variant="ghost" size="sm" onClick={async () => {
                          try { await navigator.clipboard.writeText(output); toast({ variant: "success", title: "Copied" }); }
                          catch (err) { toast({ variant: "destructive", title: "Failed", description: String(err) }); }
                        }} className="h-7 w-7 p-0" title="Copy"><Copy className="h-4 w-4" /></Button>
                        <Button variant="ghost" size="sm" onClick={clearOutput} className="h-7 w-7 p-0" title="Clear"><X className="h-4 w-4" /></Button>
                      </>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="flex-1 p-0 overflow-hidden">
                {currentExecution?.error && <p role="alert" className="px-3 py-2 text-sm text-destructive">{currentExecution.error}</p>}
                {output.trim().startsWith('data:image/') ? (
                  <div className="flex-1 overflow-auto p-3 flex items-center justify-center bg-muted/20">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={output} alt="Output" className="max-w-full max-h-full object-contain rounded-lg" />
                  </div>
                ) : (
                  <Textarea value={output} readOnly placeholder="Output..." className="h-full resize-none border-0 rounded-none font-mono text-sm p-3 focus-visible:ring-0" />
                )}
              </CardContent>
            </Card>
          </div>

          {/* LEFT: Operations Sidebar - hidden on mobile initially, shown after I/O */}
          <div
            className={cn("w-full flex flex-col min-h-[300px] lg:h-full overflow-hidden rounded-lg order-3 lg:order-1 flex-shrink-0", panelStyles)}
            style={isDesktop ? { width: `${leftWidthPct}%` } : undefined}
          >
            {/* Search Header */}
            <div className="p-3 border-b border-border/50 flex-shrink-0">
              <div className="relative group">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground transition-colors group-focus-within:text-primary" />
                <Input
                  placeholder="Search tools..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 transition-all duration-200 focus:ring-2 focus:ring-primary/20"
                />
                {searchQuery && (
                  <Button variant="ghost" size="icon" onClick={() => setSearchQuery('')} className="absolute right-1 top-1 h-6 w-6 hover:bg-muted">
                    <svg className="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </Button>
                )}
              </div>
            </div>

            {/* Categories - Scrollable matching main sidebar */}
            <div className="flex-1 overflow-y-auto scrollbar-thin p-3">
              <div className="space-y-2">
                {/* Direct Search Results - Show tools directly when searching */}
                {searchQuery && (() => {
                  if (filteredRecipeTools.allFiltered.length > 0) {
                    return (
                      <div className="mb-4">
                        <div className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-muted-foreground mb-2">
                          <Search className="h-4 w-4 text-primary" />
                          <span>Results ({filteredRecipeTools.allFiltered.length})</span>
                        </div>
                        <div className="flex flex-col rounded-lg border border-border/40 bg-card overflow-hidden">
                          {filteredRecipeTools.allFiltered.map((tool) => (
                            <div
                              key={`search-${tool.id}`}
                              draggable
                              onDragStart={() => setDraggedToolId(tool.id)}
                              onDragEnd={() => setDraggedToolId(null)}
                              onClick={() => addOperation(tool)}
                              className={cn(
                                "w-full text-left px-3 py-2.5 text-sm transition-all cursor-grab active:cursor-grabbing",
                                "hover:bg-primary/10 hover:text-foreground",
                                "border-b border-border/40 last:border-0",
                                "active:scale-[0.98]",
                                draggedToolId === tool.id && "opacity-50"
                              )}
                            >
                              <div className="flex items-center gap-2">
                                <GripVertical className="h-3 w-3 text-muted-foreground flex-shrink-0" />
                                <div className="min-w-0 flex-1">
                                  <div className="font-medium truncate">{tool.name}</div>
                                  <div className="text-xs opacity-75 truncate mt-0.5 flex items-center gap-2">
                                    <span>{tool.description}</span>
                                    <span className="text-muted-foreground/60">•</span>
                                    <span className="text-muted-foreground/80">{tool.categoryName}</span>
                                  </div>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  }
                  return (
                    <div className="text-center text-muted-foreground py-8">
                      <Search className="h-8 w-8 mb-2 opacity-30 mx-auto" />
                      <p className="text-sm">No tools found for &quot;{searchQuery}&quot;</p>
                    </div>
                  );
                })()}

                {/* Favorites Section - hide when searching */}
                {!searchQuery && (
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
                        <div className={cn("p-1.5 rounded-lg transition-all duration-200", expandedCategories.has('favorites') ? "bg-warning text-warning-foreground" : "bg-muted")}>
                          <Star className={cn("h-3.5 w-3.5", expandedCategories.has('favorites') ? "fill-current" : "text-warning")} />
                        </div>
                        <span>Favorites</span>
                        <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-full">{favoriteTools.length}</span>
                      </div>
                      <svg className={cn("h-3 w-3 transition-transform duration-200", expandedCategories.has('favorites') && "rotate-90")} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </button>
                    {expandedCategories.has('favorites') && (
                      <div className="ml-6 mt-2 space-y-1">
                        {favoriteTools.length > 0 ? (
                          favoriteTools.map((tool) => (
                            <div
                              key={`fav-${tool.id}`}
                              draggable
                              onDragStart={() => setDraggedToolId(tool.id)}
                              onDragEnd={() => setDraggedToolId(null)}
                              onClick={() => addOperation(tool)}
                              className={cn(
                                "w-full text-left px-3 py-2 text-sm rounded-lg transition-all cursor-grab active:cursor-grabbing",
                                "hover:bg-primary/10 hover:text-foreground border border-transparent hover:border-primary/30",
                                "active:scale-[0.98]",
                                draggedToolId === tool.id && "opacity-50"
                              )}
                            >
                              <div className="flex items-center gap-2">
                                <GripVertical className="h-3 w-3 text-muted-foreground flex-shrink-0" />
                                <Star className="h-3 w-3 text-warning fill-current flex-shrink-0" />
                                <div className="min-w-0 flex-1">
                                  <div className="font-medium truncate">{tool.name}</div>
                                  <div className="text-xs opacity-75 truncate">{tool.description}</div>
                                </div>
                              </div>
                            </div>
                          ))
                        ) : (
                          <div className="px-3 py-2 text-sm text-muted-foreground">
                            No favorites yet.
                          </div>
                        )}
                      </div>
                    )}
                    <div className="h-px bg-border/50 my-2 mx-3" />
                  </div>
                )}

                {/* Recent Tools Section - hide when searching */}
                {!searchQuery && recentTools.length > 0 && (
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
                        <div className={cn("p-1.5 rounded-lg transition-all duration-200", expandedCategories.has('recent') ? "bg-primary text-primary-foreground" : "bg-muted")}>
                          <Clock className="h-3.5 w-3.5" />
                        </div>
                        <span>Recent</span>
                        <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-full">{recentTools.length}</span>
                      </div>
                      <svg className={cn("h-3 w-3 transition-transform duration-200", expandedCategories.has('recent') && "rotate-90")} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </button>
                    {expandedCategories.has('recent') && (
                      <div className="ml-6 mt-2 space-y-1">
                        {recentTools.map((tool) => (
                          <div
                            key={`recent-${tool.id}`}
                            draggable
                            onDragStart={() => setDraggedToolId(tool.id)}
                            onDragEnd={() => setDraggedToolId(null)}
                            onClick={() => addOperation(tool)}
                            className={cn(
                              "w-full text-left px-3 py-2 text-sm rounded-lg transition-all cursor-grab active:cursor-grabbing",
                              "hover:bg-primary/10 hover:text-foreground border border-transparent hover:border-primary/30",
                              "active:scale-[0.98]",
                              draggedToolId === tool.id && "opacity-50"
                            )}
                          >
                            <div className="flex items-center gap-2">
                              <GripVertical className="h-3 w-3 text-muted-foreground flex-shrink-0" />
                              <Clock className="h-3 w-3 text-muted-foreground flex-shrink-0" />
                              <div className="min-w-0 flex-1">
                                <div className="font-medium truncate">{tool.name}</div>
                                <div className="text-xs opacity-75 truncate">{tool.description}</div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                    <div className="h-px bg-border/50 my-2 mx-3" />
                  </div>
                )}

                {/* Tool Categories - hide when searching */}
                {!searchQuery && recipeSafeCategories.map((category, categoryIndex) => {
                  const IconComponent = categoryIcons[category.id] || Hash;
                  const filteredTools = filterTools(category.tools);
                  const isExpanded = expandedCategories.has(category.id);

                  if (searchQuery && filteredTools.length === 0) return null;

                  return (
                    <div key={category.id} className="animate-fade-in" style={{ animationDelay: `${categoryIndex * 0.05}s` }}>
                      <button
                        onClick={() => toggleCategory(category.id)}
                        className={cn(
                          "w-full flex items-center justify-between px-3 py-2.5 text-left text-sm font-medium rounded-xl transition-all duration-200 border border-border bg-card",
                          "hover:bg-accent/80 hover:text-accent-foreground hover:border-primary/50",
                          isExpanded && "bg-accent/50 text-accent-foreground shadow-sm border-primary/50"
                        )}
                      >
                        <div className="flex items-center gap-3">
                          <div className={cn("p-1.5 rounded-lg transition-all duration-200", isExpanded ? "bg-primary text-primary-foreground" : "bg-muted")}>
                            <IconComponent className="h-3.5 w-3.5" />
                          </div>
                          <span>{category.name}</span>
                          <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-full">{filteredTools.length}</span>
                        </div>
                        <svg className={cn("h-3 w-3 transition-transform duration-200", isExpanded && "rotate-90")} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                        </svg>
                      </button>
                      {isExpanded && (
                        <div className="ml-6 mt-2">
                          <div className="flex flex-col rounded-lg border border-border/40 bg-card overflow-hidden">
                            {filteredTools.map((tool) => (
                              <div
                                key={`${category.id}-${tool.id}`}
                                draggable
                                onDragStart={() => setDraggedToolId(tool.id)}
                                onDragEnd={() => setDraggedToolId(null)}
                                onClick={() => addOperation(tool)}
                                className={cn(
                                  "w-full text-left px-3 py-3 text-sm transition-all cursor-grab active:cursor-grabbing",
                                  "hover:bg-primary/10 hover:text-foreground",
                                  "border-b border-border/40 last:border-0",
                                  "active:scale-[0.98]",
                                  draggedToolId === tool.id && "opacity-50"
                                )}
                              >
                                <div className="flex items-center gap-2">
                                  <GripVertical className="h-3 w-3 text-muted-foreground flex-shrink-0" />
                                  <div className="min-w-0 flex-1">
                                    <div className="font-medium">{tool.name}</div>
                                    <div className="text-xs opacity-75 truncate mt-0.5">{tool.description}</div>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Draggable Vertical Divider 1: Sidebar / Recipe Pipeline */}
          <div
            className={cn(
              "hidden lg:flex resizable-divider select-none lg:order-2 transition-colors",
              isDraggingLeftSplit ? "bg-primary/25 border-primary/60" : "hover:bg-primary/10"
            )}
            onMouseDown={(e) => {
              e.preventDefault();
              setIsDraggingLeftSplit(true);
            }}
            title="Drag to resize tools palette"
          >
            <div className={cn("resizable-divider-handle", isDraggingLeftSplit && "bg-primary")} />
          </div>

          {/* CENTER: Recipe Pipeline - order-2 on mobile, resizable on desktop */}
          <Card
            className={cn("w-full flex flex-col min-h-[250px] lg:h-full overflow-hidden order-2 lg:order-3 flex-shrink-0", panelStyles)}
            style={isDesktop ? { width: `${centerWidthPct}%` } : undefined}
          >
            <CardHeader className="py-2 px-3 flex-shrink-0 border-b border-border/40">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium">Recipe ({recipe.operations.length})</CardTitle>
                <div className="flex items-center gap-2">
                  {recipe.operations.length > 0 && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={clearOperations}
                      className="h-7 border-border/60 text-destructive hover:text-destructive hover:border-destructive/50 hover:bg-destructive/5 gap-1.5"
                      title="Clear recipe operations"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span className="text-xs">Clear All</span>
                    </Button>
                  )}
                  <Button variant={isExecuting ? "default" : "outline"} size="sm" onClick={isExecuting ? () => manualRun.current?.abort() : executeRecipe} disabled={recipe.operations.length === 0} className={cn("gap-1.5 h-7 text-xs", isExecuting && "animate-pulse")}>
                    {isExecuting ? (<><Loader className="h-3 w-3 animate-spin" />Cancel</>) : (<><Play className="h-3 w-3" />Run</>)}
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="flex-1 p-2 overflow-y-auto">
              <div
                onDragOver={(e) => {
                  if (draggedToolId) {
                    e.preventDefault();
                    setIsPipelineDropTarget(true);
                  }
                }}
                onDragEnter={(e) => {
                  if (draggedToolId) {
                    e.preventDefault();
                    setIsPipelineDropTarget(true);
                  }
                }}
                onDragLeave={(e) => {
                  // Only trigger if leaving the container, not children
                  if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                    setIsPipelineDropTarget(false);
                  }
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  if (draggedToolId) {
                    const tool = allTools.find(t => t.id === draggedToolId);
                    if (tool) {
                      addOperation(tool);
                    }
                    setDraggedToolId(null);
                    setIsPipelineDropTarget(false);
                  }
                }}
                className={cn(
                  "min-h-full space-y-2 rounded-lg transition-all duration-200",
                  recipe.operations.length === 0 && "flex flex-col items-center justify-center",
                  isPipelineDropTarget && "bg-primary/10 border-2 border-dashed border-primary ring-2 ring-primary/20"
                )}
              >
                {recipe.operations.length === 0 ? (
                  <div className="text-center text-muted-foreground py-12">
                    <Settings className="h-10 w-10 mb-2 opacity-30 mx-auto" />
                    <p className="text-sm">{isPipelineDropTarget ? "Drop to add tool" : "No operations yet"}</p>
                    <p className="text-xs mt-1">{isPipelineDropTarget ? "" : "Drag or click tools from the left"}</p>
                  </div>
                ) : (
                  recipe.operations.map((operation, index) => (
                    <div
                      key={operation.id}
                      draggable
                      onDragStart={() => setDraggedOpId(operation.id)}
                      onDragEnd={() => {
                        if (draggedOpId && dragOverIndex !== null) {
                          const fromIndex = recipe.operations.findIndex(op => op.id === draggedOpId);
                          if (fromIndex !== -1 && fromIndex !== dragOverIndex) {
                            reorderOperations(fromIndex, dragOverIndex);
                          }
                        }
                        setDraggedOpId(null);
                        setDragOverIndex(null);
                      }}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDragOverIndex(index);
                      }}
                      onDragLeave={() => setDragOverIndex(null)}
                      className={cn(
                        "border border-border/50 rounded-lg bg-card shadow-sm transition-all duration-200",
                        draggedOpId === operation.id && "opacity-50 scale-[0.98]",
                        dragOverIndex === index && draggedOpId !== operation.id && "ring-2 ring-primary border-primary",
                        !operation.enabled && "opacity-50"
                      )}
                    >
                      <div className="p-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2 flex-1 min-w-0 cursor-grab active:cursor-grabbing">
                            <GripVertical className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                            <span className="font-medium text-sm truncate">{operation.tool.name}</span>
                            {!validateOperation(operation) && <AlertCircle className="h-4 w-4 text-destructive flex-shrink-0" />}
                            {operation.result?.success && <CheckCircle className="h-4 w-4 text-success flex-shrink-0" />}
                          </div>
                          <div className="flex items-center gap-1 flex-shrink-0">
                            <Button variant="ghost" size="sm" onClick={() => moveOperationUp(operation.id)} className="h-7 w-7 p-0" title="Move up"><ChevronUp className="h-4 w-4" /></Button>
                            <Button variant="ghost" size="sm" onClick={() => moveOperationDown(operation.id)} className="h-7 w-7 p-0" title="Move down"><ChevronDown className="h-4 w-4" /></Button>
                            <Button variant="ghost" size="sm" onClick={() => toggleOperationEnabled(operation.id)} className="h-7 w-7 p-0" title={operation.enabled ? "Disable" : "Enable"}>{operation.enabled ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}</Button>
                            <Button variant="ghost" size="sm" onClick={() => removeOperation(operation.id)} className="h-7 w-7 p-0 text-destructive hover:text-destructive" title="Delete"><Trash2 className="h-4 w-4" /></Button>
                          </div>
                        </div>
                        {operation.tool.inputs.filter(inp => inp.name !== operation.tool.primaryInput).length > 0 && (
                          <div className="mt-2 space-y-1.5 border-t border-border/30 pt-2">
                            {operation.tool.inputs.filter(inp => inp.name !== operation.tool.primaryInput).map(inp => (
                              <div key={inp.name}>
                                <label className="text-xs font-medium text-muted-foreground">{inp.label}</label>
                                {inp.type === 'textarea' ? (
                                  <Textarea value={String(operation.inputs[inp.name] ?? '')} onChange={(e) => updateOperationInput(operation.id, inp.name, e.target.value)} placeholder={inp.placeholder} className="h-14 text-xs mt-0.5" />
                                ) : inp.type === 'select' ? (
                                  <Select
                                    value={String(operation.inputs[inp.name] ?? inp.defaultValue ?? '')}
                                    onChange={(value) => updateOperationInput(operation.id, inp.name, inp.options?.find(option => String(option.value) === value)?.value ?? value)}
                                    options={inp.options || []}
                                    className="text-xs"
                                  />
                                ) : inp.type === 'checkbox' ? (
                                  <div className="flex items-center gap-2 mt-0.5"><input type="checkbox" checked={Boolean(operation.inputs[inp.name])} onChange={(e) => updateOperationInput(operation.id, inp.name, e.target.checked)} className="rounded" /></div>
                                ) : inp.type === 'number' ? (
                                  <div className="flex items-center gap-1 mt-0.5">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const currentVal = Number(operation.inputs[inp.name] ?? inp.defaultValue ?? 0);
                                        const minVal = inp.min ?? -Infinity;
                                        const newVal = Math.max(minVal, currentVal - 1);
                                        updateOperationInput(operation.id, inp.name, newVal);
                                      }}
                                      className="flex items-center justify-center h-7 w-7 rounded-md border border-border/60 bg-muted/50 hover:bg-primary/10 hover:border-primary/50 hover:text-primary active:scale-95 transition-all duration-150 shadow-sm"
                                      title="Decrease"
                                    >
                                      <Minus className="h-3.5 w-3.5" />
                                    </button>
                                    <Input
                                      type="number"
                                      value={String(operation.inputs[inp.name] ?? inp.defaultValue ?? '')}
                                      onChange={(e) => {
                                        const val = e.target.value;
                                        updateOperationInput(operation.id, inp.name, val === '' ? '' : Number(val));
                                      }}
                                      placeholder={inp.placeholder}
                                      className="text-xs h-7 w-16 text-center [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                      min={inp.min}
                                      max={inp.max}
                                    />
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const currentVal = Number(operation.inputs[inp.name] ?? inp.defaultValue ?? 0);
                                        const maxVal = inp.max ?? Infinity;
                                        const newVal = Math.min(maxVal, currentVal + 1);
                                        updateOperationInput(operation.id, inp.name, newVal);
                                      }}
                                      className="flex items-center justify-center h-7 w-7 rounded-md border border-border/60 bg-muted/50 hover:bg-primary/10 hover:border-primary/50 hover:text-primary active:scale-95 transition-all duration-150 shadow-sm"
                                      title="Increase"
                                    >
                                      <Plus className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                ) : (
                                  <Input type={inp.type} value={String(operation.inputs[inp.name] ?? '')} onChange={(e) => updateOperationInput(operation.id, inp.name, e.target.value)} placeholder={inp.placeholder} className="text-xs h-7 mt-0.5" min={inp.min} max={inp.max} />
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>

          {/* Draggable Vertical Divider 2: Recipe Pipeline / Input-Output */}
          <div
            className={cn(
              "hidden lg:flex resizable-divider select-none lg:order-4 transition-colors",
              isDraggingRightSplit ? "bg-primary/25 border-primary/60" : "hover:bg-primary/10"
            )}
            onMouseDown={(e) => {
              e.preventDefault();
              setIsDraggingRightSplit(true);
            }}
            title="Drag to resize recipe pipeline"
          >
            <div className={cn("resizable-divider-handle", isDraggingRightSplit && "bg-primary")} />
          </div>

          {/* RIGHT: Stacked Input/Output with resizable divider - hidden on mobile (shown above), visible on desktop */}
          <div ref={splitContainerRef} className="hidden lg:flex flex-1 min-w-0 flex-col h-full overflow-hidden order-3 lg:order-5">
            {/* Input Panel */}
            <Card className={cn("flex flex-col overflow-hidden", panelStyles)} style={{ height: `calc(${splitRatio * 100}% - 4px)` }}>
              <CardHeader className="py-2.5 px-4 flex-shrink-0 border-b border-border/40 h-12">
                <div className="flex items-center justify-between h-full">
                  <CardTitle className="text-base font-medium">Input</CardTitle>
                  <div className="flex items-center gap-1.5 min-w-[80px] justify-end">
                    {inputHasMagic && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => runMagic('input')}
                        className="h-8 w-8 p-0 animate-pulse"
                        title="Magic - Encoding detected! Click to auto-decode"
                      >
                        <Wand2 className="h-5 w-5 text-primary" />
                      </Button>
                    )}
                    {input && (
                      <>
                        <Button variant="ghost" size="sm" onClick={async () => {
                          try { await navigator.clipboard.writeText(input); toast({ variant: "success", title: "Copied", description: "Input copied to clipboard" }); }
                          catch (err) { toast({ variant: "destructive", title: "Copy failed", description: String(err) }); }
                        }} className="h-7 w-7 p-0" title="Copy input"><Copy className="h-4 w-4" /></Button>
                        <Button variant="ghost" size="sm" onClick={clearInput} className="h-7 w-7 p-0" title="Clear input"><X className="h-4 w-4" /></Button>
                      </>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="flex-1 p-0 overflow-hidden">
                <Textarea value={input} onChange={(e) => updateInput(e.target.value)} placeholder="Enter your input data here..." className="h-full w-full resize-none border-0 rounded-none text-sm font-mono leading-relaxed p-3 focus-visible:ring-0 focus-visible:ring-offset-0 overflow-y-auto" />
              </CardContent>
            </Card>

            {/* Draggable Divider */}
            <div
              className={cn(
                "h-2 flex-shrink-0 cursor-row-resize flex items-center justify-center group transition-colors",
                isDraggingSplit ? "bg-primary/20" : "hover:bg-muted/80"
              )}
              onMouseDown={(e) => {
                e.preventDefault();
                setIsDraggingSplit(true);
              }}
            >
              <div className={cn(
                "w-12 h-1 rounded-full transition-all",
                isDraggingSplit ? "bg-primary w-16" : "bg-border group-hover:bg-primary/50 group-hover:w-16"
              )} />
            </div>

            {/* Output Panel */}
            <Card className={cn("flex flex-col overflow-hidden", panelStyles)} style={{ height: `calc(${(1 - splitRatio) * 100}% - 4px)` }}>
              <CardHeader className="py-2.5 px-4 flex-shrink-0 border-b border-border/40 h-12">
                <div className="flex items-center justify-between h-full">
                  <CardTitle className="text-base font-medium">Output</CardTitle>
                  <div className="flex items-center gap-1.5 min-w-[100px] justify-end">
                    {outputHasMagic && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => runMagic('output')}
                        className="h-8 w-8 p-0 animate-pulse"
                        title="Magic - Encoding detected! Click to auto-decode"
                      >
                        <Wand2 className="h-5 w-5 text-primary" />
                      </Button>
                    )}
                    {output && (
                      <>
                        <Button variant="ghost" size="sm" onClick={async () => {
                          try { await navigator.clipboard.writeText(output); toast({ variant: "success", title: "Copied", description: "Output copied to clipboard" }); }
                          catch (err) { toast({ variant: "destructive", title: "Copy failed", description: String(err) }); }
                        }} className="h-7 w-7 p-0" title="Copy"><Copy className="h-4 w-4" /></Button>
                        <Button variant="ghost" size="sm" onClick={clearOutput} className="h-7 w-7 p-0" title="Clear output"><X className="h-4 w-4" /></Button>
                        <div className="relative" ref={exportMenuRef}>
                          <Button variant="ghost" size="sm" onClick={() => setExportMenuOpen(!exportMenuOpen)} className="h-7 w-7 p-0" title="Export"><Download className="h-4 w-4" /></Button>
                          {exportMenuOpen && (
                            <div className="absolute right-0 top-full mt-1 w-36 rounded-lg border border-border bg-card text-card-foreground shadow-xl ring-1 ring-black/5 dark:ring-white/10 z-50 py-1">
                              <button className="w-full text-left px-3 py-2 text-sm hover:bg-accent hover:text-accent-foreground transition-colors rounded-sm" onClick={() => {
                                const blob = new Blob([output], { type: 'text/plain;charset=utf-8' }); const url = URL.createObjectURL(blob);
                                const a = document.createElement('a'); a.href = url; a.download = 'output.txt'; a.click(); URL.revokeObjectURL(url); setExportMenuOpen(false);
                              }}>Download TXT</button>
                              <button className="w-full text-left px-3 py-2 text-sm hover:bg-accent hover:text-accent-foreground transition-colors rounded-sm" onClick={() => {
                                const json = JSON.stringify({ output }, null, 2); const blob = new Blob([json], { type: 'application/json' });
                                const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = 'output.json'; a.click(); URL.revokeObjectURL(url); setExportMenuOpen(false);
                              }}>Download JSON</button>
                            </div>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="flex-1 p-0 overflow-hidden flex flex-col">
                {currentExecution?.error && <p role="alert" className="px-3 py-2 text-sm text-destructive">{currentExecution.error}</p>}
                {output.trim().startsWith('data:image/') ? (
                  <div className="flex-1 overflow-auto p-4 flex items-center justify-center bg-muted/20 min-h-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={output} alt="Output" className="max-w-full max-h-full object-contain rounded-lg shadow-sm border border-border/50" />
                  </div>
                ) : (
                  <Textarea value={output} readOnly placeholder="Output will appear here..." className="flex-1 resize-none border-0 rounded-none font-mono text-sm leading-relaxed p-3 focus-visible:ring-0 focus-visible:ring-offset-0 overflow-y-auto" />
                )}
                {mounted && currentExecution && (
                  <div className="flex items-center justify-between text-xs text-muted-foreground px-3 py-1.5 border-t border-border/40 flex-shrink-0">
                    <span className="inline-flex items-center gap-1">{currentExecution.success ? <CheckCircle className="h-3 w-3 text-success" /> : <AlertCircle className="h-3 w-3 text-destructive" />}{currentExecution.success ? 'Success' : 'Failed'}</span>
                    <span>{currentExecution.executionTime.toFixed(0)}ms</span>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Magic Suggestion Modal */}
      {
        showMagicSuggestion && magicResult && (
          <div className="fixed inset-0 bg-background backdrop-blur-none flex items-center justify-center z-50 animate-in fade-in duration-200" onClick={dismissMagicSuggestion}>
            <div className="bg-card border-2 border-border/60 rounded-xl shadow-2xl max-w-lg w-full mx-4 overflow-hidden animate-in zoom-in-95 duration-200" onClick={(e) => e.stopPropagation()}>
              <div className="p-4 border-b border-border/40 flex items-center gap-3 bg-muted/40">
                <div className="p-2.5 rounded-lg bg-primary/10 text-primary border border-primary/20">
                  <Wand2 className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-semibold text-lg tracking-tight">Magic Detected!</h3>
                  <p className="text-sm text-muted-foreground">Found <strong>{magicResult.chain.map(d => d.toolName).join(' → ')}</strong></p>
                </div>
              </div>

              <div className="p-5 space-y-5">
                {/* Detection Chain */}
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground/80 mb-2.5">Suggested Pipeline</div>
                  <div className="flex flex-wrap items-center gap-2">
                    {magicResult.chain.map((detection, index) => (
                      <div key={index} className="flex items-center gap-2">
                        <div className="px-3 py-1.5 bg-card text-foreground rounded-lg text-sm font-medium border-2 border-primary/20 shadow-sm">
                          {detection.toolName}
                        </div>
                        {index < magicResult.chain.length - 1 && (
                          <span className="text-muted-foreground/40"><ChevronDown className="h-4 w-4 -rotate-90" /></span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Output Preview */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground/80">Decoded Preview</div>
                  </div>
                  <div className="p-3 bg-muted/30 rounded-lg border-2 border-border/60 font-mono text-sm max-h-40 overflow-y-auto whitespace-pre-wrap break-all shadow-inner">
                    {magicResult.finalOutput.slice(0, 500)}
                    {magicResult.finalOutput.length > 500 && '...'}
                  </div>
                </div>
              </div>

              <div className="p-4 border-t border-border/50 flex items-center justify-between bg-muted/30">
                <Button variant="outline" size="sm" onClick={async () => {
                  try { await navigator.clipboard.writeText(magicResult.finalOutput); toast({ variant: "success", title: "Copied", description: "Preview copied to clipboard" }); }
                  catch { }
                }} className="gap-2"              >
                  <Copy className="h-4 w-4" />
                  Copy Result
                </Button>
                <div className="flex items-center gap-2">
                  <Button variant="outline" onClick={dismissMagicSuggestion}>
                    Dismiss
                  </Button>
                  <Button variant="outline" onClick={applyMagicSuggestion} className="gap-2 border-primary text-primary hover:bg-primary/5 hover:text-primary">
                    <CheckCircle className="h-4 w-4" />
                    Apply Pipeline
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )
      }
      {/* Command Palette */}
      <CommandPalette
        open={commandPaletteOpen}
        onOpenChange={setCommandPaletteOpen}
        categories={recipeSafeCategories}
        onToolSelect={(tool) => addOperation(tool)}
        recentTools={recentTools}
        favoriteTools={favoriteTools}
      />

      {/* Save Recipe Dialog */}
      <Dialog open={saveDialogOpen} onOpenChange={setSaveDialogOpen}>
        <DialogContent className="sm:max-w-md p-5 gap-3">
          <DialogHeader>
            <DialogTitle>Save Recipe</DialogTitle>
            <DialogDescription>
              Enter a name for your recipe to save it for later use.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-3">
            <div className="grid flex-1 gap-2">
              <label htmlFor="recipe-name" className="sr-only">
                Recipe name
              </label>
              <Input
                id="recipe-name"
                value={newRecipeName}
                onChange={(e) => setNewRecipeName(e.target.value)}
                placeholder="e.g., Base64 Decoder Pipeline"
                onKeyDown={(e) => { if (e.key === 'Enter') handleSaveConfirm(); }}
              />
            </div>
          </div>
          <DialogFooter className="sm:justify-end gap-2">
            <DialogClose asChild>
              <Button type="button" variant="outline" className="border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive hover:border-destructive/60">
                Cancel
              </Button>
            </DialogClose>
            <Button type="button" variant="outline" onClick={handleSaveConfirm} className="border-2 border-primary text-primary hover:bg-primary/5 hover:text-primary">
              Save Recipe
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

export default RecipeBuilder;
