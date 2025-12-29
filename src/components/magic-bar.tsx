"use client";

import { useState, useEffect, useCallback } from 'react';
import { Sparkles, ArrowRight, Zap, TrendingUp, Layers, Info, ChevronDown } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Tool } from '@/types';
import { allTools } from '@/core/registry';
import {
  MagicDetectionEngine,
  MagicSuggestion,
  getConfidenceColor as getConfColor,
  MagicAnalyzer,
  DetailedAnalysis
} from '@/core/magic-detection';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface MagicBarProps {
  onToolSelect: (tool: Tool) => void;
  onInputChange?: (value: string) => void;
  className?: string;
  initialInput?: string;
}

export function MagicBar({ onToolSelect, onInputChange, className, initialInput = '' }: MagicBarProps) {
  const [input, setInput] = useState(initialInput);
  const [suggestions, setSuggestions] = useState<MagicSuggestion[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [detailedAnalysis, setDetailedAnalysis] = useState<DetailedAnalysis | null>(null);

  // Auto-detection logic using new MagicDetectionEngine
  const analyzeInput = useCallback((text: string): MagicSuggestion[] => {
    return MagicDetectionEngine.analyze(text, allTools);
  }, []);

  // Debounced analysis
  useEffect(() => {
    if (!input.trim()) {
      setSuggestions([]);
      setDetailedAnalysis(null);
      return;
    }

    setIsAnalyzing(true);
    const timeoutId = setTimeout(() => {
      const newSuggestions = analyzeInput(input);
      setSuggestions(newSuggestions);
      setIsAnalyzing(false);
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [input, analyzeInput]);

  const getConfidenceColor = (confidence: number) => {
    return getConfColor(confidence);
  };

  const getConfidenceBadge = (confidence: number) => {
    const percent = Math.round(confidence * 100);
    if (confidence >= 0.9) return `${percent}%`;
    if (confidence >= 0.7) return `${percent}%`;
    return `${percent}%`;
  };

  const handleToolSelect = (tool: Tool) => {
    onToolSelect(tool);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.target.value;
    setInput(value);
    onInputChange?.(value);
    setShowDetails(false);
    setDetailedAnalysis(null);
  };

  const handleWhatIsThis = () => {
    if (!input.trim()) return;
    const analysis = MagicAnalyzer.analyze(input, allTools);
    setDetailedAnalysis(analysis);
    setShowDetails(true);
  };

  return (
    <Card className={cn('w-full', className)}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-primary" />
          Magic Bar
        </CardTitle>
        <CardDescription>
          Paste your data and we&apos;ll suggest the best tools for processing it
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Input Area */}
        <div className="space-y-2">
          <Textarea
            placeholder="Paste your data here to get intelligent suggestions..."
            value={input}
            onChange={handleInputChange}
            className="min-h-[80px] lg:min-h-[100px] font-mono text-sm resize-none"
          />
          {input && (
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <span>{input.length} characters</span>
                {isAnalyzing && (
                  <>
                    <span>•</span>
                    <div className="flex items-center gap-1">
                      <Zap className="h-3 w-3 animate-pulse" />
                      Analyzing...
                    </div>
                  </>
                )}
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleWhatIsThis}
                className="text-xs h-7 px-2"
              >
                <Info className="h-3 w-3 mr-1" />
                What is this?
              </Button>
            </div>
          )}
        </div>

        {/* Detailed Analysis Panel */}
        <AnimatePresence>
          {showDetails && detailedAnalysis && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="bg-muted/50 rounded-lg p-4 space-y-3"
            >
              <div className="flex items-center justify-between">
                <div className="font-medium text-sm flex items-center gap-2">
                  <Info className="h-4 w-4" />
                  Analysis Results
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowDetails(false)}
                  className="h-6 px-2"
                >
                  <ChevronDown className="h-3 w-3" />
                </Button>
              </div>

              {/* Summary */}
              <div className="text-sm text-muted-foreground">
                {detailedAnalysis.summary}
              </div>

              {/* Character Stats */}
              <div className="grid grid-cols-3 gap-2 text-xs">
                <div className="bg-background/50 rounded p-2">
                  <div className="text-muted-foreground">Alphanumeric</div>
                  <div className="font-medium">{detailedAnalysis.characterStats.alphanumeric}%</div>
                </div>
                <div className="bg-background/50 rounded p-2">
                  <div className="text-muted-foreground">Entropy</div>
                  <div className="font-medium">{detailedAnalysis.entropy.shannon.toFixed(2)} bits</div>
                </div>
                <div className="bg-background/50 rounded p-2">
                  <div className="text-muted-foreground">Length</div>
                  <div className="font-medium">{detailedAnalysis.inputLength}</div>
                </div>
              </div>

              {/* Layers */}
              {detailedAnalysis.layers.length > 1 && (
                <div className="space-y-2">
                  <div className="text-xs font-medium flex items-center gap-1">
                    <Layers className="h-3 w-3" />
                    Detected Layers ({detailedAnalysis.layers.length})
                  </div>
                  <div className="space-y-1">
                    {detailedAnalysis.layers.map((layer, i) => (
                      <div key={i} className="flex items-center gap-2 text-xs bg-background/50 rounded px-2 py-1">
                        <span className="text-muted-foreground">L{layer.depth}:</span>
                        <span className="font-medium">{layer.displayName}</span>
                        <span className={cn('ml-auto', getConfidenceColor(layer.confidence))}>
                          {Math.round(layer.confidence * 100)}%
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Suggestions */}
        <TooltipProvider>
          <AnimatePresence>
            {suggestions.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="space-y-3"
              >
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-primary" />
                  <span className="font-medium text-sm">Suggested Tools</span>
                </div>

                <div className="grid gap-2">
                  {suggestions.map((suggestion, index) => (
                    <motion.div
                      key={suggestion.tool.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.1 }}
                      className="group"
                    >
                      <Button
                        variant="outline"
                        className="w-full h-auto p-3 lg:p-4 justify-start hover:bg-accent/50 transition-all duration-200"
                        onClick={() => handleToolSelect(suggestion.tool)}
                      >
                        <div className="flex items-center justify-between w-full">
                          <div className="flex items-center gap-3 text-left min-w-0">
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <div className="flex-shrink-0">
                                  <span className={cn(
                                    'inline-flex items-center rounded-full px-2.5 py-1 text-xs font-bold',
                                    'bg-secondary',
                                    getConfidenceColor(suggestion.confidence)
                                  )}>
                                    {getConfidenceBadge(suggestion.confidence)}
                                  </span>
                                </div>
                              </TooltipTrigger>
                              <TooltipContent side="left" className="max-w-xs">
                                <div className="text-xs space-y-1">
                                  <div className="font-medium">Confidence Score</div>
                                  <div className="text-muted-foreground">
                                    {suggestion.confidenceBreakdown?.explanation ||
                                      `${Math.round(suggestion.confidence * 100)}% match based on pattern analysis`}
                                  </div>
                                  {suggestion.layers && suggestion.layers.length > 1 && (
                                    <div className="pt-1 border-t mt-1">
                                      <span className="flex items-center gap-1">
                                        <Layers className="h-3 w-3" />
                                        {suggestion.layers.length} nested layers
                                      </span>
                                    </div>
                                  )}
                                </div>
                              </TooltipContent>
                            </Tooltip>
                            <div className="min-w-0 flex-1">
                              <div className="font-medium truncate text-sm lg:text-base flex items-center gap-2">
                                {suggestion.tool.name}
                                {suggestion.layers && suggestion.layers.length > 1 && (
                                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                                    <Layers className="h-3 w-3" />
                                    {suggestion.layers.length}
                                  </span>
                                )}
                              </div>
                              <div className="text-xs text-muted-foreground truncate">
                                {suggestion.reason}
                                {suggestion.detectedFormat && (
                                  <span className="hidden sm:inline"> • {suggestion.detectedFormat}</span>
                                )}
                              </div>
                            </div>
                          </div>
                          <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-primary group-hover:translate-x-1 transition-all duration-200 flex-shrink-0" />
                        </div>
                      </Button>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </TooltipProvider>

        {/* No suggestions */}
        {input && !isAnalyzing && suggestions.length === 0 && (
          <div className="text-center py-4 text-muted-foreground">
            <div className="text-sm">No specific patterns detected</div>
            <div className="text-xs mt-1">
              Try browsing categories or use the search to find tools manually
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
