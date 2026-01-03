"use client";

import React, { useState, useRef, useEffect } from 'react';
import { DragDropContext, Droppable, Draggable, DropResult } from '@hello-pangea/dnd';
import {
  Play,
  Save,
  Download,
  Trash2,
  Plus,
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
  X
} from 'lucide-react';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Tool } from '@/types';
import { Recipe, RecipeOperation, RecipeEngine, RecipeExecution } from '@/core/recipe';
import { allTools } from '@/core/registry';
import { motion, AnimatePresence } from 'framer-motion';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { useDebouncedAsync } from '@/hooks/use-debounced-async';
import Link from 'next/link';

interface RecipeBuilderProps {
  initialRecipe?: Recipe;
  onSave?: (recipe: Recipe) => void;
  onExport?: (recipe: Recipe) => void;
  onBack?: () => void;
  className?: string;
}

export function RecipeBuilder({
  initialRecipe,
  onSave,
  onExport,
  onBack,
  className
}: RecipeBuilderProps) {
  const [recipe, setRecipe] = useState<Recipe>(() =>
    initialRecipe || RecipeEngine.getInstance().createEmptyRecipe()
  );
  const [input, setInput] = useState<string>('');
  const [output, setOutput] = useState<string>('');
  const [isExecuting, setIsExecuting] = useState(false);
  const [currentExecution, setCurrentExecution] = useState<RecipeExecution | null>(null);
  const [autoBake, setAutoBake] = useState(true);
  const [showAddTool, setShowAddTool] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [mounted, setMounted] = useState(false);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const exportMenuRef = useRef<HTMLDivElement>(null);

  const { toast } = useToast();
  const recipeEngine = RecipeEngine.getInstance();

  const setAutoBakeMode = (next: boolean) => {
    setAutoBake(next);
    try { localStorage.setItem('keyora:autoBake', String(next)); } catch { }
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
      const saved = localStorage.getItem('keyora:autoBake');
      if (saved !== null) {
        setAutoBake(saved === 'true');
      }
    } catch { }
  }, []);

  // Alt+R keyboard shortcut -> Back to Recipes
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

  // Close export menu on outside click or ESC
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

  // Debounced/cancellable execution hook
  const debouncedExec = useDebouncedAsync(async (signal: AbortSignal) => {
    const execution = await recipeEngine.executeRecipe(recipe, input, autoBake, signal);
    setCurrentExecution(execution);
    if (execution.success) {
      setOutput(execution.output || '');
    } else {
      setOutput('');
    }
    return execution;
  }, { delay: 300 });

  // Auto-execute when input or recipe changes (if autoBake is enabled)
  useEffect(() => {
    if (autoBake && input.trim() && recipe.operations.length > 0) {
      debouncedExec.run().catch(() => { });
    } else {
      debouncedExec.cancel();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [input, recipe, autoBake]);

  const validateOperation = (operation: RecipeOperation): boolean => {
    const requiredInputs = operation.tool.inputs.filter(input => input.required && input.name !== 'text');
    return requiredInputs.every(input =>
      operation.inputs[input.name] !== undefined &&
      operation.inputs[input.name] !== ''
    );
  };

  const executeRecipe = async () => {
    if (!input.trim()) {
      toast({
        variant: "warning",
        title: "No input provided",
        description: "Please provide some input to process"
      });
      return;
    }

    if (recipe.operations.length === 0) {
      toast({
        variant: "warning",
        title: "No operations",
        description: "Please add some operations to your recipe"
      });
      return;
    }

    const validation = recipeEngine.validateRecipe(recipe);
    if (!validation.valid) {
      toast({
        variant: "destructive",
        title: "Recipe validation failed",
        description: validation.errors[0]
      });
      return;
    }

    debouncedExec.cancel();
    setIsExecuting(true);
    try {
      const execution = await recipeEngine.executeRecipe(recipe, input, autoBake);
      setCurrentExecution(execution);

      if (execution.success) {
        setOutput(execution.output || '');
        toast({
          variant: "success",
          title: "Recipe executed successfully",
          description: `Completed in ${execution.executionTime.toFixed(0)}ms`
        });
      } else {
        setOutput('');
        toast({
          variant: "destructive",
          title: "Recipe execution failed",
          description: execution.error
        });
      }
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Execution error",
        description: error instanceof Error ? error.message : String(error)
      });
    } finally {
      setIsExecuting(false);
    }
  };

  const handleDragEnd = (result: DropResult) => {
    if (!result.destination) return;

    const sourceIndex = result.source.index;
    const destIndex = result.destination.index;

    if (sourceIndex === destIndex) return;

    const newOperations = Array.from(recipe.operations);
    const [removed] = newOperations.splice(sourceIndex, 1);
    newOperations.splice(destIndex, 0, removed);

    newOperations.forEach((op, index) => {
      op.position = index;
    });

    setRecipe({
      ...recipe,
      operations: newOperations,
      metadata: {
        ...recipe.metadata,
        modified: new Date().toISOString()
      }
    });
  };

  const addOperation = (tool: Tool, position?: number) => {
    recipeEngine.addOperationToRecipe(recipe, tool, position);
    setRecipe({ ...recipe });
    setShowAddTool(false);
    setSearchQuery('');

    toast({
      variant: "success",
      title: "Operation added",
      description: `${tool.name} added to recipe`
    });
  };

  const removeOperation = (operationId: string) => {
    recipeEngine.removeOperationFromRecipe(recipe, operationId);
    setRecipe({ ...recipe });

    toast({
      variant: "success",
      title: "Operation removed",
      description: "Operation removed from recipe"
    });
  };

  const updateOperationInput = (operationId: string, inputName: string, value: unknown) => {
    const operation = recipe.operations.find(op => op.id === operationId);
    if (operation) {
      const safeValue = (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean')
        ? value
        : String(value as unknown);
      operation.inputs[inputName] = safeValue;
      setRecipe({
        ...recipe,
        metadata: {
          ...recipe.metadata,
          modified: new Date().toISOString()
        }
      });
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
    onSave?.(recipe);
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
      toast({
        variant: "success",
        title: "Recipe exported",
        description: "Recipe downloaded as JSON file"
      });
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Export failed",
        description: error instanceof Error ? error.message : String(error)
      });
    }
  };

  const clearRecipe = () => {
    setRecipe(recipeEngine.createEmptyRecipe());
    setInput('');
    setOutput('');
    setCurrentExecution(null);
    setShowAddTool(false);
  };

  // Filter tools for recipe: exclude informational/lookup tools that don't transform data
  const filteredTools = allTools.filter(tool =>
    !tool.informational && (
      tool.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      tool.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      tool.keywords.some(keyword => keyword.toLowerCase().includes(searchQuery.toLowerCase()))
    )
  );

  // Panel card styling
  const panelStyles = "border border-border/60 shadow-sm bg-card dark:shadow-[0_2px_10px_rgba(0,0,0,0.25)]";

  return (
    <div className={cn("h-full flex flex-col overflow-hidden", className)}>
      {/* Recipe Header */}
      <Card className="mb-4 flex-shrink-0 border border-border/60 shadow-sm">
        <CardHeader className="py-3">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex-1 min-w-0">
              <h2 className="text-lg font-semibold truncate">{recipe.name || 'Untitled Recipe'}</h2>
              {recipe.description && (
                <p className="text-sm text-muted-foreground mt-1 truncate">{recipe.description}</p>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="outline" size="sm" asChild title="Home" className="border-border/60">
                <Link href="/">
                  <HomeIcon className="h-4 w-4" />
                </Link>
              </Button>
              {onBack && (
                <Button variant="outline" size="sm" onClick={onBack} title="Back to Recipes" className="gap-1 border-border/60">
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 17l-5-5m0 0l5-5m-5 5h12" />
                  </svg>
                  <span className="hidden sm:inline">Recipes</span>
                </Button>
              )}
              {/* Auto Bake toggle */}
              <div className="flex items-center gap-2 sm:gap-3 px-2 sm:px-3 py-1.5 rounded-lg border border-border/60 bg-muted/30">
                <span className="text-xs sm:text-sm font-medium">Auto</span>
                <div className="inline-flex items-center rounded-full border border-border overflow-hidden">
                  <button
                    type="button"
                    className={cn(
                      "px-2 sm:px-3 py-1 text-xs font-medium transition-colors",
                      !autoBake ? "bg-emerald-600/15 text-emerald-600" : "text-muted-foreground hover:bg-muted/50"
                    )}
                    onClick={() => setAutoBakeMode(false)}
                  >
                    OFF
                  </button>
                  <button
                    type="button"
                    className={cn(
                      "px-2 sm:px-3 py-1 text-xs font-medium transition-colors",
                      autoBake ? "bg-emerald-600/15 text-emerald-600" : "text-muted-foreground hover:bg-muted/50"
                    )}
                    onClick={() => setAutoBakeMode(true)}
                  >
                    ON
                  </button>
                </div>
              </div>
              <Button variant="outline" size="sm" onClick={saveRecipe} title="Save" className="border-border/60">
                <Save className="h-4 w-4" />
                <span className="hidden md:inline ml-1">Save</span>
              </Button>
              <Button variant="outline" size="sm" onClick={exportRecipe} title="Export" className="border-border/60">
                <Download className="h-4 w-4" />
                <span className="hidden md:inline ml-1">Export</span>
              </Button>
              <Button variant="outline" size="sm" onClick={async () => {
                try {
                  const shareUrl = recipeEngine.generateShareUrl(recipe, input);
                  await navigator.clipboard.writeText(shareUrl);
                  toast({ variant: "success", title: "Link copied!", description: "Share this link with anyone" });
                } catch (err) {
                  toast({ variant: "destructive", title: "Failed to copy", description: String(err) });
                }
              }} title="Share" className="border-border/60">
                <Share2 className="h-4 w-4" />
                <span className="hidden md:inline ml-1">Share</span>
              </Button>
              <Button variant="outline" size="sm" onClick={clearRecipe} title="Reset" className="border-border/60">
                <RotateCcw className="h-4 w-4" />
                <span className="hidden md:inline ml-1">Reset</span>
              </Button>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Main 3-column layout - responsive: stacked on mobile, 3 cols on lg+ */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4 min-h-0 overflow-auto lg:overflow-hidden">
        {/* Input Panel */}
        <Card className={cn("lg:col-span-4 flex flex-col min-h-[200px] lg:min-h-0 overflow-hidden", panelStyles)}>
          <CardHeader className="py-3 flex-shrink-0 border-b border-border/40">
            <CardTitle className="text-base font-medium">Input</CardTitle>
          </CardHeader>
          <CardContent className="flex-1 p-0 overflow-hidden">
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Enter your input data here..."
              className="h-full w-full min-h-[150px] lg:min-h-0 resize-none border-0 rounded-none text-sm font-mono leading-6 p-4 focus-visible:ring-0 focus-visible:ring-offset-0"
            />
          </CardContent>
        </Card>

        {/* Recipe Operations Panel */}
        <Card className={cn("lg:col-span-4 flex flex-col min-h-[300px] lg:min-h-0 overflow-hidden", panelStyles)}>
          <CardHeader className="py-3 flex-shrink-0 border-b border-border/40">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base font-medium">
                Recipe ({recipe.operations.length} operations)
              </CardTitle>
              <div className="flex items-center gap-2">
                <Button
                  variant={isExecuting ? "default" : "outline"}
                  size="sm"
                  onClick={executeRecipe}
                  disabled={isExecuting || recipe.operations.length === 0}
                  className={cn("gap-1.5 border-border/60", isExecuting && "animate-pulse")}
                >
                  {isExecuting ? (
                    <>
                      <Loader className="h-4 w-4 animate-spin" />
                      <span className="hidden sm:inline">Running...</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4" />
                      <span className="hidden sm:inline">Run</span>
                    </>
                  )}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowAddTool(!showAddTool)}
                  className="gap-1.5 border-border/60"
                >
                  {showAddTool ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                  <span className="hidden sm:inline">{showAddTool ? 'Close' : 'Add Tool'}</span>
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="flex-1 p-0 overflow-hidden relative">
            <AnimatePresence mode="wait">
              {showAddTool ? (
                <motion.div
                  key="tool-selector"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.15 }}
                  className="absolute inset-0 flex flex-col bg-background"
                >
                  {/* Search input */}
                  <div className="p-3 border-b border-border/40 flex-shrink-0">
                    <Input
                      placeholder="Search tools..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="border-border/60"
                    />
                  </div>
                  {/* Tool list - scrollable */}
                  <div className="flex-1 overflow-y-auto p-3">
                    {filteredTools.length === 0 ? (
                      <div className="text-sm text-muted-foreground p-4 text-center">
                        No tools found
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        {filteredTools.map(tool => (
                          <button
                            key={tool.id}
                            onClick={() => addOperation(tool)}
                            className="w-full text-left p-3 hover:bg-accent rounded-lg text-sm border border-border/50 bg-muted/20 transition-colors"
                          >
                            <div className="flex items-center gap-3">
                              <div className="flex-shrink-0 w-8 h-8 rounded-md bg-primary/10 text-primary flex items-center justify-center">
                                <Settings className="h-4 w-4" />
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="font-medium">{tool.name}</div>
                                <div className="text-xs text-muted-foreground truncate">{tool.description}</div>
                              </div>
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="operations-list"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.15 }}
                  className="absolute inset-0 overflow-y-auto p-3"
                >
                  {recipe.operations.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full text-center text-muted-foreground">
                      <Settings className="h-12 w-12 mb-3 opacity-30" />
                      <p className="text-sm">No operations yet</p>
                      <p className="text-xs mt-1">Click &quot;Add Tool&quot; to start building your recipe</p>
                    </div>
                  ) : (
                    <DragDropContext onDragEnd={handleDragEnd}>
                      <Droppable droppableId="recipe-operations" direction="vertical">
                        {(provided) => (
                          <div ref={provided.innerRef} {...provided.droppableProps} className="space-y-2">
                            {recipe.operations.map((operation, index) => (
                              <Draggable key={operation.id} draggableId={operation.id} index={index}>
                                {(provided, snapshot) => (
                                  <div
                                    ref={provided.innerRef}
                                    {...provided.draggableProps}
                                    style={provided.draggableProps.style}
                                    className={cn(
                                      "border border-border/50 rounded-lg bg-card shadow-sm",
                                      snapshot.isDragging && "shadow-lg",
                                      !operation.enabled && "opacity-50"
                                    )}
                                  >
                                    <div className="p-3">
                                      <div className="flex items-center justify-between">
                                        <div
                                          {...provided.dragHandleProps}
                                          className={cn(
                                            "flex items-center gap-2 flex-1",
                                            snapshot.isDragging ? "cursor-grabbing" : "cursor-grab"
                                          )}
                                        >
                                          <GripVertical className="h-4 w-4 text-muted-foreground" />
                                          <span className="font-medium text-sm">{operation.tool.name}</span>
                                          {!validateOperation(operation) && (
                                            <AlertCircle className="h-4 w-4 text-destructive" />
                                          )}
                                          {operation.result?.success && (
                                            <CheckCircle className="h-4 w-4 text-success" />
                                          )}
                                        </div>
                                        <div className="flex items-center gap-0.5">
                                          <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => moveOperationUp(operation.id)}
                                            className="h-7 w-7 p-0"
                                          >
                                            <ChevronUp className="h-4 w-4" />
                                          </Button>
                                          <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => moveOperationDown(operation.id)}
                                            className="h-7 w-7 p-0"
                                          >
                                            <ChevronDown className="h-4 w-4" />
                                          </Button>
                                          <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => toggleOperationEnabled(operation.id)}
                                            className="h-7 w-7 p-0"
                                          >
                                            {operation.enabled ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                                          </Button>
                                          <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => removeOperation(operation.id)}
                                            className="h-7 w-7 p-0 text-destructive hover:text-destructive"
                                          >
                                            <Trash2 className="h-4 w-4" />
                                          </Button>
                                        </div>
                                      </div>

                                      {/* Operation inputs */}
                                      {operation.tool.inputs.filter(inp => inp.name !== 'text').length > 0 && (
                                        <div className="mt-3 space-y-2 border-t border-border/30 pt-3">
                                          {operation.tool.inputs.filter(inp => inp.name !== 'text').map(input => (
                                            <div key={input.name}>
                                              <label className="text-xs font-medium text-muted-foreground">{input.label}</label>
                                              {input.type === 'textarea' ? (
                                                <Textarea
                                                  value={String(operation.inputs[input.name] ?? '')}
                                                  onChange={(e) => updateOperationInput(operation.id, input.name, e.target.value)}
                                                  placeholder={input.placeholder}
                                                  className="h-16 text-sm mt-1"
                                                />
                                              ) : input.type === 'select' ? (
                                                <select
                                                  value={String(operation.inputs[input.name] ?? input.defaultValue ?? '')}
                                                  onChange={(e) => updateOperationInput(operation.id, input.name, e.target.value)}
                                                  className="w-full p-2 border border-border/60 rounded-md text-sm mt-1 bg-background"
                                                >
                                                  {input.options?.map(option => (
                                                    <option key={option.value} value={option.value}>
                                                      {option.label}
                                                    </option>
                                                  ))}
                                                </select>
                                              ) : input.type === 'checkbox' ? (
                                                <div className="flex items-center gap-2 mt-1">
                                                  <input
                                                    type="checkbox"
                                                    checked={Boolean(operation.inputs[input.name])}
                                                    onChange={(e) => updateOperationInput(operation.id, input.name, e.target.checked)}
                                                    className="rounded"
                                                  />
                                                </div>
                                              ) : (
                                                <Input
                                                  type={input.type}
                                                  value={String(operation.inputs[input.name] ?? '')}
                                                  onChange={(e) => updateOperationInput(operation.id, input.name, e.target.value)}
                                                  placeholder={input.placeholder}
                                                  className="text-sm mt-1"
                                                  min={input.min}
                                                  max={input.max}
                                                />
                                              )}
                                            </div>
                                          ))}
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                )}
                              </Draggable>
                            ))}
                            {provided.placeholder}
                          </div>
                        )}
                      </Droppable>
                    </DragDropContext>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </CardContent>
        </Card>

        {/* Output Panel */}
        <Card className={cn("lg:col-span-4 flex flex-col min-h-[200px] lg:min-h-0 overflow-hidden", panelStyles)}>
          <CardHeader className="py-3 flex-shrink-0 border-b border-border/40">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base font-medium">Output</CardTitle>
              {output && (
                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(output);
                        toast({ variant: "success", title: "Copied", description: "Output copied to clipboard" });
                      } catch (err) {
                        toast({ variant: "destructive", title: "Copy failed", description: String(err) });
                      }
                    }}
                    className="h-7 w-7 p-0"
                  >
                    <Copy className="h-4 w-4" />
                  </Button>
                  <div className="relative" ref={exportMenuRef}>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setExportMenuOpen(!exportMenuOpen)}
                      className="h-7 w-7 p-0"
                    >
                      <Download className="h-4 w-4" />
                    </Button>
                    {exportMenuOpen && (
                      <div className="absolute right-0 top-full mt-1 w-36 rounded-md border border-border/60 bg-popover shadow-lg z-50">
                        <button
                          className="w-full text-left px-3 py-2 text-sm hover:bg-muted transition-colors"
                          onClick={() => {
                            const blob = new Blob([output], { type: 'text/plain;charset=utf-8' });
                            const url = URL.createObjectURL(blob);
                            const a = document.createElement('a');
                            a.href = url;
                            a.download = 'output.txt';
                            a.click();
                            URL.revokeObjectURL(url);
                            setExportMenuOpen(false);
                          }}
                        >
                          Download TXT
                        </button>
                        <button
                          className="w-full text-left px-3 py-2 text-sm hover:bg-muted transition-colors"
                          onClick={() => {
                            const json = JSON.stringify({ output }, null, 2);
                            const blob = new Blob([json], { type: 'application/json' });
                            const url = URL.createObjectURL(blob);
                            const a = document.createElement('a');
                            a.href = url;
                            a.download = 'output.json';
                            a.click();
                            URL.revokeObjectURL(url);
                            setExportMenuOpen(false);
                          }}
                        >
                          Download JSON
                        </button>
                        <button
                          className="w-full text-left px-3 py-2 text-sm hover:bg-muted transition-colors"
                          onClick={() => {
                            const csv = 'output\n' + JSON.stringify(output).slice(1, -1);
                            const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
                            const url = URL.createObjectURL(blob);
                            const a = document.createElement('a');
                            a.href = url;
                            a.download = 'output.csv';
                            a.click();
                            URL.revokeObjectURL(url);
                            setExportMenuOpen(false);
                          }}
                        >
                          Download CSV
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </CardHeader>
          <CardContent className="flex-1 p-0 overflow-hidden flex flex-col">
            <Textarea
              value={output}
              readOnly
              placeholder="Output will appear here..."
              className="flex-1 resize-none border-0 rounded-none font-mono text-sm leading-6 p-4 focus-visible:ring-0 focus-visible:ring-offset-0"
            />
            {mounted && currentExecution && (
              <div className="flex items-center justify-between text-xs text-muted-foreground px-4 py-2 border-t border-border/40 flex-shrink-0">
                <span className="inline-flex items-center gap-1.5">
                  {currentExecution.success ? (
                    <CheckCircle className="h-3.5 w-3.5 text-success" />
                  ) : (
                    <AlertCircle className="h-3.5 w-3.5 text-destructive" />
                  )}
                  {currentExecution.success ? 'Completed successfully' : 'Execution failed'}
                </span>
                <span>Executed in {currentExecution.executionTime.toFixed(0)}ms</span>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default RecipeBuilder;
