"use client";

import { normalizeHexColor } from '@/toolkits/color/utils';
import { defensiveGuidance } from '@/toolkits/security/defensive-guidance';
import { SecurityCheatsheetDashboard } from '@/toolkits/security/security-cheatsheet-dashboard';
import { executeTool } from '@/core/execution';
import { publicInputs } from '@/core/privacy';
import { defaultInputs } from '@/core/input-validation';
import type { ResultCheatsheet, ResultImage, ResultKeyPair, ResultReport, ResultTable } from '@/core/presentation';
import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import Image from 'next/image';

import { Copy, CheckCircle, AlertCircle, Play, RotateCcw, Download, Star, Share2, Plus, Minus, LayoutDashboard, FileText as FileTextIcon } from 'lucide-react';
import { CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { AutoRunSwitch } from '@/components/ui/auto-run-switch';
import { ResizableSplit } from '@/components/ui/resizable-split';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Tool, ToolInput, ToolResult } from '@/types';
import { SidebarToggle } from '@/components/sidebar-toggle';
import { copyToClipboard, cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { useFavorites } from '@/hooks/use-favorites';
import { useAutoRunPreference } from '@/hooks/use-auto-run-preference';
import { useKeyboardShortcuts, toolShortcuts } from '@/hooks/use-keyboard-shortcuts';
import { validateToolInput } from '@/lib/validation';
import { generateShareableLink, shareableSourceField, exportAsMarkdown, copyToClipboardSafely, downloadFile } from '@/lib/export-utils';
import { TextAnalysisDashboard, TextAnalysisData } from '@/toolkits/text/text-analysis-dashboard';
import { PasswordStrengthDashboard, PasswordStrengthData } from '@/toolkits/generators/password-strength-dashboard';
import { UUIDDashboard, UUIDGeneratorData } from '@/toolkits/generators/uuid-dashboard';
import { EntropyDashboard, EntropyData } from '@/toolkits/generators/entropy-dashboard';
import { KeyGeneratorDashboard, KeyGeneratorData } from '@/toolkits/generators/key-generator-dashboard';
import { PasswordGeneratorDashboard } from '@/toolkits/generators/password-generator-dashboard';
import { PasswordGeneratorData } from '@/toolkits/generators/password-generator-engine';
import { SlugGeneratorDashboard, SlugGeneratorData } from '@/toolkits/generators/slug-generator-dashboard';
import { LoremIpsumDashboard, LoremIpsumData } from '@/toolkits/generators/lorem-ipsum-dashboard';
import { TOTPDashboard, TOTPGeneratorData } from '@/toolkits/generators/totp-generator-dashboard';
import { FakeDataDashboard, FakeDataGeneratorData } from '@/toolkits/generators/fake-data-dashboard';
import { CUID2Dashboard, CUID2GeneratorData } from '@/toolkits/generators/cuid2-dashboard';
import { SnowflakeDashboard, SnowflakeGeneratorData } from '@/toolkits/generators/snowflake-dashboard';
import { ApiKeyDashboard, ApiKeyGeneratorData } from '@/toolkits/generators/api-key-dashboard';
import { QRCodeDashboard } from '@/toolkits/generators/qr-generator-dashboard';
import { QRCodeGeneratorData } from '@/toolkits/generators/qr-generator-engine';
import { BarcodeDashboard } from '@/toolkits/generators/barcode-generator-dashboard';
import { BarcodeGeneratorData } from '@/toolkits/generators/barcode-generator-engine';


interface ColorInputProps {
  id: string;
  label: string;
  value: string;
  onChange: (val: string) => void;
  onBlur: () => void;
  colorClassName?: string;
  textClassName?: string;
  disabled?: boolean;
}

function ColorInput({ id, label, value, onChange, onBlur, colorClassName, textClassName, disabled }: ColorInputProps) {
  return (
    <div className="flex items-center gap-3">
      <input
        type="color"
        id={id}
        aria-label={`${label} picker`}
        value={normalizeHexColor(value) ?? '#000000'}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        disabled={disabled}
        className={colorClassName}
      />
      <Input
        type="text"
        aria-label={label}
        value={value.toUpperCase()}
        onChange={(e) => {
          let val = e.target.value;
          if (val.length > 0 && !val.startsWith('#')) val = '#' + val;
          onChange(val);
        }}
        onBlur={onBlur}
        disabled={disabled}
        className={textClassName}
        placeholder="#000000"
        maxLength={9}
      />
    </div>
  );
}

function getEffectiveValidationRules(config: ToolInput): Record<string, unknown> {
  const rules: Record<string, unknown> = { ...(config.validation || {}) };
  if (config.required !== undefined && rules.required === undefined) {
    rules.required = config.required;
  }
  if (config.type === 'number') {
    rules.type = 'number';
  }
  const effectiveMin = config.min ?? config.validation?.min;
  if (effectiveMin !== undefined && rules.min === undefined) {
    rules.min = effectiveMin;
  }
  const effectiveMax = config.max ?? config.validation?.max;
  if (effectiveMax !== undefined && rules.max === undefined) {
    rules.max = effectiveMax;
  }
  if (rules.pattern && typeof rules.pattern === 'string') {
    try {
      rules.pattern = new RegExp(rules.pattern as string);
    } catch {
      delete rules.pattern;
    }
  }
  return rules;
}

interface ToolExecutorProps {
  tool: Tool;
  onResult?: (result: ToolResult) => void;
  onBack?: () => void;
  initialInput?: string;
  initialInputs?: Record<string, unknown>;
  onPrimaryInputChange?: (value: string) => void;
  /** Called when inputs change, for URL persistence */
  onInputsChange?: (inputs: Record<string, unknown>) => void;
}

export function ToolExecutor({ tool, onResult, initialInput = '', initialInputs, onPrimaryInputChange, onInputsChange }: ToolExecutorProps) {
  const [inputs, setInputs] = useState<Record<string, unknown>>({});
  const [rawOutput, setOutput] = useState<string | Uint8Array | null>(null);
  const output = useMemo(() => {
    if (rawOutput === null) return '';
    if (typeof rawOutput === 'string') return rawOutput;
    let binary = '';
    for (let offset = 0; offset < rawOutput.length; offset += 8192) {
      binary += String.fromCharCode(...rawOutput.subarray(offset, offset + 8192));
    }
    return btoa(binary);
  }, [rawOutput]);
  const [outputMetadata, setOutputMetadata] = useState<Record<string, unknown> | undefined>();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string>('');
  const [validationErrors, setValidationErrors] = useState<Record<string, string[]>>({});
  const [fileInputVersion, setFileInputVersion] = useState(0);
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [copySuccess, setCopySuccess] = useState(false);
  const [executionTime, setExecutionTime] = useState<number>(0);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const imageAsset = outputMetadata?.image as ResultImage | undefined;
  const keyPair = outputMetadata?.keyPair as ResultKeyPair | undefined;
  const report = outputMetadata?.report as ResultReport | undefined;
  const table = outputMetadata?.table as ResultTable | undefined;
  const [outputViewMode, setOutputViewMode] = useState<'visual' | 'text'>('visual');
  const { autoRun, setAutoRun, hydrated: autoRunHydrated } = useAutoRunPreference(!tool.manualByDefault);
  const [showProgress, setShowProgress] = useState(false);
  const activeRun = useRef<AbortController | null>(null);
  const autoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const executeSyncRef = useRef<((silent?: boolean) => Promise<void>) | null>(null);
  const validationErrorsRef = useRef<Record<string, string[]>>({});
  const { toast } = useToast();
  const { isFavorite, toggleFavorite, incrementUsage } = useFavorites();
  const isToolFavorite = isFavorite(tool.id);

  const cancelRun = useCallback(() => {
    if (autoTimer.current !== null) clearTimeout(autoTimer.current);
    autoTimer.current = null;
    activeRun.current?.abort();
    activeRun.current = null;
  }, []);

  useEffect(() => {
    if (!isLoading) return;
    const timer = setTimeout(() => setShowProgress(true), 250);
    return () => clearTimeout(timer);
  }, [isLoading]);

  // Identify the primary input name once per tool
  const primaryInputName = useMemo(() => (tool.inputs.find(i => i.type === 'textarea') || tool.inputs[0])?.name, [tool.inputs]);

  // Initialize inputs when tool changes
  useEffect(() => {
    const nextInputs: Record<string, unknown> = {};
    tool.inputs.forEach((input) => {
      // Prefer provided initialInputs for all fields
      if (initialInputs && Object.prototype.hasOwnProperty.call(initialInputs, input.name)) {
        nextInputs[input.name] = (initialInputs as Record<string, unknown>)[input.name];
        return;
      }
      // For the primary input, use initialInput if present
      if (input.name === primaryInputName && initialInput) {
        nextInputs[input.name] = initialInput;
        return;
      }
      // Default
      nextInputs[input.name] = input.defaultValue ?? (input.type === 'checkbox' ? false : input.type === 'file' ? undefined : '');
    });
    setInputs(nextInputs);
    setOutput(null);
    setError('');
    setTouched({}); // Reset touched state on tool change

    // Pre-compute validation with effective rules
    const nextValidation: Record<string, string[]> = {};
    tool.inputs.forEach((config) => {
      const value = nextInputs[config.name];
      const rules = getEffectiveValidationRules(config);
      if (Object.keys(rules).length > 0) {
        const result = validateToolInput(value, rules);
        nextValidation[config.name] = result.valid ? [] : result.errors;
      } else {
        nextValidation[config.name] = [];
      }
    });
    setValidationErrors(nextValidation);
    validationErrorsRef.current = nextValidation;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tool, initialInputs, primaryInputName]); // Removed initialInput to prevent reset on typing

  // Sync initialInput (Magic Bar) to primary input without resetting others
  useEffect(() => {
    if (initialInput && primaryInputName && inputs[primaryInputName] !== initialInput) {
      setInputs(prev => ({
        ...prev,
        [primaryInputName]: initialInput
      }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialInput, primaryInputName]);

  const executeSync = useCallback(async (silent = false) => {
    if (autoTimer.current !== null) clearTimeout(autoTimer.current);
    autoTimer.current = null;
    if (activeRun.current) return;
    const invalid = tool.inputs.some(field => field.required &&
      (inputs[field.name] === undefined || inputs[field.name] === '' || inputs[field.name] === null))
      || Object.values(validationErrorsRef.current).some(errors => errors.length > 0);
    if (invalid) {
      if (!silent) {
        setTouched(Object.fromEntries(tool.inputs.map(field => [field.name, true])));
        setOutput(null);
        setError('Please fix validation errors before running.');
      }
      return;
    }

    const controller = new AbortController();
    activeRun.current = controller;
    setIsLoading(true);
    setShowProgress(false);
    setError('');
    const start = performance.now();
    try {
      const result = await executeTool(tool, inputs, { signal: controller.signal });
      if (controller.signal.aborted) return;
      setExecutionTime(performance.now() - start);
      if (result.success && result.output !== undefined) {
        setOutput(result.output);
        setOutputMetadata(result.metadata);
        if (isToolFavorite) incrementUsage(tool.id);
      } else {
        setOutput(null);
        setOutputMetadata(undefined);
        setError(result.error || 'The tool returned no result.');
      }
      if (!silent) onResult?.(result);
    } finally {
      if (activeRun.current === controller) {
        activeRun.current = null;
        setIsLoading(false);
        setShowProgress(false);
      }
    }
  }, [inputs, tool, onResult, isToolFavorite, incrementUsage]);
  executeSyncRef.current = executeSync;

  useEffect(() => {
    setIsLoading(false);
    setShowProgress(false);
    setError('');
    const missing = tool.inputs.some(field => field.required &&
      (inputs[field.name] === undefined || inputs[field.name] === '' || inputs[field.name] === null));
    if (missing || Object.values(validationErrorsRef.current).some(errors => errors.length > 0)) {
      setOutput(null);
      setOutputMetadata(undefined);
    } else if (autoRunHydrated && autoRun && Object.values(inputs).some(value => value !== undefined && value !== '' && value !== null)) {
      autoTimer.current = setTimeout(() => {
        autoTimer.current = null;
        void executeSyncRef.current?.(true);
      }, tool.heavy ? 450 : 160);
    }
    return cancelRun;
  }, [inputs, autoRun, autoRunHydrated, tool, cancelRun]);

  const handleInputChange = (name: string, value: unknown) => {
    cancelRun();
    const newInputs = {
      ...inputs,
      [name]: value,
    };
    setInputs(newInputs);
    setTouched(prev => ({
      ...prev,
      [name]: true
    }));

    // Notify parent of input change for URL persistence
    onInputsChange?.(newInputs);

    // Run validation using effective rules
    const config = tool.inputs.find(i => i.name === name);
    if (config) {
      const rules = getEffectiveValidationRules(config);
      if (Object.keys(rules).length > 0) {
        const result = validateToolInput(value, rules);
        const nextErrors = result.valid ? [] : result.errors;
        validationErrorsRef.current = {
          ...validationErrorsRef.current,
          [name]: nextErrors,
        };
        setValidationErrors(prev => ({
          ...prev,
          [name]: nextErrors,
        }));
      } else {
        validationErrorsRef.current = {
          ...validationErrorsRef.current,
          [name]: [],
        };
        setValidationErrors(prev => ({
          ...prev,
          [name]: [],
        }));
      }
    }
  };

  const handleCopy = async () => {
    if (keyPair) return;
    if (rawOutput === null) {
      toast({
        variant: "warning",
        title: "Nothing to copy",
        description: "No output available to copy",
      });
      return;
    }

    try {
      await copyToClipboard(output);
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000);

      toast({
        variant: "success",
        title: "Copied to clipboard",
        description: `${output.length} characters copied`,
      });
    } catch (err) {
      console.error('Failed to copy:', err);
      toast({
        variant: "destructive",
        title: "Copy failed",
        description: "Failed to copy to clipboard",
      });
    }
  };

  const handleClear = () => {
    cancelRun();
    setOutput(null);
    setOutputMetadata(undefined);
    const clearedInputs = defaultInputs(tool);
    const errors = Object.fromEntries(tool.inputs.map(field => [
      field.name, validateToolInput(clearedInputs[field.name], getEffectiveValidationRules(field)).errors,
    ]));
    validationErrorsRef.current = errors;
    setValidationErrors(errors);
    setTouched({});
    setFileInputVersion(version => version + 1);
    setInputs(clearedInputs);
    onInputsChange?.(clearedInputs);

    toast({
      variant: "info",
      title: "Input cleared",
      description: "All input fields have been reset",
    });
  };

  const handleDownload = () => {
    if (keyPair) return;
    if (rawOutput === null) {
      toast({
        variant: "warning",
        title: "Nothing to download",
        description: "No output available to download",
      });
      return;
    }

    try {
      // Check if output is an image (data URL)
      if (imageAsset || (outputMetadata?.isImage && output.startsWith('data:'))) {
        // Download image
        const a = document.createElement('a');
        a.href = imageAsset?.dataUrl ?? output;
        const format = output.match(/^data:image\/(png|jpeg|gif|webp);/)?.[1] ?? 'png';
        a.download = imageAsset?.filename ?? `${tool.id}.${format === 'jpeg' ? 'jpg' : format}`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      } else {
        // Download text
        const blob = typeof rawOutput === 'string'
          ? new Blob([rawOutput], { type: 'text/plain;charset=utf-8' })
          : new Blob([new Uint8Array(rawOutput)], { type: 'application/octet-stream' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${tool.name.toLowerCase().replace(/\s+/g, '-')}-output.${typeof rawOutput === 'string' ? 'txt' : 'bin'}`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }

      toast({
        variant: "success",
        title: "Download started",
        description: `${tool.name} output saved as file`,
      });
    } catch {
      toast({
        variant: "destructive",
        title: "Download failed",
        description: "Failed to download output file",
      });
    }
  };

  const handleToggleFavorite = () => {
    toggleFavorite(tool.id);
    const newState = !isToolFavorite;

    toast({
      variant: newState ? "success" : "info",
      title: newState ? "Added to favorites" : "Removed from favorites",
      description: newState ? `${tool.name} saved to favorites` : `${tool.name} removed from favorites`,
    });
  };



  const renderInput = (inputConfig: ToolInput) => {
    const rawValue = inputs[inputConfig.name];
    const value = String(rawValue ?? '');
    const isTouched = touched[inputConfig.name];
    const hasNonEmptyValue = rawValue !== '' && rawValue !== undefined && rawValue !== null;
    const rawErrors = validationErrors[inputConfig.name] || [];
    const errors = (isTouched || hasNonEmptyValue) ? rawErrors : [];

    switch (inputConfig.type) {
      case 'textarea':
        const isMixedInputs = tool.inputs.some(i => i.type !== 'textarea');
        return (
          <div className={cn(
            "w-full rounded-md border border-border bg-muted/40 p-3 flex flex-col",
            isMixedInputs ? "h-auto min-h-[120px]" : "flex-1 min-h-[120px]"
          )}>
            <Textarea
              aria-label={inputConfig.label}
              placeholder={inputConfig.placeholder}
              value={value}
              onChange={(e) => {
                handleInputChange(inputConfig.name, e.target.value);
                if (inputConfig.name === primaryInputName) {
                  onPrimaryInputChange?.(e.target.value);
                }
              }}
              onBlur={() => setTouched(prev => ({ ...prev, [inputConfig.name]: true }))}
              className={cn(
                "w-full bg-transparent border-0 outline-none p-0 overflow-y-auto scrollbar-thin",
                isMixedInputs ? "resize-y h-auto min-h-[120px] max-h-[600px]" : "resize-none h-full flex-1"
              )}
              disabled={false}
              aria-invalid={errors.length > 0}
            />
            {errors.length > 0 && tool.category !== 'parsers' && (
              <div className="mt-2 text-xs text-destructive" role="status" aria-live="polite">
                {errors.map((err, idx) => (
                  <div key={idx}>• {err}</div>
                ))}
              </div>
            )}
          </div>
        );
      case 'number': {
        const step = inputConfig.step ?? 1;
        const minVal = inputConfig.min ?? inputConfig.validation?.min ?? -Infinity;
        const maxVal = inputConfig.max ?? inputConfig.validation?.max ?? Infinity;
        const currentRaw = inputs[inputConfig.name];
        const currentVal = currentRaw === '' || currentRaw === undefined || currentRaw === null
          ? NaN
          : Number(currentRaw);
        const isAtMin = !isNaN(currentVal) && currentVal <= minVal;
        const isAtMax = !isNaN(currentVal) && currentVal >= maxVal;

        return (
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={isAtMin}
                onClick={() => {
                  if (isAtMin) return;
                  const base = isNaN(currentVal) ? (minVal !== -Infinity ? minVal : 0) : currentVal;
                  const newVal = Math.min(maxVal, Math.max(minVal, base - step));
                  handleInputChange(inputConfig.name, newVal);
                }}
                className={cn(
                  "flex items-center justify-center h-10 w-10 shrink-0 rounded-md border border-border/60 bg-muted/50 hover:bg-primary/10 hover:border-primary/50 hover:text-primary active:scale-95 transition-all duration-150 shadow-sm",
                  isAtMin && "opacity-30 cursor-not-allowed pointer-events-none hover:bg-muted/50 hover:border-border/60 hover:text-foreground active:scale-100"
                )}
                title={isAtMin ? (minVal !== -Infinity ? `Minimum limit reached (${minVal})` : "Decrease") : "Decrease"}
              >
                <Minus className="h-4 w-4" />
              </button>
              <Input
                type="number"
                step={step}
                aria-label={inputConfig.label}
                placeholder={inputConfig.placeholder}
                value={String(rawValue ?? '')}
                onChange={(e) => {
                  const val = e.target.value;
                  handleInputChange(inputConfig.name, val === '' ? '' : Number(val));
                }}
                onBlur={() => setTouched(prev => ({ ...prev, [inputConfig.name]: true }))}
                min={minVal !== -Infinity ? minVal : undefined}
                max={maxVal !== Infinity ? maxVal : undefined}
                disabled={false}
                aria-invalid={errors.length > 0}
                className={cn(
                  "text-center [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none transition-colors",
                  errors.length > 0 && "border-destructive focus-visible:ring-destructive/30 text-destructive"
                )}
              />
              <button
                type="button"
                disabled={isAtMax}
                onClick={() => {
                  if (isAtMax) return;
                  const base = isNaN(currentVal) ? (minVal !== -Infinity ? minVal : 0) : currentVal;
                  const newVal = Math.max(minVal, Math.min(maxVal, base + step));
                  handleInputChange(inputConfig.name, newVal);
                }}
                className={cn(
                  "flex items-center justify-center h-10 w-10 shrink-0 rounded-md border border-border/60 bg-muted/50 hover:bg-primary/10 hover:border-primary/50 hover:text-primary active:scale-95 transition-all duration-150 shadow-sm",
                  isAtMax && "opacity-30 cursor-not-allowed pointer-events-none hover:bg-muted/50 hover:border-border/60 hover:text-foreground active:scale-100"
                )}
                title={isAtMax ? (maxVal !== Infinity ? `Maximum limit reached (${maxVal})` : "Increase") : "Increase"}
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
            {errors.length > 0 && tool.category !== 'parsers' && (
              <div className="text-xs text-destructive flex items-center gap-1 font-medium animate-fade-in" role="status" aria-live="polite">
                <span>•</span>
                <span>{errors[0]}</span>
              </div>
            )}
          </div>
        );
      }
      case 'select':
        return (
          <div className="space-y-1">
            <Select
              value={String(rawValue ?? '')}
              onChange={(value) => handleInputChange(inputConfig.name, inputConfig.options?.find(option => String(option.value) === value)?.value ?? value)}
              options={inputConfig.options || []}
              disabled={false}
              aria-invalid={errors.length > 0}
            />
            {errors.length > 0 && tool.category !== 'parsers' && (
              <div className="text-xs text-destructive">
                {errors.map((err, idx) => <div key={idx}>• {err}</div>)}
              </div>
            )}
          </div>
        );
      case 'checkbox':
        return (
          <div className="space-y-1">
            <div className="flex items-center space-x-2">
              <Checkbox
                id={inputConfig.name}
                checked={Boolean(rawValue)}
                onCheckedChange={(checked) => handleInputChange(inputConfig.name, checked === true)}
                onBlur={() => setTouched(prev => ({ ...prev, [inputConfig.name]: true }))}
                disabled={false}
                aria-invalid={errors.length > 0}
              />
              <label htmlFor={inputConfig.name} className="text-sm cursor-pointer select-none">
                {inputConfig.label}
              </label>
            </div>
            {errors.length > 0 && tool.category !== 'parsers' && (
              <div className="text-xs text-destructive">
                {errors.map((err, idx) => <div key={idx}>• {err}</div>)}
              </div>
            )}
          </div>
        );
      case 'file':
        return (
          <div className="space-y-2">
            <input
              key={fileInputVersion}
              type="file"
              id={inputConfig.name}
              accept={inputConfig.accept}
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) {
                  handleInputChange(inputConfig.name, null);
                  return;
                }
                // Check file size if maxSize is specified
                if (inputConfig.maxSize && file.size > inputConfig.maxSize) {
                  toast({
                    variant: "destructive",
                    title: "File too large",
                    description: `Maximum file size is ${(inputConfig.maxSize / 1024 / 1024).toFixed(1)}MB`,
                  });
                  e.target.value = '';
                  return;
                }
                handleInputChange(inputConfig.name, file);
              }}
              onBlur={() => setTouched(prev => ({ ...prev, [inputConfig.name]: true }))}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              disabled={false}
              aria-invalid={errors.length > 0}
            />
            {(() => {
              // Properly type-narrow the file object
              if (rawValue && typeof rawValue === 'object' && 'name' in rawValue && 'size' in rawValue) {
                const fileObj = rawValue as { name: unknown; size: unknown };
                const fileName = typeof fileObj.name === 'string' ? fileObj.name : String(fileObj.name);
                const fileSize = typeof fileObj.size === 'number' ? fileObj.size : Number(fileObj.size);
                return (
                  <div className="text-xs text-muted-foreground">
                    {fileName} ({(fileSize / 1024).toFixed(1)} KB)
                  </div>
                );
              }
              return null;
            })()}
            {errors.length > 0 && (
              <div className="text-xs text-destructive">
                {errors.map((err, idx) => <div key={idx}>• {err}</div>)}
              </div>
            )}
          </div>
        );
      case 'color':
        return (
          <div className="space-y-1">
            <ColorInput
              id={inputConfig.name}
              label={inputConfig.label}
              value={String(rawValue ?? inputConfig.defaultValue ?? '#000000')}
              onChange={(val) => handleInputChange(inputConfig.name, val)}
              onBlur={() => setTouched(prev => ({ ...prev, [inputConfig.name]: true }))}
              disabled={false}
              colorClassName="h-10 w-20 p-1 cursor-pointer rounded-md border border-input bg-background overflow-hidden aspect-video outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ring-offset-background"
              textClassName="min-w-0 flex-1 uppercase font-mono"
            />
            {errors.length > 0 && tool.category !== 'parsers' && (
              <div className="text-xs text-destructive">
                {errors.map((err, idx) => <div key={idx}>• {err}</div>)}
              </div>
            )}
          </div>
        );
      default:
        return (
          <div className="space-y-1">
            <Input
              type={inputConfig.sensitive ? 'password' : 'text'}
              aria-label={inputConfig.label}
              placeholder={inputConfig.placeholder}
              value={String(rawValue ?? '')}
              onChange={(e) => handleInputChange(inputConfig.name, e.target.value)}
              onBlur={() => setTouched(prev => ({ ...prev, [inputConfig.name]: true }))}
              disabled={false}
              aria-invalid={errors.length > 0}
            />
            {errors.length > 0 && (
              <div className="text-xs text-destructive">
                {errors.map((err, idx) => <div key={idx}>• {err}</div>)}
              </div>
            )}
          </div>
        );
    }
  };
  useKeyboardShortcuts([
    {
      key: toolShortcuts.EXECUTE,
      ctrlKey: true,
      description: 'Execute tool',
      action: executeSync,
      scope: 'tool'
    },
    {
      key: toolShortcuts.COPY_OUTPUT,
      ctrlKey: true,
      shiftKey: true,
      description: 'Copy output',
      action: handleCopy,
      scope: 'tool'
    },
    {
      key: toolShortcuts.CLEAR_INPUT,
      ctrlKey: true,
      shiftKey: true,
      description: 'Clear input',
      action: handleClear,
      scope: 'tool'
    },
    {
      key: toolShortcuts.DOWNLOAD,
      ctrlKey: true,
      shiftKey: true,
      description: 'Download output',
      action: handleDownload,
      scope: 'tool'
    },
    {
      key: toolShortcuts.FAVORITE,
      ctrlKey: true,
      description: 'Toggle favorite',
      action: handleToggleFavorite,
      scope: 'tool'
    },
  ]);

  const runControls = (
    <div className="flex items-center gap-2">
      <AutoRunSwitch checked={autoRun} onChange={setAutoRun} label="Automatically run tool" />
      {!autoRun && <Button size="sm" onClick={() => void executeSync()} disabled={isLoading} title="Run (Ctrl+Enter)">
        <Play aria-hidden="true" className="mr-1 h-3.5 w-3.5" />Run
      </Button>}
    </div>
  );

  return (
    <div
      className="flex flex-col h-full bg-background"
    >
      {/* Mobile Navigation Header */}
      <div
        className="lg:hidden bg-card border-b px-4 py-2 flex items-center gap-3 animate-fade-in"
      >
        <SidebarToggle />
        <h2 className="text-lg font-semibold truncate">{tool.name}</h2>
        <div className="ml-auto flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleToggleFavorite}
            className={cn(
              "h-8 w-8 p-0 transition-all duration-200",
              isToolFavorite && "text-warning"
            )}
          >
            <Star className={cn(
              "h-4 w-4 transition-all duration-200",
              isToolFavorite && "fill-current"
            )} />
          </Button>
        </div>
      </div>

      {/* Desktop Header */}
      <div
        className="hidden lg:block px-6 py-3 border-b animate-fade-in bg-card"
      >
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0 flex-1 flex items-center gap-3">
            <SidebarToggle />
            <div className="min-w-0 flex-1">
              <h2 className="text-xl font-bold tracking-tight text-foreground">{tool.name}</h2>
              <p className="text-sm text-muted-foreground mt-0.5">{tool.description}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button
              variant="outline"
              size="sm"
              onClick={handleToggleFavorite}
              className={cn(
                "h-8 text-xs px-3 transition-all duration-200",
                isToolFavorite && "bg-warning/10 border-warning/20 hover:bg-warning/20"
              )}
            >
              <Star className={cn(
                "h-4 w-4 mr-1.5 transition-all duration-200",
                isToolFavorite ? "text-warning fill-current" : "text-muted-foreground"
              )} />
              <span>
                {isToolFavorite ? "Favorited" : "Favorite"}
              </span>
            </Button>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleClear}
                className="h-8 w-8 p-0"
                title="Reset (Ctrl+R)"
              >
                <RotateCcw className="h-4 w-4" />
              </Button>
              {runControls}
            </div>
          </div>
        </div>
      </div>

      {tool.category === 'security' && defensiveGuidance[tool.id] && (
        <details className="shrink-0 border-b border-border bg-card px-4 py-2 text-sm">
          <summary className="cursor-pointer font-medium focus-visible:outline-2 focus-visible:outline-ring">
            Defensive guidance
          </summary>
          <div className="max-w-prose space-y-2 pt-2 text-muted-foreground">
            <p>{defensiveGuidance[tool.id].control}</p>
            <p>{defensiveGuidance[tool.id].check}</p>
            <a href={defensiveGuidance[tool.id].source} target="_blank" rel="noreferrer" className="text-foreground underline underline-offset-2">
              {defensiveGuidance[tool.id].label}
            </a>
          </div>
        </details>
      )}

      {/* Main Content */}
      <div
        className="tool-workspace relative flex-1 overflow-hidden flex flex-col min-h-0"
      >
        <ResizableSplit defaultPercent={50} minPercent={25} maxPercent={75}>
        {/* Input Section */}
        <div
          className="flex-1 px-4 py-3 flex flex-col min-h-0"
        >
          <CardHeader className="p-0 mb-2">
            <div
              className="min-h-[36px] flex flex-wrap items-center justify-between gap-2"
            >
              <div>
                <CardTitle className="text-base font-semibold">Input</CardTitle>
                <CardDescription className="hidden text-xs sm:block">
                  Enter your data to be processed
                </CardDescription>
              </div>
              {/* Mobile Action Buttons */}
              <div className="flex items-center gap-2 lg:hidden">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleClear}
                  aria-label="Reset inputs"
                >
                  <RotateCcw className="h-4 w-4" />
                </Button>
                {runControls}
              </div>
            </div>
          </CardHeader>
          <CardContent className={cn(
            "tool-pane-scroll p-0 flex-1 flex flex-col space-y-3 min-h-0",
            tool.inputs.some(i => i.type !== 'textarea') ? "overflow-y-auto" : "overflow-hidden"
          )}>
            {/* Primary text areas */}
            {tool.inputs.filter(i => i.type === 'textarea').map((inputConfig) => (
              <div
                key={inputConfig.name}
                className={cn(
                  "space-y-1.5 flex-col min-h-0",
                  tool.inputs.some(i => i.type !== 'textarea') ? "flex-none h-auto" : "flex-1 flex"
                )}
              >
                {inputConfig.label && (
                  <div className="text-xs font-medium text-muted-foreground">{inputConfig.label}</div>
                )}
                {renderInput(inputConfig)}
              </div>
            ))}

            {/* Parameters section for non-textarea inputs */}
            {tool.inputs.some(i => i.type !== 'textarea') && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-semibold">Parameters</CardTitle>
                </div>
                <div className="grid min-w-0 grid-cols-1 gap-3">
                  {tool.inputs.filter(i => i.type !== 'textarea').map((inputConfig) => (
                    <div
                      key={inputConfig.name}
                      className="min-w-0 space-y-1.5"
                    >
                      {/* Show label for parameter inputs for clarity */}
                      {inputConfig.label && (
                        <div className="text-xs font-medium text-muted-foreground">{inputConfig.label}</div>
                      )}
                      {renderInput(inputConfig)}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </div>

        {/* Output Section */}
        <div
          className="flex-1 px-4 py-3 flex flex-col min-h-0"
        >
          <CardHeader className="p-0 mb-2">
            <div className="min-h-[36px] flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <CardTitle className="text-base font-semibold">Output</CardTitle>
                    <span role="status" className="w-14 text-xs text-muted-foreground">{showProgress ? 'Running…' : ''}</span>
                  </div>

                </div>

                {/* Visual vs Plain Text Toggle (when visual dashboard metadata is present) */}
                {!report && !imageAsset && Boolean(outputMetadata?.textAnalysis || outputMetadata?.passwordStrength || outputMetadata?.uuidData || outputMetadata?.entropyData || outputMetadata?.keyData || outputMetadata?.passwordData || outputMetadata?.slugData || outputMetadata?.loremData || outputMetadata?.totpData || outputMetadata?.fakeData || outputMetadata?.cuid2Data || outputMetadata?.snowflakeData || outputMetadata?.apiKeyData || outputMetadata?.qrData || outputMetadata?.barcodeData || outputMetadata?.cheatsheet) && output && (
                  <div className="inline-flex items-center p-0.5 rounded-lg bg-muted/80 border border-border/70 text-xs">
                    <button
                      type="button"
                      onClick={() => setOutputViewMode('visual')}
                      className={cn(
                        "flex items-center gap-1.5 px-2.5 py-1 rounded-md font-medium text-xs transition-all",
                        outputViewMode === 'visual'
                          ? "bg-background text-foreground shadow-xs"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      <LayoutDashboard className="w-3.5 h-3.5 text-primary" />
                      <span>Visual</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setOutputViewMode('text')}
                      className={cn(
                        "flex items-center gap-1.5 px-2.5 py-1 rounded-md font-medium text-xs transition-all",
                        outputViewMode === 'text'
                          ? "bg-background text-foreground shadow-xs"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      <FileTextIcon className="w-3.5 h-3.5" />
                      <span>Plain Text</span>
                    </button>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-1.5 flex-wrap relative">
                {!keyPair && rawOutput !== null && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleDownload}
                    aria-label="Download"
                    className="h-7 text-xs px-2.5"
                  >
                    <Download className="h-3.5 w-3.5 mr-1" />
                    <span className="hidden sm:inline">Download</span>
                  </Button>
                )}
                {!keyPair && rawOutput !== null && (
                  <div className="relative inline-block">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setExportMenuOpen(v => !v)}
                      aria-label="Export"
                      aria-expanded={exportMenuOpen}
                      className="h-7 text-xs px-2.5"
                    >
                      <svg className="h-3.5 w-3.5 mr-1" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M12 19V5m0 0l-5 5m5-5l5 5" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                      <span className="hidden sm:inline">Export</span>
                    </Button>
                    {exportMenuOpen && (
                      <div className="absolute mt-2 right-0 z-50 bg-card text-card-foreground border border-border rounded-lg shadow-xl ring-1 ring-black/5 dark:ring-white/10 text-sm min-w-[140px] py-1 backdrop-blur-none">
                        <button className="block w-full text-left px-4 py-2 hover:bg-accent hover:text-accent-foreground transition-colors rounded-sm" onClick={() => {
                          const data = { tool, inputs, result: { success: true, output: rawOutput ?? undefined }, executionTime, timestamp: Date.now() };
                          const md = exportAsMarkdown(data);
                          downloadFile(md, `${tool.id}-result.md`, 'text/markdown');
                          setExportMenuOpen(false);
                          toast({ variant: 'success', title: 'Exported', description: 'Markdown report downloaded' });
                        }}>Markdown</button>
                        <button className="block w-full text-left px-4 py-2 hover:bg-accent hover:text-accent-foreground transition-colors rounded-sm" onClick={() => {
                          const payload = { toolId: tool.id, toolName: tool.name, inputs: publicInputs(tool, inputs), output, metadata: outputMetadata, executionTime, timestamp: Date.now() };
                          downloadFile(JSON.stringify(payload, null, 2), `${tool.id}-result.json`, 'application/json');
                          setExportMenuOpen(false);
                          toast({ variant: 'success', title: 'Exported', description: 'JSON downloaded' });
                        }}>JSON</button>
                        <button className="block w-full text-left px-4 py-2 hover:bg-accent hover:text-accent-foreground transition-colors rounded-sm" onClick={() => {
                          const row = { Output: String(output) };
                          const csv = ['"Output"', `"${String(row.Output).replace(/"/g, '""')}"`].join('\n');
                          downloadFile(csv, `${tool.id}-result.csv`, 'text/csv');
                          setExportMenuOpen(false);
                          toast({ variant: 'success', title: 'Exported', description: 'CSV downloaded' });
                        }}>CSV</button>
                        <button className="block w-full text-left px-4 py-2 hover:bg-accent hover:text-accent-foreground transition-colors rounded-sm" onClick={() => {
                          const text = String(output);
                          downloadFile(text, `${tool.id}-result.txt`, 'text/plain');
                          setExportMenuOpen(false);
                          toast({ variant: 'success', title: 'Exported', description: 'Text file downloaded' });
                        }}>Plain Text</button>
                      </div>
                    )}
                  </div>
                )}
                <Button
                  variant="outline"
                  size="sm"
                  aria-label="Share"
                  onClick={async () => {
                    const field = shareableSourceField(tool);
                    const source = field && inputs[field.name];
                    const includeSource = typeof source === 'string' && source.length > 0 &&
                      window.confirm('Include the input text? Anyone with the link can read it. Include only public text. Cancel copies a settings-only link.');
                    try {
                      const link = generateShareableLink({
                        toolId: tool.id,
                        toolName: tool.name,
                        inputs,
                        timestamp: Date.now(),
                        version: '1',
                      }, includeSource);
                      const ok = await copyToClipboardSafely(link);
                      toast({ variant: ok ? 'success' : 'destructive', title: ok ? 'Link copied' : 'Copy failed', description: ok ? (includeSource ? 'Link includes the input text' : 'Link includes public settings only') : 'Unable to copy link' });
                    } catch (error) {
                      toast({ variant: 'destructive', title: 'Unable to share', description: (error as Error).message });
                    }
                  }}
                  className="h-7 text-xs px-2.5"
                >
                  <Share2 className="h-3.5 w-3.5 mr-1" />
                  <span className="hidden sm:inline">Share</span>
                </Button>
                {!keyPair && <Button
                  variant="outline"
                  size="sm"
                  onClick={handleCopy}
                  aria-label={rawOutput instanceof Uint8Array ? 'Copy Base64' : 'Copy'}
                  disabled={rawOutput === null}
                  className="h-7 text-xs px-2.5"
                >
                  {copySuccess ? (
                    <span className="flex items-center">
                      <CheckCircle className="h-3.5 w-3.5 text-green-500 mr-1" />
                      <span className="hidden sm:inline">Copied!</span>
                    </span>
                  ) : (
                    <span className="flex items-center">
                      <Copy className="h-3.5 w-3.5 mr-1" />
                      <span className="hidden sm:inline">{typeof rawOutput === 'string' ? 'Copy' : 'Copy Base64'}</span>
                    </span>
                  )}
                </Button>}
              </div>
            </div>
          </CardHeader>
          <CardContent className="tool-pane-scroll p-0 flex-1 flex flex-col space-y-3 overflow-hidden min-h-0">
            <div className="space-y-1.5 flex-1 flex flex-col min-h-0">

              <div className="tool-pane-scroll w-full flex-1 min-h-[120px] rounded-md border border-border bg-muted/40 p-3 flex flex-col overflow-hidden">
                <div className="tool-pane-scroll h-full overflow-y-auto scrollbar-thin">
                  {error ? (
                    <div className="flex items-start gap-2 p-3 bg-destructive/10 border border-destructive/20 rounded-md">
                      <AlertCircle className="h-5 w-5 text-destructive mt-0.5 flex-shrink-0" />
                      <div>
                        <div className="font-medium text-destructive">Error</div>
                        <div className="text-sm text-destructive/80">{error}</div>
                      </div>
                    </div>
                  ) : rawOutput === null ? (
                    <p className="text-muted-foreground">No result yet.</p>
                  ) : output.length === 0 && !report ? (
                    <p className="text-muted-foreground">The operation returned an empty result.</p>
                  ) : keyPair ? (
                    <section className="space-y-4">
                      <h3 className="font-semibold">{keyPair.title}</h3>
                      {([
                        { label: 'Public key', filename: keyPair.publicFilename ?? 'public-key.pem', value: keyPair.publicKey },
                        { label: 'Private key', filename: 'private-key.pem', value: keyPair.privateKey },
                      ]).map(({ label, filename, value }) => (
                        <section key={filename} aria-label={label} className="space-y-2 border border-border bg-card p-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <h4 className="font-medium">{label}</h4>
                            <div className="flex gap-2">
                              <Button size="sm" variant="outline" aria-label={`Copy ${label.toLowerCase()}`} onClick={async () => {
                                const ok = await copyToClipboardSafely(value);
                                toast({ title: ok ? 'Key copied' : 'Unable to copy key', variant: ok ? 'success' : 'destructive' });
                              }}>Copy</Button>
                              <Button size="sm" variant="outline" aria-label={`Download ${label.toLowerCase()}`}
                                onClick={() => downloadFile(value, filename, 'application/x-pem-file')}>Download PEM</Button>
                            </div>
                          </div>
                          {filename === 'private-key.pem' && <p className="text-xs text-muted-foreground">Keep this key private. Share only the public key.</p>}
                          <pre className="whitespace-pre-wrap break-all bg-background p-2 font-mono text-xs">{value}</pre>
                        </section>
                      ))}
                    </section>
                  ) : table ? (
                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse text-sm">
                        <caption className="pb-2 text-left font-semibold">{table.title}</caption>
                        <thead className="bg-muted">
                          <tr>{table.columns.map(column => <th key={column} scope="col" className="border border-border px-2 py-1">{column}</th>)}</tr>
                        </thead>
                        <tbody className="font-mono">
                          {table.rows.map((row, index) => (
                            <tr key={index}>{row.map((value, column) => <td key={column} className="border border-border px-2 py-1 text-center">{value}</td>)}</tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : report ? (
                    <section className="space-y-3">
                      <h3 className="font-semibold">{report.title}</h3>
                      {imageAsset && <Image unoptimized src={imageAsset.dataUrl} alt="Processed image" width={512} height={512} className="h-auto max-w-full" />}
                      {report.showOutput && output.length > 0 && (
                        <>
                          {output.length > 100000 && <p className="text-xs text-muted-foreground">Showing the first 100,000 characters. Copy or download for the full result.</p>}
                          <pre className="whitespace-pre-wrap break-all font-mono text-sm">{output.slice(0, 100000)}</pre>
                        </>
                      )}
                      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
                        {report.fields.map(field => <div className="contents" key={field.label}>
                          <dt className="text-muted-foreground">{field.label}</dt>
                          <dd className="min-w-0 break-words">{String(field.value)}</dd>
                        </div>)}
                      </dl>
                    </section>
                  ) : outputMetadata?.textAnalysis && outputViewMode === 'visual' ? (
                    <TextAnalysisDashboard data={outputMetadata.textAnalysis as unknown as TextAnalysisData} />
                  ) : outputMetadata?.passwordStrength && outputViewMode === 'visual' ? (
                    <PasswordStrengthDashboard data={outputMetadata.passwordStrength as unknown as PasswordStrengthData} />
                  ) : outputMetadata?.uuidData && outputViewMode === 'visual' ? (
                    <UUIDDashboard data={outputMetadata.uuidData as unknown as UUIDGeneratorData} />
                  ) : outputMetadata?.entropyData && outputViewMode === 'visual' ? (
                    <EntropyDashboard data={outputMetadata.entropyData as unknown as EntropyData} />
                  ) : outputMetadata?.keyData && outputViewMode === 'visual' ? (
                    <KeyGeneratorDashboard data={outputMetadata.keyData as unknown as KeyGeneratorData} />
                  ) : outputMetadata?.passwordData && outputViewMode === 'visual' ? (
                    <PasswordGeneratorDashboard data={outputMetadata.passwordData as unknown as PasswordGeneratorData} />
                  ) : outputMetadata?.slugData && outputViewMode === 'visual' ? (
                    <SlugGeneratorDashboard data={outputMetadata.slugData as unknown as SlugGeneratorData} />
                  ) : outputMetadata?.loremData && outputViewMode === 'visual' ? (
                    <LoremIpsumDashboard data={outputMetadata.loremData as unknown as LoremIpsumData} />
                  ) : outputMetadata?.totpData && outputViewMode === 'visual' ? (
                    <TOTPDashboard data={outputMetadata.totpData as unknown as TOTPGeneratorData} />
                  ) : outputMetadata?.fakeData && outputViewMode === 'visual' ? (
                    <FakeDataDashboard data={outputMetadata.fakeData as unknown as FakeDataGeneratorData} />
                  ) : outputMetadata?.cuid2Data && outputViewMode === 'visual' ? (
                    <CUID2Dashboard data={outputMetadata.cuid2Data as unknown as CUID2GeneratorData} />
                  ) : outputMetadata?.snowflakeData && outputViewMode === 'visual' ? (
                    <SnowflakeDashboard data={outputMetadata.snowflakeData as unknown as SnowflakeGeneratorData} />
                  ) : outputMetadata?.apiKeyData && outputViewMode === 'visual' ? (
                    <ApiKeyDashboard data={outputMetadata.apiKeyData as unknown as ApiKeyGeneratorData} />
                  ) : outputMetadata?.qrData && outputViewMode === 'visual' ? (
                    <QRCodeDashboard data={outputMetadata.qrData as unknown as QRCodeGeneratorData} />
                  ) : outputMetadata?.barcodeData && outputViewMode === 'visual' ? (
                    <BarcodeDashboard data={outputMetadata.barcodeData as unknown as BarcodeGeneratorData} />
                  ) : outputMetadata?.cheatsheet && outputViewMode === 'visual' ? (
                    <SecurityCheatsheetDashboard data={outputMetadata.cheatsheet as unknown as ResultCheatsheet} />
                  ) : (
                    <div
                      className="whitespace-pre-wrap break-all font-mono text-sm text-foreground"
                    >
                      {Boolean(outputMetadata?.isImage) && output.startsWith('data:') ? (
                        <div className="flex flex-col items-center gap-4">
                          <Image
                            src={output}
                            alt="Decoded image"
                            width={512}
                            height={512}
                            unoptimized
                            className="max-w-full h-auto border border-border rounded-lg shadow-sm"
                            style={{ maxHeight: '400px', width: 'auto', height: 'auto' }}
                          />
                          {Boolean(outputMetadata?.preview) && (
                            <p className="text-sm text-muted-foreground">
                              Content: {String(outputMetadata?.preview)}
                            </p>
                          )}
                        </div>
                      ) : (
                        <>
                          {typeof rawOutput !== 'string' && <p className="text-xs text-muted-foreground">Base64 preview · {rawOutput.byteLength.toLocaleString()} bytes</p>}
                          {output.length > 100000 && <p className="text-xs text-muted-foreground">Showing the first 100,000 characters. Copy or download for the full result.</p>}
                          <pre className="whitespace-pre-wrap break-all">{output.slice(0, 100000)}</pre>
                        </>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

          </CardContent>
        </div>
        </ResizableSplit>
      </div>
    </div>
  );
}
