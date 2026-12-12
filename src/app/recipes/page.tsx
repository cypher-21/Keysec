"use client";

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';

import dynamic from 'next/dynamic';
import { Recipe } from '@/types';

const RecipeBuilder = dynamic(
  () => import('@/components/recipe-builder').then((mod) => mod.RecipeBuilder),
  {
    loading: () => (
      <div className="h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          {/* Using Loader from lucide-react which is already imported in the file */}
          <div className="animate-spin text-primary">
            <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-loader"><path d="M12 2v4" /><path d="m16.2 7.8 2.9-2.9" /><path d="M18 12h4" /><path d="m16.2 16.2 2.9 2.9" /><path d="M12 18v4" /><path d="m4.9 19.1 2.9-2.9" /><path d="M2 12h4" /><path d="m4.9 4.9 2.9 2.9" /></svg>
          </div>
          <p className="text-muted-foreground font-medium">Loading Editor...</p>
        </div>
      </div>
    ),
    ssr: false,
  }
);

import { RecipeEngine } from '@/core/recipe';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Plus, BookOpen, Download, Search, Loader, Upload } from 'lucide-react';

import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';

// Inner component that uses useSearchParams
function RecipesPageContent() {
  const [currentRecipe, setCurrentRecipe] = useState<Recipe | null>(null);
  const [sharedInput, setSharedInput] = useState<string | undefined>();
  const [savedRecipes, setSavedRecipes] = useState<Recipe[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [showBuilder, setShowBuilder] = useState(false);
  const [isLoadingRecipe, setIsLoadingRecipe] = useState(false);

  const engine = RecipeEngine.getInstance();

  const { toast } = useToast();
  const searchParams = useSearchParams();

  // Load saved recipes from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem('kiyora-recipes');
      if (saved) {
        const parsed: Recipe[] = JSON.parse(saved);
        // Rehydrate tool references that were lost during JSON serialization
        const rehydrated = parsed.map(r => engine.rehydrateRecipe(r));
        setSavedRecipes(rehydrated);
      }
    } catch (error) {
      console.error('Failed to load saved recipes:', error);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Handle shared recipe from URL parameter
  useEffect(() => {
    const encodedRecipe = new URLSearchParams(window.location.hash.slice(1)).get('r') ?? searchParams.get('r');
    if (encodedRecipe) {
      try {
        const engine = RecipeEngine.getInstance();
        const result = engine.deserializeFromUrl(encodedRecipe);
        if (result) {
          setCurrentRecipe(result.recipe);
          setSharedInput(result.input);
          setShowBuilder(true);
          toast({
            variant: "success",
            title: "Recipe loaded",
            description: `Loaded shared recipe: "${result.recipe.name}"`
          });
        } else {
          toast({
            variant: "destructive",
            title: "Invalid recipe link",
            description: "Could not parse the shared recipe"
          });
        }
      } catch (error) {
        console.error('Failed to load shared recipe:', error);
        toast({
          variant: "destructive",
          title: "Failed to load recipe",
          description: error instanceof Error ? error.message : "Unknown error"
        });
      }
    }
  }, [searchParams, toast]);

  // Save recipes to localStorage
  const saveRecipes = (recipes: Recipe[]) => {
    try {
      localStorage.setItem('kiyora-recipes', JSON.stringify(recipes));
      setSavedRecipes(recipes);
    } catch (error) {
      console.error('Failed to save recipes:', error);
      toast({
        variant: "destructive",
        title: "Save failed",
        description: "Failed to save recipes to local storage"
      });
    }
  };

  const handleSaveRecipe = (recipe: Recipe) => {
    const existingIndex = savedRecipes.findIndex(r => r.id === recipe.id);
    let newRecipes: Recipe[];

    if (existingIndex >= 0) {
      // Update existing recipe
      newRecipes = [...savedRecipes];
      newRecipes[existingIndex] = recipe;
    } else {
      // Add new recipe
      newRecipes = [...savedRecipes, recipe];
    }

    saveRecipes(newRecipes);
    toast({
      variant: "success",
      title: "Recipe saved",
      description: `"${recipe.name}" has been saved`
    });
  };

  const handleDeleteRecipe = (recipeId: string) => {
    const newRecipes = savedRecipes.filter(r => r.id !== recipeId);
    saveRecipes(newRecipes);

    // If the deleted recipe is currently open, close it
    if (currentRecipe?.id === recipeId) {
      setCurrentRecipe(null);
      setShowBuilder(false);
    }

    toast({
      variant: "success",
      title: "Recipe deleted",
      description: "Recipe has been removed"
    });
  };

  const handleCreateNew = () => {
    setCurrentRecipe(null);
    setShowBuilder(true);
  };

  const handleImportRecipe = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;

      try {
        if (file.size > 560_000) throw new Error('Recipe file exceeds size limit');
        const rehydrated = engine.importRecipe(await file.text());

        // Check if recipe already exists
        const existingIndex = savedRecipes.findIndex(r => r.id === rehydrated.id);
        let newRecipes: Recipe[];

        if (existingIndex >= 0) {
          // Update existing
          newRecipes = [...savedRecipes];
          newRecipes[existingIndex] = rehydrated;
        } else {
          // Add new
          newRecipes = [...savedRecipes, rehydrated];
        }

        saveRecipes(newRecipes);
        toast({
          variant: "success",
          title: "Recipe imported",
          description: `Successfully imported "${rehydrated.name}"`
        });
      } catch (error) {
        toast({
          variant: "destructive",
          title: "Import failed",
          description: error instanceof Error ? error.message : "Invalid recipe file"
        });
      }
    };
    input.click();
  };

  const handleOpenRecipe = (recipe: Recipe) => {
    setIsLoadingRecipe(true);
    // Rehydrate tool references before opening
    const rehydrated = engine.rehydrateRecipe(recipe);
    setCurrentRecipe(rehydrated);
    // Small delay to show loading state before the heavy RecipeBuilder mounts
    requestAnimationFrame(() => {
      setShowBuilder(true);
      setIsLoadingRecipe(false);
    });
  };

  const filteredRecipes = savedRecipes.filter(recipe =>
    recipe.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    recipe.description?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const formatIsoDate = (iso: string) => iso?.slice(0, 10);

  // Common button style consistent with TopNavbar
  const navButtonClass = "flex items-center gap-2 px-3 py-2 rounded-xl border border-border bg-background hover:bg-accent hover:border-primary/50 transition-all text-sm font-medium shadow-sm";

  if (isLoadingRecipe) {
    return (
      <div className="h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <Loader className="h-8 w-8 animate-spin text-primary" />
          <p className="text-muted-foreground font-medium">Loading Recipe...</p>
        </div>
      </div>
    );
  }

  if (showBuilder) {
    return (
      <div className="h-[100dvh] lg:h-screen flex flex-col lg:overflow-hidden overflow-y-auto">
        <div className="flex-1 p-4 overflow-hidden">
          <RecipeBuilder
            initialRecipe={currentRecipe || undefined}
            initialInput={sharedInput}
            onSave={handleSaveRecipe}
            onBack={() => setShowBuilder(false)}
            className="h-full"
          />
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen bg-background overflow-auto">
      <header className="sticky top-0 z-50 w-full border-b border-border shadow-sm">
        <div className="absolute inset-0 bg-background backdrop-blur-none  -z-10" />
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between relative">
          <div className="flex items-center gap-4">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold">Recipes</h1>
              <p className="text-xs sm:text-sm text-muted-foreground hidden sm:block">Create and manage multi-step data transformation workflows</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              asChild
              className={navButtonClass}
            >
              <Link href="/">
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                </svg>
                <span className="hidden sm:inline">Home</span>
              </Link>
            </Button>
            <Button
              variant="outline"
              onClick={handleImportRecipe}
              className={navButtonClass}
            >
              <Download className="h-4 w-4" />
              <span className="hidden sm:inline">Import</span>
            </Button>
            <Button
              variant="outline"
              onClick={handleCreateNew}
              className={navButtonClass}
            >
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">Create Recipe</span>
            </Button>
          </div>
        </div>
      </header>

      <div className="container mx-auto p-4 max-w-7xl pt-6">
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Decode &amp; Verify</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-muted-foreground">Open a sample Base64-wrapped gzip file and calculate SHA-256 over the decompressed bytes.</p>
            <Button variant="outline" onClick={() => {
              const recipe = engine.importRecipe(JSON.stringify({
                schemaVersion: 1,
                name: 'Decode & Verify',
                operations: [
                  { toolId: 'gzip-decompress', inputs: { outputMode: 'bytes' } },
                  { toolId: 'sha256' },
                ],
              }));
              setCurrentRecipe(recipe);
              setSharedInput('H4sIAAAAAAAACmP43+AIALwChKUEAAAA');
              setShowBuilder(true);
            }}>Try Decode &amp; Verify</Button>
          </CardContent>
        </Card>

        {/* Search and filters */}
        <Card className="mb-6">
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                <Input
                  placeholder="Search recipes..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Recipe grid */}
        {filteredRecipes.length === 0 ? (
          <Card className="text-center py-12">
            <CardContent>
              <BookOpen className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">No recipes yet</h3>
              <p className="text-muted-foreground mb-4">
                {searchQuery
                  ? "No recipes match your search."
                  : "Add a tool to start a recipe."
                }
              </p>
              {!searchQuery && (
                <Button onClick={handleCreateNew} variant="outline" className="gap-2">
                  <Plus className="h-4 w-4" />
                  Create Your First Recipe
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredRecipes.map((recipe, index) => (
              <div
                key={recipe.id}
                className="animate-fade-in"
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                <Card className="hover:shadow-md transition-shadow group">
                  <CardHeader onClick={() => handleOpenRecipe(recipe)} className="cursor-pointer">
                    <CardTitle className="text-lg group-hover:text-primary transition-colors">
                      {recipe.name}
                    </CardTitle>
                    {recipe.description && (
                      <p className="text-sm text-muted-foreground line-clamp-2">
                        {recipe.description}
                      </p>
                    )}
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center justify-between text-sm text-muted-foreground mb-3">
                      <span>{recipe.operations.length} operations</span>
                      <span>Modified {formatIsoDate(recipe.metadata.modified)}</span>
                    </div>

                    {/* Operation preview */}
                    {recipe.operations.length > 0 && (
                      <div className="space-y-1 mb-4">
                        {recipe.operations.slice(0, 3).map((op) => (
                          <div key={op.id} className="flex items-center gap-2 text-xs">
                            <div className="w-1 h-1 rounded-full bg-primary" />
                            <span className="font-medium">{op.tool.name}</span>
                          </div>
                        ))}
                        {recipe.operations.length > 3 && (
                          <div className="text-xs text-muted-foreground">
                            +{recipe.operations.length - 3} more operations
                          </div>
                        )}
                      </div>
                    )}

                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenRecipe(recipe);
                        }}
                        className="flex-1"
                      >
                        <BookOpen className="h-3 w-3 mr-1" />
                        Open
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          // Export single recipe
                          const json = JSON.stringify(recipe, null, 2);
                          const blob = new Blob([json], { type: 'application/json' });
                          const url = URL.createObjectURL(blob);
                          const a = document.createElement('a');
                          a.href = url;
                          a.download = `${recipe.name.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.json`;
                          a.click();
                          URL.revokeObjectURL(url);
                        }}
                      >
                        <Upload className="h-3 w-3" />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteRecipe(recipe.id);
                        }}
                        className="text-destructive hover:text-destructive"
                      >
                        ×
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </div>
            ))}
          </div>
        )}

        {/* Getting started tips */}
        {savedRecipes.length === 0 && !searchQuery && (
          <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                    <Plus className="h-5 w-5 text-primary" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="font-semibold">Create Recipes</h3>
                    <p className="text-sm text-muted-foreground">
                      Drag tools into the order you want them to run.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                    <BookOpen className="h-5 w-5 text-primary" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="font-semibold">Auto Bake</h3>
                    <p className="text-sm text-muted-foreground">
                      Enable auto-bake to see results in real-time as you type or modify operations.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                    <Download className="h-5 w-5 text-primary" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="font-semibold">Share & Export</h3>
                    <p className="text-sm text-muted-foreground">
                      Export recipes as JSON files to share with others or backup your workflows.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}

// Export with Suspense wrapper for useSearchParams
export default function RecipesPage() {
  return (
    <Suspense fallback={
      <div className="h-screen flex items-center justify-center">
        <Loader className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    }>
      <RecipesPageContent />
    </Suspense>
  );
}
