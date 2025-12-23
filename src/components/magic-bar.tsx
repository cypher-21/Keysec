"use client";

import { useState, useEffect, useCallback } from 'react';
import { Sparkles, ArrowRight, Zap, TrendingUp } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Tool } from '@/types';
import { allTools } from '@/core/registry';
import { MagicDetectionEngine, MagicSuggestion, getConfidenceColor as getConfColor } from '@/core/magic-detection';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';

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

  // Auto-detection logic using new MagicDetectionEngine
  const analyzeInput = useCallback((text: string): MagicSuggestion[] => {
    return MagicDetectionEngine.analyze(text, allTools);
  }, []);

  // Debounced analysis
  useEffect(() => {
    if (!input.trim()) {
      setSuggestions([]);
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
    if (confidence >= 0.9) return 'High';
    if (confidence >= 0.7) return 'Medium';
    return 'Low';
  };

  const handleToolSelect = (tool: Tool) => {
    onToolSelect(tool);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.target.value;
    setInput(value);
    onInputChange?.(value);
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
          )}
        </div>

        {/* Suggestions */}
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
                          <div className="flex-shrink-0">
                            <span className={cn(
                              'inline-flex items-center rounded-full px-2 py-1 text-xs font-medium',
                              'bg-secondary text-secondary-foreground',
                              getConfidenceColor(suggestion.confidence)
                            )}>
                              {getConfidenceBadge(suggestion.confidence)}
                            </span>
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="font-medium truncate text-sm lg:text-base">
                              {suggestion.tool.name}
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

        {/* No suggestions */}
        {input && !isAnalyzing && suggestions.length === 0 && (
          <div className="text-center py-4 text-muted-foreground">
            <div className="text-sm">No specific patterns detected</div>
            <div className="text-xs mt-1">
              Try browsing categories or use the search to find tools manually
            </div>
          </div>
        )}

        {/* Quick tips */}
        {!input && (
          <div className="bg-muted/30 rounded-lg p-4 space-y-2">
            <div className="text-sm font-medium">Quick Detection Examples:</div>
            <div className="text-xs text-muted-foreground space-y-1">
              <div>• Base64: SGVsbG8gV29ybGQ=</div>
              <div>• Hex: 48656c6c6f20576f726c64</div>
              <div>• Decimal: 72 101 108 108 111</div>
              <div>• Octal: 110 145 154 154 157</div>
              <div>• URL encoded: Hello%20World</div>
              <div>• HTML entities: &lt;script&gt;</div>
              <div>• Binary: 01001000 01100101</div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}