"use client";

import { useState } from 'react';
import {
  ShieldCheck,
  Key,
  Clock,
  Timer,
  Copy,
  Check,
  Smartphone,
  QrCode,
  Code2,
  ArrowRightLeft,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { copyToClipboardSafely } from '@/lib/export-utils';
import { useToast } from '@/hooks/use-toast';
import { TOTPGeneratorData } from './totp-generator-engine';

export type { TOTPGeneratorData };

interface TOTPDashboardProps {
  data: TOTPGeneratorData;
}

export function TOTPDashboard({ data }: TOTPDashboardProps) {
  const { toast } = useToast();
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [activeSnippetTab, setActiveSnippetTab] = useState<'typescript' | 'python' | 'go'>('typescript');

  const { currentCode, formattedCode, secret, secretBits, options, timing, driftWindows, otpauthUri, snippets } = data;

  const handleCopy = async (text: string, id: string) => {
    const ok = await copyToClipboardSafely(text);
    if (ok) {
      setCopiedId(id);
      toast({
        variant: 'success',
        title: 'Copied',
        description: 'Copied to clipboard',
      });
      setTimeout(() => setCopiedId(null), 2000);
    }
  };

  return (
    <div className="space-y-4 animate-fade-in text-card-foreground">
      {/* Hero Authenticator Card */}
      <Card className="border-border/60 bg-gradient-to-br from-card/90 via-card/70 to-card/50 shadow-md backdrop-blur-sm overflow-hidden">
        <CardContent className="p-4 sm:p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
            <div className="flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-primary" />
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                2FA One-Time Passcode
              </span>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold border bg-primary/10 text-primary border-primary/20">
                {options.issuer}
              </span>
              <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-mono text-muted-foreground border border-border/60 bg-muted/40">
                HMAC-{options.algorithm}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleCopy(currentCode, 'hero')}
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
                    <span>Copy Code</span>
                  </>
                )}
              </Button>
            </div>
          </div>

          {/* Large Spaced Digits Display */}
          <div className="p-4 rounded-lg bg-background/60 border border-border/80 flex flex-col items-center justify-center min-h-[90px] gap-2">
            <span className="text-3xl sm:text-4xl font-bold font-mono text-primary tracking-widest select-all">
              {formattedCode}
            </span>
            <span className="text-[11px] text-muted-foreground font-sans">
              Account: {options.account}
            </span>
          </div>

          {/* Countdown & Cycle Progress Bar */}
          <div className="mt-3.5 space-y-1.5">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="flex items-center gap-1.5 text-muted-foreground text-[11px]">
                <Timer className="w-3.5 h-3.5 text-primary" />
                <span>Cycle Time Remaining</span>
              </span>
              <span className="font-bold text-foreground">
                {timing.secondsRemaining}s / {options.period}s
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-muted/60 overflow-hidden">
              <div
                style={{ width: `${timing.percentRemaining}%` }}
                className={`h-full rounded-full transition-all duration-300 ${
                  timing.secondsRemaining <= 5
                    ? 'bg-rose-500'
                    : timing.secondsRemaining <= 10
                    ? 'bg-amber-400'
                    : 'bg-primary'
                }`}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 4 Stat Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card className="border-border/60 bg-card/60 backdrop-blur-sm">
          <CardContent className="p-3 sm:p-4">
            <div className="flex items-center justify-between text-muted-foreground mb-1">
              <span className="text-xs font-medium">Time Window</span>
              <Timer className="w-4 h-4 text-primary" />
            </div>
            <div className="text-lg sm:text-xl font-bold font-mono text-foreground">
              {timing.secondsRemaining} <span className="text-xs font-sans text-muted-foreground">seconds left</span>
            </div>
            <div className="text-[11px] text-muted-foreground mt-0.5 truncate">
              Interval: {options.period}s cycle
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/60 bg-card/60 backdrop-blur-sm">
          <CardContent className="p-3 sm:p-4">
            <div className="flex items-center justify-between text-muted-foreground mb-1">
              <span className="text-xs font-medium">HMAC Algorithm</span>
              <ShieldCheck className="w-4 h-4 text-primary" />
            </div>
            <div className="text-lg sm:text-xl font-bold font-mono text-foreground truncate">
              {options.algorithm}
            </div>
            <div className="text-[11px] text-muted-foreground mt-0.5 truncate">
              {options.digits} digits output
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/60 bg-card/60 backdrop-blur-sm">
          <CardContent className="p-3 sm:p-4">
            <div className="flex items-center justify-between text-muted-foreground mb-1">
              <span className="text-xs font-medium">Time Counter (T)</span>
              <Clock className="w-4 h-4 text-primary" />
            </div>
            <div className="text-lg sm:text-xl font-bold font-mono text-foreground truncate">
              {timing.currentStep.toLocaleString()}
            </div>
            <div className="text-[11px] text-muted-foreground mt-0.5 truncate">
              Epoch: {timing.epochSeconds}
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/60 bg-card/60 backdrop-blur-sm">
          <CardContent className="p-3 sm:p-4">
            <div className="flex items-center justify-between text-muted-foreground mb-1">
              <span className="text-xs font-medium">Secret Key Strength</span>
              <Key className="w-4 h-4 text-primary" />
            </div>
            <div className="text-lg sm:text-xl font-bold font-mono text-emerald-400">
              {secretBits} <span className="text-xs font-sans text-muted-foreground">bits</span>
            </div>
            <div className="text-[11px] text-muted-foreground mt-0.5 truncate">
              RFC 6238 Base32 Secret
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Adjacent Clock Drift Windows Matrix (T-1, T, T+1) */}
      <Card className="border-border/60 bg-card/60 backdrop-blur-sm">
        <CardHeader className="p-3 sm:p-4 pb-2">
          <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center justify-between">
            <span className="flex items-center gap-2">
              <ArrowRightLeft className="w-4 h-4 text-primary" />
              <span>Clock Skew & Drift Tolerance Windows</span>
            </span>
            <span className="text-[11px] font-normal lowercase">RFC 6238 time drift debugging</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-3 sm:p-4 pt-0">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {driftWindows.map((win) => {
              const isCurrent = win.stepOffset === 0;
              return (
                <div
                  key={win.stepOffset}
                  className={`p-3 rounded-lg border flex flex-col justify-between gap-2 ${
                    isCurrent
                      ? 'bg-primary/5 border-primary/40 shadow-xs'
                      : 'bg-background/50 border-border/60'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className={`text-xs font-medium ${isCurrent ? 'text-primary font-bold' : 'text-muted-foreground'}`}>
                      {win.label}
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleCopy(win.code, `win-${win.stepOffset}`)}
                      className="h-6 px-2 text-[11px]"
                    >
                      {copiedId === `win-${win.stepOffset}` ? (
                        <Check className="w-3 h-3 text-emerald-400" />
                      ) : (
                        <Copy className="w-3 h-3 text-muted-foreground" />
                      )}
                    </Button>
                  </div>
                  <div className="text-xl font-bold font-mono text-foreground text-center py-1 tracking-wider select-all">
                    {win.code}
                  </div>
                  <div className="text-[10px] font-mono text-muted-foreground text-center border-t border-border/40 pt-1">
                    {win.validFrom} – {win.validUntil} UTC
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Authenticator URI & Secret Card */}
      <Card className="border-border/60 bg-card/60 backdrop-blur-sm">
        <CardHeader className="p-3 sm:p-4 pb-2">
          <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
            <QrCode className="w-4 h-4 text-primary" />
            <span>Authenticator URI (`otpauth://`)</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-3 sm:p-4 pt-0 space-y-2.5">
          <div className="p-2.5 rounded-lg bg-background/60 border border-border/70 flex items-center justify-between gap-2">
            <span className="font-mono text-xs text-foreground truncate select-all">
              {otpauthUri}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleCopy(otpauthUri, 'otpauth')}
              className="h-7 px-2.5 text-xs shrink-0"
            >
              {copiedId === 'otpauth' ? (
                <>
                  <Check className="w-3.5 h-3.5 mr-1 text-emerald-400" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 mr-1" />
                  <span>Copy URI</span>
                </>
              )}
            </Button>
          </div>

          <div className="p-2.5 rounded-lg bg-background/50 border border-border/60 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2 overflow-hidden">
              <Key className="w-4 h-4 text-primary shrink-0" />
              <div className="truncate font-mono">
                <span className="text-[11px] text-muted-foreground block font-sans">Secret Key (Base32)</span>
                <span className="text-foreground">{secret}</span>
              </div>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleCopy(secret, 'raw-secret')}
              className="h-6 px-2 text-[11px]"
            >
              {copiedId === 'raw-secret' ? (
                <Check className="w-3 h-3 text-emerald-400" />
              ) : (
                <Copy className="w-3 h-3 text-muted-foreground" />
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Code Integration Snippets */}
      <Card className="border-border/60 bg-card/60 backdrop-blur-sm">
        <CardHeader className="p-3 sm:p-4 pb-2">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
              <Code2 className="w-4 h-4 text-primary" />
              <span>Token Verification Integration Snippets</span>
            </CardTitle>
            <div className="inline-flex items-center p-0.5 rounded-lg bg-muted/80 border border-border/60 text-xs">
              {(['typescript', 'python', 'go'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveSnippetTab(tab)}
                  className={`px-2.5 py-1 rounded font-medium text-xs uppercase transition-all ${
                    activeSnippetTab === tab
                      ? 'bg-background text-foreground shadow-xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-3 sm:p-4 pt-0">
          <div className="relative p-3 rounded-lg bg-background/60 border border-border/80 font-mono text-xs overflow-x-auto">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] text-muted-foreground uppercase">
                {activeSnippetTab === 'typescript' && 'Node.js / TypeScript (`otplib`)'}
                {activeSnippetTab === 'python' && 'Python (`pyotp`)'}
                {activeSnippetTab === 'go' && 'Go (`pquerna/otp`)'}
              </span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleCopy(snippets[activeSnippetTab], `snip-${activeSnippetTab}`)}
                className="h-6 px-2 text-[11px]"
              >
                {copiedId === `snip-${activeSnippetTab}` ? (
                  <>
                    <Check className="w-3 h-3 mr-1 text-emerald-400" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3 mr-1" />
                    <span>Copy Snippet</span>
                  </>
                )}
              </Button>
            </div>
            <pre className="text-foreground text-xs whitespace-pre-wrap break-all max-h-40 overflow-y-auto scrollbar-thin">
              {snippets[activeSnippetTab]}
            </pre>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
