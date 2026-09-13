"use client";

import { useState } from 'react';
import {
  KeyRound,
  ShieldCheck,
  Copy,
  Check,
  Eye,
  EyeOff,
  Cpu,
  Layers,
  Clock,
  Download,
  CheckCircle2,
  AlertCircle,
  FileText,
  Sparkles,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { copyToClipboardSafely, downloadFile } from '@/lib/export-utils';
import { useToast } from '@/hooks/use-toast';
import { PasswordGeneratorData } from './password-generator-engine';

interface PasswordGeneratorDashboardProps {
  data: PasswordGeneratorData;
}

export function PasswordGeneratorDashboard({ data }: PasswordGeneratorDashboardProps) {
  const { toast } = useToast();
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [isMasked, setIsMasked] = useState(false);
  const [copiedAll, setCopiedAll] = useState(false);

  const { primary, passwords, totalCount } = data;

  const handleCopy = async (text: string, index: number) => {
    const ok = await copyToClipboardSafely(text);
    if (ok) {
      setCopiedIndex(index);
      toast({
        variant: 'success',
        title: 'Copied',
        description: 'Password copied to clipboard',
      });
      setTimeout(() => setCopiedIndex(null), 2000);
    }
  };

  const handleCopyAll = async () => {
    const allText = passwords.join('\n');
    const ok = await copyToClipboardSafely(allText);
    if (ok) {
      setCopiedAll(true);
      toast({
        variant: 'success',
        title: 'All Copied',
        description: `${passwords.length} passwords copied to clipboard`,
      });
      setTimeout(() => setCopiedAll(false), 2000);
    }
  };

  const handleDownloadAll = () => {
    const allText = passwords.join('\n');
    downloadFile(allText, `passwords-${Date.now()}.txt`, 'text/plain');
    toast({
      variant: 'success',
      title: 'Downloaded',
      description: 'Password batch file downloaded',
    });
  };

  // Grade color badges
  const getGradeBadge = (grade: string) => {
    switch (grade) {
      case 'Fortress':
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold border bg-emerald-500/15 text-emerald-400 border-emerald-500/30">Fortress</span>;
      case 'Very Strong':
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold border bg-teal-500/15 text-teal-400 border-teal-500/30">Very Strong</span>;
      case 'Strong':
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold border bg-sky-500/15 text-sky-400 border-sky-500/30">Strong</span>;
      case 'Moderate':
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold border bg-amber-500/15 text-amber-400 border-amber-500/30">Moderate</span>;
      default:
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold border bg-rose-500/15 text-rose-400 border-rose-500/30">Weak</span>;
    }
  };



  return (
    <div className="space-y-4 animate-fade-in text-card-foreground">
      {/* Hero Password Display */}
      <Card className="border-border/60 bg-gradient-to-br from-card/90 via-card/70 to-card/50 shadow-md backdrop-blur-sm overflow-hidden">
        <CardContent className="p-4 sm:p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
            <div className="flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-primary" />
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {totalCount > 1 ? 'Primary Generated Password' : 'Generated Secure Password'}
              </span>
            </div>
            <div className="flex items-center gap-2">
              {getGradeBadge(primary.strengthGrade)}
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsMasked(!isMasked)}
                className="h-7 px-2 text-xs"
                title={isMasked ? 'Reveal Password' : 'Mask Password'}
              >
                {isMasked ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                <span className="ml-1 hidden sm:inline">{isMasked ? 'Reveal' : 'Mask'}</span>
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleCopy(primary.password, 0)}
                className="h-7 px-2.5 text-xs font-medium"
              >
                {copiedIndex === 0 ? (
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

          {/* Plain Password Display */}
          <div className="p-4 rounded-lg bg-background/80 border border-border/80 min-h-[56px] flex items-center justify-between gap-3">
            <div className="font-mono text-base sm:text-lg lg:text-xl font-bold tracking-wider text-foreground break-all select-all leading-relaxed">
              {isMasked ? '•'.repeat(primary.length) : primary.password}
            </div>
          </div>

          {/* Character Composition Breakdown Summary */}
          <div className="flex flex-wrap items-center gap-3.5 mt-3 pt-2.5 border-t border-border/40 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
              <span>Lowercase: <strong className="text-foreground font-mono font-medium">{primary.composition.lowercaseCount}</strong></span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-sky-400"></span>
              <span>Uppercase: <strong className="text-foreground font-mono font-medium">{primary.composition.uppercaseCount}</strong></span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-amber-400"></span>
              <span>Numbers: <strong className="text-foreground font-mono font-medium">{primary.composition.numbersCount}</strong></span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-purple-400"></span>
              <span>Symbols: <strong className="text-foreground font-mono font-medium">{primary.composition.symbolsCount}</strong></span>
            </span>
            <span className="ml-auto text-[11px] text-muted-foreground font-mono">
              Length: <strong className="text-foreground font-semibold">{primary.length}</strong> chars
            </span>
          </div>
        </CardContent>
      </Card>

      {/* 4 Stat Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card className="border-border/60 bg-card/60 backdrop-blur-sm">
          <CardContent className="p-3 sm:p-4">
            <div className="flex items-center justify-between text-muted-foreground mb-1">
              <span className="text-xs font-medium">Pool Entropy</span>
              <Sparkles className="w-4 h-4 text-primary" />
            </div>
            <div className="text-lg sm:text-xl font-bold font-mono text-foreground">
              {primary.poolEntropyBits} <span className="text-xs font-sans text-muted-foreground">bits</span>
            </div>
            <div className="text-[11px] text-muted-foreground mt-0.5 truncate">
              {primary.shannonEntropyPerChar} bits/char (Shannon)
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/60 bg-card/60 backdrop-blur-sm">
          <CardContent className="p-3 sm:p-4">
            <div className="flex items-center justify-between text-muted-foreground mb-1">
              <span className="text-xs font-medium">Character Pool</span>
              <Layers className="w-4 h-4 text-primary" />
            </div>
            <div className="text-lg sm:text-xl font-bold font-mono text-foreground">
              {primary.poolSize} <span className="text-xs font-sans text-muted-foreground">chars</span>
            </div>
            <div className="text-[11px] text-muted-foreground mt-0.5 truncate">
              {data.options.excludeAmbiguous ? 'Confusing glyphs excluded' : 'Full character alphabet'}
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/60 bg-card/60 backdrop-blur-sm">
          <CardContent className="p-3 sm:p-4">
            <div className="flex items-center justify-between text-muted-foreground mb-1">
              <span className="text-xs font-medium">Password Length</span>
              <FileText className="w-4 h-4 text-primary" />
            </div>
            <div className="text-lg sm:text-xl font-bold font-mono text-foreground">
              {primary.length} <span className="text-xs font-sans text-muted-foreground">chars</span>
            </div>
            <div className="text-[11px] text-muted-foreground mt-0.5 truncate">
              {primary.composition.uniqueCharsCount} unique ({Math.round(primary.composition.uniqueRatio * 100)}%)
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/60 bg-card/60 backdrop-blur-sm">
          <CardContent className="p-3 sm:p-4">
            <div className="flex items-center justify-between text-muted-foreground mb-1">
              <span className="text-xs font-medium">Security Rating</span>
              <ShieldCheck className="w-4 h-4 text-primary" />
            </div>
            <div className="text-lg sm:text-xl font-bold font-mono text-foreground">
              {primary.strengthGrade}
            </div>
            <div className="text-[11px] text-muted-foreground mt-0.5 truncate">
              {primary.poolEntropyBits >= 80 ? 'NIST High Assurance' : 'Standard Web Security'}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Visual Composition Distribution Bar */}
      <Card className="border-border/60 bg-card/60 backdrop-blur-sm">
        <CardHeader className="p-3 sm:p-4 pb-2">
          <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center justify-between">
            <span>Character Composition Breakdown</span>
            <span>{primary.length} Total Characters</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-3 sm:p-4 pt-0">
          {/* Segmented Bar */}
          <div className="w-full h-3 rounded-full bg-muted/60 overflow-hidden flex mb-2.5">
            {primary.composition.lowercaseCount > 0 && (
              <div
                style={{ width: `${primary.composition.lowercasePercent}%` }}
                className="bg-emerald-400 h-full transition-all"
                title={`Lowercase: ${primary.composition.lowercaseCount}`}
              />
            )}
            {primary.composition.uppercaseCount > 0 && (
              <div
                style={{ width: `${primary.composition.uppercasePercent}%` }}
                className="bg-sky-400 h-full transition-all"
                title={`Uppercase: ${primary.composition.uppercaseCount}`}
              />
            )}
            {primary.composition.numbersCount > 0 && (
              <div
                style={{ width: `${primary.composition.numbersPercent}%` }}
                className="bg-amber-400 h-full transition-all"
                title={`Numbers: ${primary.composition.numbersCount}`}
              />
            )}
            {primary.composition.symbolsCount > 0 && (
              <div
                style={{ width: `${primary.composition.symbolsPercent}%` }}
                className="bg-purple-400 h-full transition-all"
                title={`Symbols: ${primary.composition.symbolsCount}`}
              />
            )}
          </div>

          {/* Grid Breakdown Details */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            <div className="p-2 rounded bg-background/50 border border-border/40">
              <div className="flex items-center gap-1.5 text-muted-foreground mb-0.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                <span>Lowercase</span>
              </div>
              <div className="font-mono font-semibold">
                {primary.composition.lowercaseCount} <span className="text-[11px] text-muted-foreground">({primary.composition.lowercasePercent}%)</span>
              </div>
            </div>
            <div className="p-2 rounded bg-background/50 border border-border/40">
              <div className="flex items-center gap-1.5 text-muted-foreground mb-0.5">
                <span className="w-2 h-2 rounded-full bg-sky-400"></span>
                <span>Uppercase</span>
              </div>
              <div className="font-mono font-semibold">
                {primary.composition.uppercaseCount} <span className="text-[11px] text-muted-foreground">({primary.composition.uppercasePercent}%)</span>
              </div>
            </div>
            <div className="p-2 rounded bg-background/50 border border-border/40">
              <div className="flex items-center gap-1.5 text-muted-foreground mb-0.5">
                <span className="w-2 h-2 rounded-full bg-amber-400"></span>
                <span>Numbers</span>
              </div>
              <div className="font-mono font-semibold">
                {primary.composition.numbersCount} <span className="text-[11px] text-muted-foreground">({primary.composition.numbersPercent}%)</span>
              </div>
            </div>
            <div className="p-2 rounded bg-background/50 border border-border/40">
              <div className="flex items-center gap-1.5 text-muted-foreground mb-0.5">
                <span className="w-2 h-2 rounded-full bg-purple-400"></span>
                <span>Symbols</span>
              </div>
              <div className="font-mono font-semibold">
                {primary.composition.symbolsCount} <span className="text-[11px] text-muted-foreground">({primary.composition.symbolsPercent}%)</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Hardware Crack Resistance Matrix */}
      <Card className="border-border/60 bg-card/60 backdrop-blur-sm">
        <CardHeader className="p-3 sm:p-4 pb-2">
          <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
            <Cpu className="w-4 h-4 text-primary" />
            <span>Estimated Hardware Crack Time</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-3 sm:p-4 pt-0">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {primary.crackTimes.map((item, idx) => (
              <div
                key={idx}
                className="p-2.5 rounded-lg bg-background/50 border border-border/60 flex flex-col justify-between"
              >
                <div>
                  <div className="text-xs font-medium text-foreground mb-0.5">{item.tier}</div>
                  <div className="text-[11px] text-muted-foreground font-mono">{item.hashRate}</div>
                </div>
                <div className="mt-2.5 pt-2 border-t border-border/40 flex items-center justify-between">
                  <span className={`text-xs font-mono font-bold ${item.isVulnerable ? 'text-amber-400' : 'text-emerald-400'}`}>
                    {item.timeString}
                  </span>
                  <Clock className="w-3.5 h-3.5 text-muted-foreground" />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Security Checklist Audit */}
      <Card className="border-border/60 bg-card/60 backdrop-blur-sm">
        <CardHeader className="p-3 sm:p-4 pb-2">
          <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-primary" />
            <span>Security Compliance Checklist</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-3 sm:p-4 pt-0">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
            {primary.securityChecks.map((check) => (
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

      {/* Batch Generation Table (when totalCount > 1) */}
      {totalCount > 1 && (
        <Card className="border-border/60 bg-card/60 backdrop-blur-sm">
          <CardHeader className="p-3 sm:p-4 pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-primary" />
                <span>Generated Passwords Batch ({totalCount} items)</span>
              </CardTitle>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleCopyAll}
                  className="h-7 px-2.5 text-xs font-medium"
                >
                  {copiedAll ? (
                    <>
                      <Check className="w-3.5 h-3.5 mr-1 text-emerald-400" />
                      <span>Copied All</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 mr-1" />
                      <span>Copy All</span>
                    </>
                  )}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleDownloadAll}
                  className="h-7 px-2.5 text-xs font-medium"
                >
                  <Download className="w-3.5 h-3.5 mr-1" />
                  <span>Download .txt</span>
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-3 sm:p-4 pt-0">
            <div className="space-y-1.5 pr-1">
              {passwords.map((pw, idx) => (
                <div
                  key={idx}
                  className="p-2 rounded bg-background/50 border border-border/40 flex items-center justify-between gap-3 text-xs font-mono"
                >
                  <div className="flex items-center gap-3 overflow-hidden">
                    <span className="text-muted-foreground text-[11px] w-6 shrink-0">
                      #{idx + 1}
                    </span>
                    <span className="truncate text-foreground font-semibold">
                      {pw}
                    </span>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleCopy(pw, idx + 1)}
                    className="h-6 px-2 text-[11px]"
                  >
                    {copiedIndex === idx + 1 ? (
                      <Check className="w-3 h-3 text-emerald-400" />
                    ) : (
                      <Copy className="w-3 h-3 text-muted-foreground" />
                    )}
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
