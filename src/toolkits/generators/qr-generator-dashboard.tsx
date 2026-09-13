"use client";

import { useState } from 'react';
import {
  QrCode,
  ShieldCheck,
  Layers,
  Grid,
  Download,
  Copy,
  Check,
  Activity,
  AlertTriangle,
  FileCode,
  BarChart3,
  Sparkles,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { copyToClipboardSafely, downloadFile } from '@/lib/export-utils';
import { cn } from '@/lib/utils';
import { QRCodeGeneratorData } from './qr-generator-engine';

interface QRCodeDashboardProps {
  data: QRCodeGeneratorData;
}

export function QRCodeDashboard({ data }: QRCodeDashboardProps) {
  const { toast } = useToast();
  const [copiedDataUrl, setCopiedDataUrl] = useState(false);
  const [copiedSvg, setCopiedSvg] = useState(false);
  const [copiedAscii, setCopiedAscii] = useState(false);

  const handleCopyDataUrl = async () => {
    const success = await copyToClipboardSafely(data.dataUrl);
    if (success) {
      setCopiedDataUrl(true);
      setTimeout(() => setCopiedDataUrl(false), 2000);
      toast({
        variant: 'success',
        title: 'PNG Data URL Copied',
        description: 'Base64 image URI copied to clipboard',
      });
    }
  };

  const handleCopySvg = async () => {
    const success = await copyToClipboardSafely(data.svgMarkup);
    if (success) {
      setCopiedSvg(true);
      setTimeout(() => setCopiedSvg(false), 2000);
      toast({
        variant: 'success',
        title: 'SVG Markup Copied',
        description: 'Vector SVG code copied to clipboard',
      });
    }
  };

  const handleCopyAscii = async () => {
    const success = await copyToClipboardSafely(data.asciiArt);
    if (success) {
      setCopiedAscii(true);
      setTimeout(() => setCopiedAscii(false), 2000);
      toast({
        variant: 'success',
        title: 'ASCII QR Art Copied',
        description: 'Scan-ready UTF-8 block art copied to clipboard',
      });
    }
  };

  const handleDownloadPng = () => {
    try {
      const a = document.createElement('a');
      a.href = data.dataUrl;
      a.download = `qrcode-v${data.version}-${data.errorCorrectionLevel}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      toast({
        variant: 'success',
        title: 'PNG Downloaded',
        description: `QR Code (v${data.version}, Level ${data.errorCorrectionLevel}) saved`,
      });
    } catch {
      toast({
        variant: 'destructive',
        title: 'Download Failed',
        description: 'Could not export PNG image file',
      });
    }
  };

  const handleDownloadSvg = () => {
    try {
      downloadFile(
        data.svgMarkup,
        `qrcode-v${data.version}-${data.errorCorrectionLevel}.svg`,
        'image/svg+xml'
      );
      toast({
        variant: 'success',
        title: 'SVG Downloaded',
        description: 'Scalable vector graphic saved to your downloads',
      });
    } catch {
      toast({
        variant: 'destructive',
        title: 'Download Failed',
        description: 'Could not export SVG file',
      });
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Hero QR Card with Side-by-Side Preview and Controls */}
      <Card className="border-border/60 bg-card/60 backdrop-blur-md shadow-sm overflow-hidden">
        <div className="p-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          {/* QR Code Visual Canvas */}
          <div className="md:col-span-5 flex flex-col items-center justify-center">
            <div className="relative group p-4 rounded-xl border border-border/80 bg-background/90 shadow-md flex items-center justify-center max-w-[280px] aspect-square w-full">
              <div
                className="w-full h-full flex items-center justify-center [&>svg]:w-full [&>svg]:h-full [&>svg]:max-w-[240px] [&>svg]:max-h-[240px] [&>svg]:rounded-md"
                dangerouslySetInnerHTML={{ __html: data.svgMarkup }}
              />
            </div>

            {/* Scannability Rating Badge */}
            <div className="mt-3 flex items-center justify-center">
              {data.contrast.isInverted ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-amber-500/10 text-amber-500 border border-amber-500/20">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>Inverted Polarity Warning</span>
                </span>
              ) : data.contrast.isLow ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-destructive/10 text-destructive border border-destructive/20">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>Low Contrast ({data.contrast.contrastRatio}:1)</span>
                </span>
              ) : data.contrast.isOptimal ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Optimal Contrast ({data.contrast.contrastRatio}:1)</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-primary/10 text-primary border border-primary/20">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Acceptable ({data.contrast.contrastRatio}:1)</span>
                </span>
              )}
            </div>
          </div>

          {/* QR Specs & Quick Export Panel */}
          <div className="md:col-span-7 flex flex-col justify-between space-y-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="px-2 py-0.5 rounded text-[11px] font-semibold tracking-wider uppercase bg-primary/15 text-primary border border-primary/20">
                  ISO/IEC 18004 Standard
                </span>
                <span className="text-xs text-muted-foreground">
                  Version {data.version} - {data.matrixSize}x{data.matrixSize}
                </span>
              </div>
              <h3 className="text-lg font-semibold tracking-tight text-foreground truncate">
                {data.text.length > 50 ? `${data.text.substring(0, 50)}...` : data.text}
              </h3>
              <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                Encoded {data.payloadBytes} bytes payload with Reed-Solomon Level {data.errorCorrectionLevel} (~{data.errorCorrectionPercent}% fault recovery).
              </p>
            </div>

            {/* Capacity Utilization Meter */}
            <div className="space-y-1.5 bg-muted/30 p-3 rounded-lg border border-border/50">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground font-medium">Data Capacity Usage</span>
                <span className="font-mono text-foreground font-semibold">
                  {data.payloadBytes} / {data.maxDataCapacityBytes} bytes ({data.capacityUtilizationPct}%)
                </span>
              </div>
              <div className="w-full bg-secondary/50 rounded-full h-2 overflow-hidden">
                <div
                  className={cn(
                    "h-full transition-all duration-300 rounded-full",
                    data.capacityUtilizationPct > 90
                      ? "bg-amber-500"
                      : data.capacityUtilizationPct > 75
                      ? "bg-primary"
                      : "bg-emerald-500"
                  )}
                  style={{ width: `${Math.min(100, data.capacityUtilizationPct)}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                <span>Remaining Headroom:</span>
                <span className="font-mono">
                  {Math.max(0, data.maxDataCapacityBytes - data.payloadBytes)} bytes available
                </span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
              <Button
                variant="outline"
                size="sm"
                onClick={handleDownloadPng}
                className="h-8 text-xs font-medium"
              >
                <Download className="w-3.5 h-3.5 mr-1 text-primary" />
                PNG
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleDownloadSvg}
                className="h-8 text-xs font-medium"
              >
                <FileCode className="w-3.5 h-3.5 mr-1 text-emerald-500" />
                SVG
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleCopySvg}
                className="h-8 text-xs font-medium"
              >
                {copiedSvg ? (
                  <Check className="w-3.5 h-3.5 mr-1 text-emerald-500" />
                ) : (
                  <Copy className="w-3.5 h-3.5 mr-1" />
                )}
                {copiedSvg ? 'Copied' : 'SVG Code'}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleCopyDataUrl}
                className="h-8 text-xs font-medium"
              >
                {copiedDataUrl ? (
                  <Check className="w-3.5 h-3.5 mr-1 text-emerald-500" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5 mr-1" />
                )}
                {copiedDataUrl ? 'Copied' : 'Data URI'}
              </Button>
            </div>
          </div>
        </div>
      </Card>

      {/* 4 Stat Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* Metric 1: Grid Size & Version */}
        <Card className="border-border/60 bg-card/40 backdrop-blur-xs">
          <CardHeader className="p-3.5 pb-1">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="text-xs font-medium">Matrix Version</span>
              <Grid className="w-4 h-4 text-primary" />
            </div>
          </CardHeader>
          <CardContent className="p-3.5 pt-0">
            <div className="text-lg font-bold tracking-tight text-foreground">
              Version {data.version}
            </div>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              {data.matrixSize} x {data.matrixSize} grid ({data.totalModules.toLocaleString()} modules)
            </p>
          </CardContent>
        </Card>

        {/* Metric 2: Error Correction */}
        <Card className="border-border/60 bg-card/40 backdrop-blur-xs">
          <CardHeader className="p-3.5 pb-1">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="text-xs font-medium">Error Correction</span>
              <ShieldCheck className="w-4 h-4 text-emerald-500" />
            </div>
          </CardHeader>
          <CardContent className="p-3.5 pt-0">
            <div className="text-lg font-bold tracking-tight text-foreground">
              Level {data.errorCorrectionLevel}
            </div>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              ~{data.errorCorrectionPercent}% Codeword Recovery
            </p>
          </CardContent>
        </Card>

        {/* Metric 3: Mask Pattern */}
        <Card className="border-border/60 bg-card/40 backdrop-blur-xs">
          <CardHeader className="p-3.5 pb-1">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="text-xs font-medium">Mask Pattern</span>
              <Layers className="w-4 h-4 text-amber-500" />
            </div>
          </CardHeader>
          <CardContent className="p-3.5 pt-0">
            <div className="text-lg font-bold tracking-tight text-foreground">
              Pattern {data.maskPattern}
            </div>
            <p className="text-[11px] font-mono text-muted-foreground mt-0.5 truncate" title={data.maskCondition}>
              {data.maskCondition}
            </p>
          </CardContent>
        </Card>

        {/* Metric 4: Module Density */}
        <Card className="border-border/60 bg-card/40 backdrop-blur-xs">
          <CardHeader className="p-3.5 pb-1">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="text-xs font-medium">Module Density</span>
              <Activity className="w-4 h-4 text-blue-500" />
            </div>
          </CardHeader>
          <CardContent className="p-3.5 pt-0">
            <div className="text-lg font-bold tracking-tight text-foreground">
              {data.darkModuleRatio}% Dark
            </div>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              {data.darkModules.toLocaleString()} dark / {data.lightModules.toLocaleString()} light
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Matrix Architecture & Functional Patterns Card */}
      <Card className="border-border/60 bg-card/40 backdrop-blur-xs">
        <CardHeader className="p-4 pb-2">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-sm font-semibold flex items-center gap-1.5">
                <BarChart3 className="w-4 h-4 text-primary" />
                <span>Matrix Architecture & Modules Breakdown</span>
              </CardTitle>
              <CardDescription className="text-xs">
                ISO/IEC 18004 structural functional patterns vs data capacity
              </CardDescription>
            </div>
            <span className="text-xs font-mono text-muted-foreground">
              Total: {data.totalModules.toLocaleString()} modules
            </span>
          </div>
        </CardHeader>
        <CardContent className="p-4 pt-2">
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-xs">
            <div className="p-2.5 rounded-lg bg-muted/40 border border-border/50">
              <div className="text-muted-foreground text-[11px]">Finder Patterns</div>
              <div className="font-semibold text-foreground mt-0.5">
                {data.functionalPatterns.finderModules} modules
              </div>
              <div className="text-[10px] text-muted-foreground">3 corner 7x7 blocks</div>
            </div>

            <div className="p-2.5 rounded-lg bg-muted/40 border border-border/50">
              <div className="text-muted-foreground text-[11px]">Timing Tracks</div>
              <div className="font-semibold text-foreground mt-0.5">
                {data.functionalPatterns.timingModules} modules
              </div>
              <div className="text-[10px] text-muted-foreground">Row & col 6 alternations</div>
            </div>

            <div className="p-2.5 rounded-lg bg-muted/40 border border-border/50">
              <div className="text-muted-foreground text-[11px]">Alignment Patterns</div>
              <div className="font-semibold text-foreground mt-0.5">
                {data.functionalPatterns.alignmentModules} modules
              </div>
              <div className="text-[10px] text-muted-foreground">Version distortion sync</div>
            </div>

            <div className="p-2.5 rounded-lg bg-muted/40 border border-border/50">
              <div className="text-muted-foreground text-[11px]">Format / Version</div>
              <div className="font-semibold text-foreground mt-0.5">
                {data.functionalPatterns.formatModules + data.functionalPatterns.versionModules} modules
              </div>
              <div className="text-[10px] text-muted-foreground">BCH error-coded metadata</div>
            </div>

            <div className="p-2.5 rounded-lg bg-primary/10 border border-primary/20 col-span-2 sm:col-span-1">
              <div className="text-primary text-[11px] font-medium">Data & ECC Codewords</div>
              <div className="font-semibold text-foreground mt-0.5">
                {data.functionalPatterns.dataAndEccModules} modules
              </div>
              <div className="text-[10px] text-muted-foreground">Payload + Reed-Solomon</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Terminal / Plain-Text ASCII Art Card with Copy */}
      <Card className="border-border/60 bg-card/40 backdrop-blur-xs">
        <CardHeader className="p-4 pb-2">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-sm font-semibold flex items-center gap-1.5">
                <QrCode className="w-4 h-4 text-primary" />
                <span>Scan-Ready Terminal Art (UTF-8)</span>
              </CardTitle>
              <CardDescription className="text-xs">
                Compact half-block rendering directly scannable off screen or terminal
              </CardDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleCopyAscii}
              className="h-7 text-xs px-2.5 font-medium"
            >
              {copiedAscii ? (
                <Check className="w-3.5 h-3.5 mr-1 text-emerald-500" />
              ) : (
                <Copy className="w-3.5 h-3.5 mr-1" />
              )}
              {copiedAscii ? 'Copied' : 'Copy ASCII'}
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-4 pt-2">
          <div className="w-full overflow-x-auto p-4 rounded-lg bg-black/80 border border-border/60 text-center">
            <pre className="inline-block font-mono text-[10px] sm:text-xs leading-[1.0] text-white tracking-widest select-all">
              {data.asciiArt}
            </pre>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
