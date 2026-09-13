"use client";

import { useState } from 'react';
import {
  Cpu,
  Layers,
  Clock,
  Binary,
  Server,
  HardDrive,
  Copy,
  Check,
  Download,
  Code2
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { copyToClipboardSafely, downloadFile } from '@/lib/export-utils';
import { useToast } from '@/hooks/use-toast';
import { SnowflakeGeneratorData } from './snowflake-generator-engine';

export type { SnowflakeGeneratorData };

interface SnowflakeDashboardProps {
  data: SnowflakeGeneratorData;
}

export function SnowflakeDashboard({ data }: SnowflakeDashboardProps) {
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
    downloadFile(content, `snowflake_${data.epochName.toLowerCase().replace(/\s+/g, '_')}_${data.count}ids.txt`, 'text/plain');
    toast({
      title: 'Downloaded',
      description: `Exported ${data.count} Snowflake IDs.`,
    });
  };

  const decomp = data.primaryDecomposition;

  return (
    <div className="space-y-6 w-full animate-fade-in">
      {/* ============================================================ */}
      {/* 1. HERO SNOWFLAKE INSPECTOR CARD */}
      {/* ============================================================ */}
      <Card className="border-border/50 bg-card/60 backdrop-blur-sm shadow-md overflow-hidden">
        <CardContent className="p-6 space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="p-3.5 rounded-xl bg-primary/10 text-primary border border-primary/20 shrink-0">
                <Cpu className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h2 className="text-xl font-bold tracking-tight text-foreground">
                    Snowflake 64-Bit Distributed ID
                  </h2>
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase tracking-wider bg-primary/15 text-primary border border-primary/30">
                    {data.epochName}
                  </span>
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-secondary text-secondary-foreground border border-border/40">
                    64-bit Int
                  </span>
                </div>
                <p className="text-xs text-muted-foreground">
                  Twitter-style high-performance distributed ID with chronological ordering and zero coordination.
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
                onClick={() => handleCopy(data.primaryId, 'Primary Snowflake ID', 'primary-snowflake')}
                className="h-9 px-4 text-xs gap-1.5 shadow-sm"
              >
                {copiedKey === 'primary-snowflake' ? (
                  <Check className="w-4 h-4 text-emerald-400" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
                <span>Copy Snowflake</span>
              </Button>
            </div>
          </div>

          {/* Primary ID Large Display */}
          <div className="relative p-5 rounded-xl bg-muted/30 border border-border/50 text-center font-mono select-all">
            <div className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-wider text-foreground break-all">
              {data.primaryId}
            </div>
            <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground mt-2">
              <Clock className="w-3.5 h-3.5 text-primary shrink-0" />
              <span>Decoded UTC: {decomp.extractedDateIso}</span>
            </div>
          </div>

          {/* 64-Bit Binary Bitfield Visualization Ribbon */}
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span className="font-semibold uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                <Binary className="w-3.5 h-3.5 text-primary" />
                <span>64-Bit Binary Bitfield Layout</span>
              </span>
              <span className="font-mono text-[11px]">
                Bits 63..0
              </span>
            </div>

            <div className="p-3.5 rounded-lg bg-background/50 border border-border/40 space-y-3">
              {/* Colored Segments Ribbon */}
              <div className="flex items-center gap-1 font-mono text-[11px] sm:text-xs font-semibold overflow-x-auto pb-1">
                {/* Sign bit */}
                <div
                  className="px-2 py-1 rounded bg-slate-500/15 text-slate-400 border border-slate-500/30 whitespace-nowrap"
                  title="Sign Bit [63]: Always 0"
                >
                  <span className="opacity-70 text-[9px] block">Sign</span>
                  {decomp.signBit}
                </div>
                {/* Timestamp 41 bits */}
                <div
                  className="px-2.5 py-1 rounded bg-amber-500/15 text-amber-400 border border-amber-500/30 min-w-0"
                  title={`Timestamp [62..22]: ${decomp.elapsedMs} ms elapsed`}
                >
                  <span className="opacity-70 text-[9px] block truncate">Timestamp (41b)</span>
                  <span className="truncate block font-mono text-[10px] sm:text-xs">
                    {decomp.timestampBits.slice(0, 10)}...{decomp.timestampBits.slice(-6)}
                  </span>
                </div>
                {/* Datacenter 5 bits */}
                <div
                  className="px-2 py-1 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 whitespace-nowrap"
                  title={`Datacenter [21..17]: ID ${decomp.extractedDatacenterId}`}
                >
                  <span className="opacity-70 text-[9px] block">DC (5b)</span>
                  {decomp.datacenterBits}
                </div>
                {/* Worker 5 bits */}
                <div
                  className="px-2 py-1 rounded bg-cyan-500/15 text-cyan-400 border border-cyan-500/30 whitespace-nowrap"
                  title={`Worker [16..12]: ID ${decomp.extractedWorkerId}`}
                >
                  <span className="opacity-70 text-[9px] block">Worker (5b)</span>
                  {decomp.workerBits}
                </div>
                {/* Sequence 12 bits */}
                <div
                  className="px-2 py-1 rounded bg-purple-500/15 text-purple-400 border border-purple-500/30 whitespace-nowrap"
                  title={`Sequence [11..0]: #${decomp.extractedSequence}`}
                >
                  <span className="opacity-70 text-[9px] block">Seq (12b)</span>
                  {decomp.sequenceBits}
                </div>
              </div>

              {/* Bitfield Breakdown Details */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2 border-t border-border/30 text-xs">
                <div className="p-2 rounded bg-muted/20 border border-border/30">
                  <div className="text-[10px] text-muted-foreground uppercase font-medium">Epoch Offset</div>
                  <div className="font-mono font-semibold text-foreground text-xs mt-0.5">
                    {decomp.elapsedMs.toLocaleString()} ms
                  </div>
                </div>
                <div className="p-2 rounded bg-muted/20 border border-border/30">
                  <div className="text-[10px] text-muted-foreground uppercase font-medium">Datacenter ID</div>
                  <div className="font-mono font-semibold text-emerald-400 text-xs mt-0.5">
                    DC #{decomp.extractedDatacenterId} <span className="text-[10px] text-muted-foreground">({decomp.datacenterBits})</span>
                  </div>
                </div>
                <div className="p-2 rounded bg-muted/20 border border-border/30">
                  <div className="text-[10px] text-muted-foreground uppercase font-medium">Worker Node</div>
                  <div className="font-mono font-semibold text-cyan-400 text-xs mt-0.5">
                    Worker #{decomp.extractedWorkerId} <span className="text-[10px] text-muted-foreground">({decomp.workerBits})</span>
                  </div>
                </div>
                <div className="p-2 rounded bg-muted/20 border border-border/30">
                  <div className="text-[10px] text-muted-foreground uppercase font-medium">Sequence Counter</div>
                  <div className="font-mono font-semibold text-purple-400 text-xs mt-0.5">
                    #{decomp.extractedSequence} / 4095
                  </div>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ============================================================ */}
      {/* 2. FOUR QUICK STAT METRIC CARDS */}
      {/* ============================================================ */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card className="border-border/50 bg-card/60 backdrop-blur-sm p-4 space-y-1">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[11px] font-medium uppercase tracking-wider">Extracted Date</span>
            <Clock className="w-3.5 h-3.5 text-primary" />
          </div>
          <div className="text-sm sm:text-base font-bold font-mono text-foreground truncate" title={decomp.extractedDateIso}>
            {decomp.extractedDateIso.split('T')[0]}
          </div>
          <div className="text-[11px] text-muted-foreground font-mono">
            {decomp.extractedDateIso.split('T')[1]?.slice(0, 8)} UTC
          </div>
        </Card>

        <Card className="border-border/50 bg-card/60 backdrop-blur-sm p-4 space-y-1">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[11px] font-medium uppercase tracking-wider">Node Cluster</span>
            <Server className="w-3.5 h-3.5 text-cyan-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-cyan-400">
            {data.datacenterId}:{data.workerId}
          </div>
          <div className="text-[11px] text-muted-foreground">
            DC {data.datacenterId}, Worker {data.workerId}
          </div>
        </Card>

        <Card className="border-border/50 bg-card/60 backdrop-blur-sm p-4 space-y-1">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[11px] font-medium uppercase tracking-wider">Sequence</span>
            <Layers className="w-3.5 h-3.5 text-purple-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-purple-400">
            #{decomp.extractedSequence}
          </div>
          <div className="text-[11px] text-muted-foreground">
            12-bit intra-ms counter
          </div>
        </Card>

        <Card className="border-border/50 bg-card/60 backdrop-blur-sm p-4 space-y-1">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[11px] font-medium uppercase tracking-wider">Peak Rate</span>
            <HardDrive className="w-3.5 h-3.5 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-emerald-400">
            4.19M
          </div>
          <div className="text-[11px] text-muted-foreground">
            IDs / sec / worker node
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
                onClick={() => handleCopy(data.ids.join('\n'), 'All Snowflake IDs', 'batch-all')}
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
                    <span className="text-[10px] text-muted-foreground hidden sm:inline">
                      Seq: #{item.decomposition.extractedSequence}
                    </span>
                  </div>

                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleCopy(item.id, `Snowflake #${item.index}`, `item-${item.id}`)}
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
