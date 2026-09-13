"use client";

import { useState } from 'react';
import {
  Fingerprint,
  ShieldCheck,
  Copy,
  Check,
  Download,
  Code2,
  Layers,
  Sparkles,
  Cpu
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { copyToClipboardSafely, downloadFile } from '@/lib/export-utils';
import { useToast } from '@/hooks/use-toast';
import { CUID2GeneratorData } from './cuid2-generator-engine';

export type { CUID2GeneratorData };

interface CUID2DashboardProps {
  data: CUID2GeneratorData;
}

export function CUID2Dashboard({ data }: CUID2DashboardProps) {
  const { toast } = useToast();
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [codeTab, setCodeTab] = useState<'typescript' | 'python' | 'go' | 'rust' | 'sql'>('typescript');

  const handleCopy = async (text: string, label: string, key: string) => {
    const success = await copyToClipboardSafely(text);
    if (success) {
      setCopiedKey(key);
      toast({
        title: 'Copied',
        description: `${label} copied to clipboard.`,
      });
      setTimeout(() => setCopiedKey(null), 2000);
    }
  };

  const handleDownloadTxt = () => {
    const content = data.ids.join('\n');
    downloadFile(content, `cuid2_${data.length}ch_${data.count}ids.txt`, 'text/plain');
    toast({
      title: 'Downloaded',
      description: `Exported ${data.count} CUID2 identifiers.`,
    });
  };

  const decomp = data.primaryDecomposition;

  return (
    <div className="space-y-6 w-full animate-fade-in">
      {/* ============================================================ */}
      {/* 1. HERO CUID2 INSPECTOR CARD */}
      {/* ============================================================ */}
      <Card className="border-border/50 bg-card/60 backdrop-blur-sm shadow-md overflow-hidden">
        <CardContent className="p-6 space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="p-3.5 rounded-xl bg-primary/10 text-primary border border-primary/20 shrink-0">
                <Fingerprint className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h2 className="text-xl font-bold tracking-tight text-foreground">
                    CUID2 Collision-Resistant ID
                  </h2>
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase tracking-wider bg-primary/15 text-primary border border-primary/30">
                    RFC / Spec Compliant
                  </span>
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-secondary text-secondary-foreground border border-border/40">
                    {data.length} chars
                  </span>
                </div>
                <p className="text-xs text-muted-foreground">
                  Horizontally scalable, URL-safe, secure identifier designed to replace UUID v4.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {data.count > 1 && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleDownloadTxt}
                  className="h-9 px-3 text-xs gap-1.5 border-border/60"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download .txt</span>
                </Button>
              )}
              <Button
                variant="default"
                size="sm"
                onClick={() => handleCopy(data.primaryId, 'Primary CUID2', 'primary-cuid')}
                className="h-9 px-4 text-xs gap-1.5 shadow-sm"
              >
                {copiedKey === 'primary-cuid' ? (
                  <Check className="w-4 h-4 text-emerald-400" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
                <span>Copy CUID2</span>
              </Button>
            </div>
          </div>

          {/* Primary ID Monospace Hero Display */}
          <div className="relative p-5 rounded-xl bg-muted/30 border border-border/50 text-center font-mono select-all">
            <div className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-wider text-foreground break-all">
              {data.primaryId}
            </div>
          </div>

          {/* Color-Coded Structural Decomposition Bar */}
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span className="font-semibold uppercase tracking-wider text-[11px]">
                Cryptographic Structural Decomposition
              </span>
              <span className="font-mono text-[11px]">
                {data.length} characters total
              </span>
            </div>

            <div className="p-3.5 rounded-lg bg-background/50 border border-border/40 space-y-3">
              {/* Colored Segments Ribbon */}
              <div className="flex items-center gap-1 font-mono text-xs sm:text-sm font-semibold flex-wrap">
                {/* Prefix */}
                <span className="px-2 py-1 rounded bg-blue-500/15 text-blue-400 border border-blue-500/30" title="Letter Prefix (a-z)">
                  {decomp.prefix}
                </span>
                {/* Timestamp */}
                {decomp.timestamp && (
                  <span className="px-2 py-1 rounded bg-amber-500/15 text-amber-400 border border-amber-500/30" title="Base36 Timestamp">
                    {decomp.timestamp}
                  </span>
                )}
                {/* Fingerprint */}
                {decomp.fingerprint && (
                  <span className="px-2 py-1 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30" title="Session / Machine Fingerprint">
                    {decomp.fingerprint}
                  </span>
                )}
                {/* Counter */}
                {decomp.counter && (
                  <span className="px-2 py-1 rounded bg-cyan-500/15 text-cyan-400 border border-cyan-500/30" title="Monotonic Counter">
                    {decomp.counter}
                  </span>
                )}
                {/* Entropy */}
                {decomp.entropy && (
                  <span className="px-2 py-1 rounded bg-purple-500/15 text-purple-400 border border-purple-500/30" title="Cryptographic PRNG Entropy">
                    {decomp.entropy}
                  </span>
                )}
              </div>

              {/* Legend Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-2 border-t border-border/30 text-[11px]">
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-blue-400 shrink-0" />
                  <span className="text-muted-foreground">Prefix (a-z)</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0" />
                  <span className="text-muted-foreground">Base36 Time</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
                  <span className="text-muted-foreground">Node Salt</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-cyan-400 shrink-0" />
                  <span className="text-muted-foreground">Seq Counter</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-purple-400 shrink-0" />
                  <span className="text-muted-foreground">Crypto Noise</span>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ============================================================ */}
      {/* 2. FOUR STAT METRIC CARDS */}
      {/* ============================================================ */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card className="border-border/50 bg-card/60 backdrop-blur-sm p-4 space-y-1">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[11px] font-medium uppercase tracking-wider">Length</span>
            <Layers className="w-3.5 h-3.5 text-primary" />
          </div>
          <div className="text-2xl font-bold font-mono text-foreground">
            {data.length}
          </div>
          <div className="text-[11px] text-muted-foreground">
            Characters (4–32)
          </div>
        </Card>

        <Card className="border-border/50 bg-card/60 backdrop-blur-sm p-4 space-y-1">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[11px] font-medium uppercase tracking-wider">Entropy</span>
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-emerald-400">
            {data.stats.entropyBits}
          </div>
          <div className="text-[11px] text-muted-foreground">
            Shannon bits of entropy
          </div>
        </Card>

        <Card className="border-border/50 bg-card/60 backdrop-blur-sm p-4 space-y-1">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[11px] font-medium uppercase tracking-wider">State Space</span>
            <Sparkles className="w-3.5 h-3.5 text-purple-400" />
          </div>
          <div className="text-base font-bold font-mono text-foreground truncate" title={data.stats.totalCombinations}>
            {data.stats.totalCombinations}
          </div>
          <div className="text-[11px] text-muted-foreground">
            Total combinations
          </div>
        </Card>

        <Card className="border-border/50 bg-card/60 backdrop-blur-sm p-4 space-y-1">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[11px] font-medium uppercase tracking-wider">Collision Horizon</span>
            <Cpu className="w-3.5 h-3.5 text-blue-400" />
          </div>
          <div className="text-base font-bold font-mono text-blue-400 truncate" title={data.stats.collisionHorizon50}>
            {data.stats.collisionHorizon50}
          </div>
          <div className="text-[11px] text-muted-foreground">
            50% collision probability
          </div>
        </Card>
      </div>

      {/* ============================================================ */}
      {/* 3. BATCH RESULTS LIST (WHEN COUNT > 1) */}
      {/* ============================================================ */}
      {data.count > 1 && (
        <Card className="border-border/50 bg-card/60 backdrop-blur-sm overflow-hidden shadow-sm">
          <CardHeader className="p-4 pb-3 border-b border-border/30 flex flex-row items-center justify-between">
            <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
              <span>Generated Batch</span>
              <span className="px-2 py-0.5 rounded-full text-xs font-mono bg-primary/10 text-primary border border-primary/20">
                {data.count} IDs
              </span>
            </CardTitle>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleDownloadTxt}
                className="h-7 px-2.5 text-xs gap-1 border-border/60"
              >
                <Download className="w-3 h-3" />
                <span>Export All</span>
              </Button>
              <Button
                variant="default"
                size="sm"
                onClick={() => handleCopy(data.ids.join('\n'), 'All CUID2 Identifiers', 'batch-all')}
                className="h-7 px-2.5 text-xs gap-1"
              >
                {copiedKey === 'batch-all' ? (
                  <Check className="w-3 h-3 text-emerald-400" />
                ) : (
                  <Copy className="w-3 h-3" />
                )}
                <span>Copy All</span>
              </Button>
            </div>
          </CardHeader>

          <CardContent className="p-0">
            <div className="divide-y divide-border/30 max-h-[360px] overflow-y-auto">
              {data.items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between p-3 px-4 text-xs font-mono hover:bg-muted/20 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-muted-foreground w-6 text-right">
                      {item.index}
                    </span>
                    <span className="font-semibold text-foreground tracking-wide">
                      {item.id}
                    </span>
                  </div>

                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleCopy(item.id, `CUID2 #${item.index}`, `item-${item.id}`)}
                    className="h-6 w-6 p-0 text-muted-foreground hover:text-foreground"
                  >
                    {copiedKey === `item-${item.id}` ? (
                      <Check className="w-3 h-3 text-emerald-400" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* ============================================================ */}
      {/* 4. DEVELOPER CODE INTEGRATION SNIPPETS */}
      {/* ============================================================ */}
      <Card className="border-border/50 bg-card/60 backdrop-blur-sm overflow-hidden shadow-sm">
        <CardHeader className="p-4 pb-3 border-b border-border/30 flex flex-row items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <Code2 className="w-4 h-4 text-primary" />
            <CardTitle className="text-sm font-semibold text-foreground">
              Production Implementation Snippets
            </CardTitle>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <div className="inline-flex p-0.5 rounded-lg bg-muted/50 border border-border/50 text-xs font-mono">
              <button
                type="button"
                onClick={() => setCodeTab('typescript')}
                className={`px-2.5 py-1 rounded transition-all ${
                  codeTab === 'typescript'
                    ? 'bg-primary/15 text-primary border border-primary/30'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                TypeScript
              </button>
              <button
                type="button"
                onClick={() => setCodeTab('python')}
                className={`px-2.5 py-1 rounded transition-all ${
                  codeTab === 'python'
                    ? 'bg-primary/15 text-primary border border-primary/30'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Python
              </button>
              <button
                type="button"
                onClick={() => setCodeTab('go')}
                className={`px-2.5 py-1 rounded transition-all ${
                  codeTab === 'go'
                    ? 'bg-primary/15 text-primary border border-primary/30'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Go
              </button>
              <button
                type="button"
                onClick={() => setCodeTab('rust')}
                className={`px-2.5 py-1 rounded transition-all ${
                  codeTab === 'rust'
                    ? 'bg-primary/15 text-primary border border-primary/30'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Rust
              </button>
              <button
                type="button"
                onClick={() => setCodeTab('sql')}
                className={`px-2.5 py-1 rounded transition-all ${
                  codeTab === 'sql'
                    ? 'bg-primary/15 text-primary border border-primary/30'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                SQL
              </button>
            </div>

            <Button
              variant="default"
              size="sm"
              onClick={() => handleCopy(data.snippets[codeTab], `${codeTab.toUpperCase()} Snippet`, `code-${codeTab}`)}
              className="h-7 px-2.5 text-xs gap-1"
            >
              {copiedKey === `code-${codeTab}` ? (
                <Check className="w-3 h-3 text-emerald-400" />
              ) : (
                <Copy className="w-3 h-3" />
              )}
              <span>Copy</span>
            </Button>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          <pre className="p-4 text-xs font-mono text-muted-foreground bg-muted/20 overflow-x-auto leading-relaxed">
            {data.snippets[codeTab]}
          </pre>
        </CardContent>
      </Card>
    </div>
  );
}
