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
  Share2
} from 'lucide-react';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Tool } from '@/types';
import { Recipe, RecipeOperation, RecipeEngine, RecipeExecution } from '@/core/recipe';
import { allTools } from '@/core/registry';
import { motion } from 'framer-motion';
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

// OperationConfig removed (unused)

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
  // operationConfigs removed - unused state
  const [showAddTool, setShowAddTool] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [mounted, setMounted] = useState(false);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const exportMenuRef = useRef<HTMLDivElement>(null);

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

  const { toast } = useToast();
  const recipeEngine = RecipeEngine.getInstance();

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

  // operation configs initialization removed - unused

  const validateOperation = (operation: RecipeOperation): boolean => {
    // The pipeline provides the current text. Do not require 'text' input on each operation.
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

    // Cancel any pending debounced run, then execute immediately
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

    // Update positions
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
      // Accept string/number/boolean only; otherwise stringify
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

  // importRecipe removed - unused

  const clearRecipe = () => {
    setRecipe(recipeEngine.createEmptyRecipe());
    setInput('');
    setOutput('');
    setCurrentExecution(null);
  };

  const filteredTools = allTools.filter(tool =>
    tool.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    tool.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
    tool.keywords.some(keyword => keyword.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div className={cn("h-full flex flex-col", className)}>
      {/* Recipe Header */}
      <Card className="mb-4">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex-1">
              <h2 className="text-lg font-semibold">{recipe.name || 'Untitled Recipe'}</h2>
              {recipe.description && (
                <p className="text-sm text-muted-foreground mt-1">{recipe.description}</p>
              )}
            </div>
            <div className="flex items-center gap-2">
              {/* Home + Back to Recipes */}
              <Button variant="ghost" size="sm" asChild title="Home">
                <Link href="/">
                  <HomeIcon className="h-4 w-4" />
                </Link>
              </Button>
              {onBack && (
                <Button variant="ghost" size="sm" onClick={onBack} title="Back to Recipes" className="gap-1">
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 17l-5-5m0 0l5-5m-5 5h12" />
                  </svg>
                  <span className="hidden sm:inline">Recipes</span>
                </Button>
              )}
              {/* Auto Bake mode selector: OFF/ON pills */}
              <div className="flex items-center gap-3 px-3 py-1.5 rounded-lg border border-border/80 bg-card/30">
                <span className="text-sm font-medium">Auto Bake</span>
                <div className="inline-flex items-center gap-1 rounded-full border border-border overflow-hidden">
                  <button
                    type="button"
                    className={cn(
                      "px-3 py-1 text-xs font-medium",
                      !autoBake ? "bg-emerald-600/10 text-emerald-600" : "text-muted-foreground"
                    )}
                    onClick={() => setAutoBakeMode(false)}
                    aria-pressed={!autoBake}
                  >
                    OFF
                  </button>
                  <button
                    type="button"
                    className={cn(
                      "px-3 py-1 text-xs font-medium",
                      autoBake ? "bg-emerald-600/10 text-emerald-600" : "text-muted-foreground"
                    )}
                    onClick={() => setAutoBakeMode(true)}
                    aria-pressed={autoBake}
                  >
                    ON
                  </button>
                </div>
              </div>
              <Button variant="ghost" size="sm" onClick={saveRecipe} title="Save">
                <span className="inline-flex items-center gap-1"><Save className="h-4 w-4" /><span className="hidden sm:inline">Save</span></span>
              </Button>
              <Button variant="ghost" size="sm" onClick={exportRecipe} title="Export Recipe (JSON)">
                <span className="inline-flex items-center gap-1"><Download className="h-4 w-4" /><span className="hidden sm:inline">Export</span></span>
              </Button>
              <Button variant="ghost" size="sm" onClick={async () => {
                try {
                  const shareUrl = recipeEngine.generateShareUrl(recipe, input);
                  await navigator.clipboard.writeText(shareUrl);
                  toast({ variant: "success", title: "Link copied!", description: "Share this link with anyone" });
                } catch (err) {
                  toast({ variant: "destructive", title: "Failed to copy", description: String(err) });
                }
              }} title="Copy shareable link">
                <span className="inline-flex items-center gap-1"><Share2 className="h-4 w-4" /><span className="hidden sm:inline">Share</span></span>
              </Button>
              <Button variant="ghost" size="sm" onClick={clearRecipe} title="Reset">
                <span className="inline-flex items-center gap-1"><RotateCcw className="h-4 w-4" /><span className="hidden sm:inline">Reset</span></span>
              </Button>
            </div>
          </div>
        </CardHeader>
      </Card>

      <div className="flex-1 grid grid-cols-12 gap-4 min-h-0">
        {/* Input Panel */}
        <Card className="col-span-4 flex flex-col">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Input</CardTitle>
          </CardHeader>
          <CardContent className="flex-1">
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Enter your input data here..."
              className="h-full resize-y text-sm font-mono leading-6 p-3"
            />
          </CardContent>
        </Card>

        {/* Recipe Operations Panel */}
        <Card className="col-span-4 flex flex-col">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">Recipe ({recipe.operations.length} operations)</CardTitle>
              <div className="flex items-center gap-2">
                <Button
                  variant={isExecuting ? "default" : "ghost"}
                  size="sm"
                  onClick={executeRecipe}
                  disabled={isExecuting || recipe.operations.length === 0}
                  className={cn(
                    "gap-1.5 transition-all",
                    isExecuting && "animate-pulse"
                  )}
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
                  className="gap-2"
                >
                  <Plus className="h-4 w-4" />
                  Add Tool
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="flex-1 overflow-auto">
            {showAddTool && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="mb-4 p-3 border rounded-lg bg-muted/10"
              >
                <div className="sticky top-0 bg-muted/10 pb-2 z-10">
                  <Input
                    placeholder="Search tools..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="mb-2"
                  />
                </div>
                <div className="max-h-[60vh] overflow-auto">
                  {filteredTools.length === 0 ? (
                    <div className="text-sm text-muted-foreground p-4 text-center">No tools found</div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {filteredTools.map(tool => (
                        <button
                          key={tool.id}
                          onClick={() => addOperation(tool)}
                          className="w-full text-left p-3 hover:bg-accent rounded-md text-sm border bg-card/50"
                        >
                          <div className="flex items-start gap-3">
                            <div className="mt-0.5 w-6 h-6 rounded-md bg-primary/10 text-primary flex items-center justify-center">
                              <Settings className="h-4 w-4" />
                            </div>
                            <div className="min-w-0">
                              <div className="font-medium truncate">{tool.name}</div>
                              <div className="text-xs text-muted-foreground line-clamp-2">{tool.description}</div>
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </motion.div>
            )}

            <DragDropContext onDragEnd={handleDragEnd}>
              <Droppable droppableId="recipe-operations" direction="vertical">
                {(provided) => (
                  <div ref={provided.innerRef} {...provided.droppableProps}>
                    {recipe.operations.map((operation, index) => (
                      <Draggable key={operation.id} draggableId={operation.id} index={index}>
                        {(provided, snapshot) => (
                          <div
                            ref={provided.innerRef}
                            {...provided.draggableProps}
                            style={{ ...(provided.draggableProps.style as React.CSSProperties), willChange: snapshot.isDragging ? 'transform' : undefined }}
                            className={cn(
                              "border rounded-lg bg-card",
                              snapshot.isDragging && "select-none shadow z-10",
                              !operation.enabled && "opacity-50"
                            )}
                          >
                            <div className="p-3">
                              <div className="flex items-center justify-between">
                                <div
                                  {...provided.dragHandleProps}
                                  className={cn("flex items-center gap-2 flex-1", snapshot.isDragging ? "cursor-grabbing select-none" : "cursor-grab")}
                                  title="Drag to reorder"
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
                                <div className="flex items-center gap-1">
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    title="Move up"
                                    onClick={() => moveOperationUp(operation.id)}
                                    className="transition-colors hover:bg-accent rounded-md"
                                  >
                                    <ChevronUp className="h-4 w-4" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    title="Move down"
                                    onClick={() => moveOperationDown(operation.id)}
                                    className="transition-colors hover:bg-accent rounded-md"
                                  >
                                    <ChevronDown className="h-4 w-4" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    title={operation.enabled ? "Disable" : "Enable"}
                                    onClick={() => toggleOperationEnabled(operation.id)}
                                    className="transition-colors hover:bg-accent rounded-md"
                                  >
                                    {operation.enabled ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    title="Remove"
                                    onClick={() => removeOperation(operation.id)}
                                    className="transition-colors hover:bg-accent rounded-md text-destructive"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </div>
                              </div>

                              {/* Operation inputs */}
                              {operation.tool.inputs.filter(inp => inp.name !== 'text').length > 0 && (
                                <div className="mt-3 space-y-2">
                                  {operation.tool.inputs.filter(inp => inp.name !== 'text').map(input => (
                                    <div key={input.name}>
                                      <label className="text-xs font-medium">{input.label}</label>
                                      {input.type === 'textarea' ? (
                                        <Textarea
                                          value={String(operation.inputs[input.name] ?? '')}
                                          onChange={(e) => updateOperationInput(operation.id, input.name, e.target.value)}
                                          placeholder={input.placeholder}
                                          className="h-20 text-sm transition-all focus:shadow-sm"
                                        />
                                      ) : input.type === 'select' ? (
                                        <select
                                          value={String(operation.inputs[input.name] ?? input.defaultValue ?? '')}
                                          onChange={(e) => updateOperationInput(operation.id, input.name, e.target.value)}
                                          className="w-full p-1.5 border rounded text-sm transition-colors hover:border-foreground/30"
                                        >
                                          {input.options?.map(option => (
                                            <option key={option.value} value={option.value}>
                                              {option.label}
                                            </option>
                                          ))}
                                        </select>
                                      ) : input.type === 'checkbox' ? (
                                        <div className="flex items-center gap-2">
                                          <input
                                            type="checkbox"
                                            checked={Boolean(operation.inputs[input.name])}
                                            onChange={(e) => updateOperationInput(operation.id, input.name, e.target.checked)}
                                          />
                                        </div>
                                      ) : (
                                        <Input
                                          type={input.type}
                                          value={String(operation.inputs[input.name] ?? '')}
                                          onChange={(e) => updateOperationInput(operation.id, input.name, e.target.value)}
                                          placeholder={input.placeholder}
                                          className="text-sm transition-all focus:shadow-sm"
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
          </CardContent>
        </Card>

        {/* Output Panel */}
        <Card className="col-span-4 flex flex-col">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">Output</CardTitle>
              {output && (
                <div className="flex items-center gap-1 relative">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(output);
                        toast({
                          variant: "success",
                          title: "Copied",
                          description: "Output copied to clipboard"
                        });
                      } catch (err) {
                        toast({
                          variant: "destructive",
                          title: "Copy failed",
                          description: err instanceof Error ? err.message : String(err)
                        });
                      }
                    }}
                  >
                    <Copy className="h-4 w-4" />
                  </Button>
                  <div className="relative" ref={exportMenuRef}>
                    <Button
                      variant="ghost"
                      size="sm"
                      title="Export"
                      onClick={() => setExportMenuOpen((v) => !v)}
                      aria-haspopup="menu"
                      aria-expanded={exportMenuOpen}
                    >
                      <Download className="h-4 w-4" />
                    </Button>
                    {exportMenuOpen && (
                      <div className="absolute right-0 mt-1 w-40 rounded-md border bg-popover shadow-sm z-20">
                        <button className="w-full text-left px-3 py-2 text-sm hover:bg-muted" onClick={() => {
                          const blob = new Blob([output], { type: 'text/plain;charset=utf-8' });
                          const url = URL.createObjectURL(blob);
                          const a = document.createElement('a');
                          a.href = url;
                          a.download = 'output.txt';
                          a.click();
                          URL.revokeObjectURL(url);
                          setExportMenuOpen(false);
                        }}>Download TXT</button>
                        <button className="w-full text-left px-3 py-2 text-sm hover:bg-muted" onClick={() => {
                          const json = JSON.stringify({ output }, null, 2);
                          const blob = new Blob([json], { type: 'application/json' });
                          const url = URL.createObjectURL(blob);
                          const a = document.createElement('a');
                          a.href = url;
                          a.download = 'output.json';
                          a.click();
                          URL.revokeObjectURL(url);
                          setExportMenuOpen(false);
                        }}>Download JSON</button>
                        <button className="w-full text-left px-3 py-2 text-sm hover:bg-muted" onClick={() => {
                          const csv = 'output\n' + JSON.stringify(output).slice(1, -1);
                          const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
                          const url = URL.createObjectURL(blob);
                          const a = document.createElement('a');
                          a.href = url;
                          a.download = 'output.csv';
                          a.click();
                          URL.revokeObjectURL(url);
                          setExportMenuOpen(false);
                        }}>Download CSV</button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </CardHeader>
          <CardContent className="flex-1 flex flex-col gap-2">
            <Textarea
              value={output}
              readOnly
              placeholder="Output will appear here..."
              className="flex-1 resize-y font-mono text-sm leading-6 p-3"
            />
            {mounted && currentExecution && (
              <div className="flex items-center justify-between text-xs text-muted-foreground px-1">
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

      {/* import removed */}
    </div>
  );
}

export default RecipeBuilder;