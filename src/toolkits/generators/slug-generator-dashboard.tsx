"use client";

import { useState } from 'react';
import {
  Link2,
  Globe,
  Search,
  FileText,
  Sparkles,
  Copy,
  Check,
  Layers,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { copyToClipboardSafely } from '@/lib/export-utils';
import { useToast } from '@/hooks/use-toast';
import { SlugGeneratorData } from './slug-generator-engine';

export type { SlugGeneratorData };

interface SlugGeneratorDashboardProps {
  data: SlugGeneratorData;
}

export function SlugGeneratorDashboard({ data }: SlugGeneratorDashboardProps) {
  const { toast } = useToast();
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const { primarySlug, metrics, variants, serpPreview, complianceChecks, options } = data;

  const handleCopy = async (text: string, id: string) => {
    const ok = await copyToClipboardSafely(text);
    if (ok) {
      setCopiedId(id);
      toast({
        variant: 'success',
        title: 'Copied',
        description: 'Slug copied to clipboard',
      });
      setTimeout(() => setCopiedId(null), 2000);
    }
  };

  const getSeoBadge = (grade: string) => {
    switch (grade) {
      case 'Optimal':
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold border bg-emerald-500/15 text-emerald-400 border-emerald-500/30">Optimal SEO</span>;
      case 'Good':
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold border bg-sky-500/15 text-sky-400 border-sky-500/30">Good</span>;
      case 'Too Long':
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold border bg-amber-500/15 text-amber-400 border-amber-500/30">Too Long</span>;
      default:
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold border bg-rose-500/15 text-rose-400 border-rose-500/30">Too Short</span>;
    }
  };

  return (
    <div className="space-y-4 animate-fade-in text-card-foreground">
      {/* Hero Slug Card */}
      <Card className="border-border/60 bg-gradient-to-br from-card/90 via-card/70 to-card/50 shadow-md backdrop-blur-sm overflow-hidden">
        <CardContent className="p-4 sm:p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
            <div className="flex items-center gap-2">
              <Link2 className="w-4 h-4 text-primary" />
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Generated URL Slug
              </span>
            </div>
            <div className="flex items-center gap-2">
              {getSeoBadge(metrics.seoGrade)}
              <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-mono text-muted-foreground border border-border/60 bg-muted/40">
                {metrics.charCount} chars
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleCopy(primarySlug, 'hero')}
                className="h-7 px-2.5 text-xs font-medium"
              >
                {copiedId === 'hero' ? (
                  <>
                    <Check className="w-3.5 h-3.5 mr-1 text-emerald-400" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 mr-1" />
                    <span>Copy</span>
                  </>
                )}
              </Button>
            </div>
          </div>

          {/* Large Monospace Slug Display */}
          <div className="p-3.5 rounded-lg bg-background/60 border border-border/80 flex items-center justify-between min-h-[52px] overflow-x-auto">
            <span className="text-base sm:text-lg font-mono font-bold text-primary tracking-tight break-all">
              {primarySlug}
            </span>
          </div>

          <div className="flex items-center justify-between mt-2.5 pt-2 border-t border-border/40 text-[11px] text-muted-foreground">
            <span>Separator: '{options.separator}' | Casing: {options.casing}</span>
            <span>Stop words: {options.removeStopwords ? 'Filtered' : 'Preserved'}</span>
          </div>
        </CardContent>
      </Card>

      {/* Google SERP Snippet Simulator */}
      <Card className="border-border/60 bg-card/60 backdrop-blur-sm">
        <CardHeader className="p-3 sm:p-4 pb-2">
          <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
            <Search className="w-4 h-4 text-primary" />
            <span>Search Engine Result Preview (SERP)</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-3 sm:p-4 pt-0">
          <div className="p-3.5 rounded-lg bg-background/80 border border-border/70 space-y-1.5 font-sans">
            {/* Breadcrumb URL */}
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground truncate">
              <Globe className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
              <span className="truncate">example.com &gt; blog &gt; {primarySlug}</span>
            </div>
            {/* Clickable Title */}
            <div className="text-sm font-medium text-sky-400 hover:underline cursor-pointer truncate flex items-center gap-1">
              <span>{serpPreview.title}</span>
              <ExternalLink className="w-3 h-3 inline-block shrink-0 opacity-70" />
            </div>
            {/* Description Snippet */}
            <div className="text-xs text-muted-foreground leading-relaxed line-clamp-2">
              {serpPreview.description}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 4 Stat Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card className="border-border/60 bg-card/60 backdrop-blur-sm">
          <CardContent className="p-3 sm:p-4">
            <div className="flex items-center justify-between text-muted-foreground mb-1">
              <span className="text-xs font-medium">Slug Length</span>
              <FileText className="w-4 h-4 text-primary" />
            </div>
            <div className="text-lg sm:text-xl font-bold font-mono text-foreground">
              {metrics.charCount} <span className="text-xs font-sans text-muted-foreground">chars</span>
            </div>
            <div className="text-[11px] text-muted-foreground mt-0.5 truncate">
              Optimal: 25–60 characters
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/60 bg-card/60 backdrop-blur-sm">
          <CardContent className="p-3 sm:p-4">
            <div className="flex items-center justify-between text-muted-foreground mb-1">
              <span className="text-xs font-medium">Word Count</span>
              <Layers className="w-4 h-4 text-primary" />
            </div>
            <div className="text-lg sm:text-xl font-bold font-mono text-foreground">
              {metrics.wordCount} <span className="text-xs font-sans text-muted-foreground">words</span>
            </div>
            <div className="text-[11px] text-muted-foreground mt-0.5 truncate">
              Optimal: 3–6 keywords
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/60 bg-card/60 backdrop-blur-sm">
          <CardContent className="p-3 sm:p-4">
            <div className="flex items-center justify-between text-muted-foreground mb-1">
              <span className="text-xs font-medium">SEO Health Score</span>
              <Sparkles className="w-4 h-4 text-primary" />
            </div>
            <div className="text-lg sm:text-xl font-bold font-mono text-foreground">
              {metrics.seoScore} <span className="text-xs font-sans text-muted-foreground">/ 100</span>
            </div>
            <div className="text-[11px] text-muted-foreground mt-0.5 truncate">
              Rating: {metrics.seoGrade}
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/60 bg-card/60 backdrop-blur-sm">
          <CardContent className="p-3 sm:p-4">
            <div className="flex items-center justify-between text-muted-foreground mb-1">
              <span className="text-xs font-medium">RFC 3986 URL Safe</span>
              <ShieldCheck className="w-4 h-4 text-primary" />
            </div>
            <div className="text-lg sm:text-xl font-bold font-mono text-emerald-400">
              100% Valid
            </div>
            <div className="text-[11px] text-muted-foreground mt-0.5 truncate">
              ASCII unreserved set
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Multi-Style Slug Variants Matrix */}
      <Card className="border-border/60 bg-card/60 backdrop-blur-sm">
        <CardHeader className="p-3 sm:p-4 pb-2">
          <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center justify-between">
            <span>Slug Style Variants Matrix</span>
            <span>{variants.length} formats</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-3 sm:p-4 pt-0">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {variants.map((v) => (
              <div
                key={v.id}
                className="p-2.5 rounded-lg bg-background/50 border border-border/60 flex flex-col justify-between gap-2"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-foreground">{v.name}</span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleCopy(v.slug, v.id)}
                      className="h-6 px-2 text-[11px]"
                    >
                      {copiedId === v.id ? (
                        <Check className="w-3 h-3 text-emerald-400" />
                      ) : (
                        <Copy className="w-3 h-3 text-muted-foreground" />
                      )}
                    </Button>
                  </div>
                  <div className="text-[11px] text-muted-foreground mb-1.5">{v.description}</div>
                </div>
                <div className="p-1.5 rounded bg-muted/40 border border-border/40 font-mono text-xs text-foreground truncate select-all">
                  {v.slug}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* SEO Compliance Checklist */}
      <Card className="border-border/60 bg-card/60 backdrop-blur-sm">
        <CardHeader className="p-3 sm:p-4 pb-2">
          <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-primary" />
            <span>SEO & URL Compliance Audit</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-3 sm:p-4 pt-0">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
            {complianceChecks.map((check) => (
              <div
                key={check.id}
                className={`p-2.5 rounded-lg border flex items-start gap-2.5 ${
                  check.passed
                    ? 'bg-emerald-500/5 border-emerald-500/20'
                    : 'bg-amber-500/5 border-amber-500/20'
                }`}
              >
                {check.passed ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                )}
                <div>
                  <div className="font-medium text-foreground">{check.label}</div>
                  <div className="text-[11px] text-muted-foreground mt-0.5">{check.detail}</div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
