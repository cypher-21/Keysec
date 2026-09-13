"use client";

import { useState } from 'react';
import {
  Key,
  ShieldCheck,
  Eye,
  EyeOff,
  Lock,
  Copy,
  Check,
  Download,
  Code2,
  Database,
  Layers
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { copyToClipboardSafely, downloadFile } from '@/lib/export-utils';
import { useToast } from '@/hooks/use-toast';
import { ApiKeyGeneratorData } from './api-key-generator-engine';

export type { ApiKeyGeneratorData };

interface ApiKeyDashboardProps {
  data: ApiKeyGeneratorData;
}

export function ApiKeyDashboard({ data }: ApiKeyDashboardProps) {
  const { toast } = useToast();
  const [isRevealed, setIsRevealed] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [codeTab, setCodeTab] = useState<'typescript' | 'python' | 'go' | 'sql'>('typescript');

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
    const content = data.keys.join('\n');
    downloadFile(content, `api_keys_${data.format}_${data.count}keys.txt`, 'text/plain');
    toast({
      title: 'Downloaded',
      description: `Exported ${data.count} API keys.`,
    });
  };

  return (
    <div className="space-y-6 w-full animate-fade-in">
      {/* ============================================================ */}
      {/* 1. HERO API KEY INSPECTOR CARD */}
      {/* ============================================================ */}
      <Card className="border-border/50 bg-card/60 backdrop-blur-sm shadow-md overflow-hidden">
        <CardContent className="p-6 space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="p-3.5 rounded-xl bg-primary/10 text-primary border border-primary/20 shrink-0">
                <Key className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h2 className="text-xl font-bold tracking-tight text-foreground">
                    Production API Key & Token
                  </h2>
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase tracking-wider bg-primary/15 text-primary border border-primary/30">
                    {data.format}
                  </span>
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-secondary text-secondary-foreground border border-border/40">
                    {data.primaryKey.length} chars
                  </span>
                </div>
                <p className="text-xs text-muted-foreground">
                  Zero plaintext storage standard. SHA-256 storage hash computed automatically.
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
                variant="outline"
                size="sm"
                onClick={() => setIsRevealed(!isRevealed)}
                className="h-9 px-3 text-xs gap-1.5 border-border/60"
              >
                {isRevealed ? (
                  <>
                    <EyeOff className="w-3.5 h-3.5" />
                    <span>Hide Key</span>
                  </>
                ) : (
                  <>
                    <Eye className="w-3.5 h-3.5" />
                    <span>Reveal Key</span>
                  </>
                )}
              </Button>
              <Button
                variant="default"
                size="sm"
                onClick={() => handleCopy(data.primaryKey, 'Primary API Key', 'primary-key')}
                className="h-9 px-4 text-xs gap-1.5 shadow-sm"
              >
                {copiedKey === 'primary-key' ? (
                  <Check className="w-4 h-4 text-emerald-400" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
                <span>Copy Token</span>
              </Button>
            </div>
          </div>

          {/* Secret Key Display Bar */}
          <div className="relative p-5 rounded-xl bg-muted/30 border border-border/50 text-center font-mono select-all">
            <div className="text-lg sm:text-xl md:text-2xl font-bold tracking-wider text-foreground break-all">
              {isRevealed ? data.primaryKey : data.primaryMasked}
            </div>
            <div className="flex items-center justify-center gap-2 text-[11px] text-muted-foreground mt-2">
              <Lock className="w-3 h-3 text-primary shrink-0" />
              <span>{isRevealed ? 'Visible: Never transmit or share over unencrypted channels' : 'Masked preview for safe display (SOC-2 / PCI-DSS compliance)'}</span>
            </div>
          </div>

          {/* Database Storage Hash & Header Chips */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {/* SHA-256 Storage Hash */}
            <div className="p-3.5 rounded-lg bg-background/60 border border-border/40 space-y-1.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
                  <Database className="w-3.5 h-3.5 text-primary" />
                  <span>Database SHA-256 Hash</span>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy(data.primaryHash, 'SHA-256 Storage Hash', 'hash')}
                  className="text-muted-foreground hover:text-foreground p-1"
                  title="Copy SHA-256 Hash"
                >
                  {copiedKey === 'hash' ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
              <p className="text-[11px] text-muted-foreground font-mono break-all">
                {data.primaryHash}
              </p>
              <span className="text-[10px] text-emerald-400 font-mono block">
                Index in database column: api_key_hash
              </span>
            </div>

            {/* HTTP Authorization Header */}
            <div className="p-3.5 rounded-lg bg-background/60 border border-border/40 space-y-1.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  <span>HTTP Authorization Header</span>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy(data.primaryBearer, 'Bearer Header', 'bearer')}
                  className="text-muted-foreground hover:text-foreground p-1"
                  title="Copy Bearer Header"
                >
                  {copiedKey === 'bearer' ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
              <p className="text-[11px] text-muted-foreground font-mono break-all">
                Authorization: Bearer {data.primaryMasked}
              </p>
              <span className="text-[10px] text-blue-400 font-mono block">
                cURL: -H &quot;Authorization: Bearer &lt;key&gt;&quot;
              </span>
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
            <span className="text-[11px] font-medium uppercase tracking-wider">Format</span>
            <Layers className="w-3.5 h-3.5 text-primary" />
          </div>
          <div className="text-lg font-bold font-mono text-foreground capitalize">
            {data.format}
          </div>
          <div className="text-[11px] text-muted-foreground font-mono">
            {data.prefix ? `Prefix: ${data.prefix}_` : 'Raw Token'}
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
            <span className="text-[11px] font-medium uppercase tracking-wider">Pool Size</span>
            <Lock className="w-3.5 h-3.5 text-purple-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-purple-400">
            {data.stats.characterPoolSize}
          </div>
          <div className="text-[11px] text-muted-foreground">
            Characters ({data.format === 'hex' ? 'Hex' : 'Base62'})
          </div>
        </Card>

        <Card className="border-border/50 bg-card/60 backdrop-blur-sm p-4 space-y-1">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[11px] font-medium uppercase tracking-wider">Storage Spec</span>
            <Database className="w-3.5 h-3.5 text-blue-400" />
          </div>
          <div className="text-sm sm:text-base font-bold font-mono text-blue-400">
            Zero Plaintext
          </div>
          <div className="text-[11px] text-muted-foreground">
            SHA-256 Digest Index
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
                {data.count} Keys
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
                onClick={() => handleCopy(data.keys.join('\n'), 'All API Keys', 'batch-all')}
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
                      {item.maskedKey}
                    </span>
                    <span className="text-[10px] text-muted-foreground hidden sm:inline">
                      Hash: {item.sha256Hash.slice(0, 12)}...
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleCopy(item.key, `Key #${item.index}`, `item-${item.id}`)}
                      className="h-6 px-2 text-[11px] gap-1 text-muted-foreground hover:text-foreground"
                    >
                      {copiedKey === `item-${item.id}` ? (
                        <Check className="w-3 h-3 text-emerald-400" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                      <span>Copy</span>
                    </Button>
                  </div>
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
