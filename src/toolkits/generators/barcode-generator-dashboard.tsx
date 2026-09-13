"use client";

import { useState } from 'react';
import {
  Barcode,
  Check,
  Copy,
  Download,
  ShieldCheck,
  AlertCircle,
  Calculator,
  FileCode,
  Layers,
  Activity,
  Sparkles,
  BarChart3,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { copyToClipboardSafely, downloadFile } from '@/lib/export-utils';
import { BarcodeGeneratorData } from './barcode-generator-engine';

interface BarcodeDashboardProps {
  data: BarcodeGeneratorData;
}

export function BarcodeDashboard({ data }: BarcodeDashboardProps) {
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
        title: 'Data URL Copied',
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
    const success = await copyToClipboardSafely(data.terminalArt);
    if (success) {
      setCopiedAscii(true);
      setTimeout(() => setCopiedAscii(false), 2000);
      toast({
        variant: 'success',
        title: 'Terminal Barcode Copied',
        description: 'Monospace UTF-8 barcode art copied to clipboard',
      });
    }
  };

  const handleDownloadSvg = () => {
    try {
      downloadFile(
        data.svgMarkup,
        `barcode-${data.symbology}-${data.displayText.replace(/[^a-zA-Z0-9]/g, '_')}.svg`,
        'image/svg+xml'
      );
      toast({
        variant: 'success',
        title: 'SVG Downloaded',
        description: 'Vector graphic saved to your downloads',
      });
    } catch {
      toast({
        variant: 'destructive',
        title: 'Download Failed',
        description: 'Could not export SVG barcode file',
      });
    }
  };

  const handleDownloadPng = () => {
    try {
      // Create an offscreen image to render SVG to canvas and download PNG
      const img = new Image();
      img.src = data.dataUrl;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = data.modules.widthPx * 2; // High DPI 2x
        canvas.height = data.modules.heightPx * 2;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const pngUrl = canvas.toDataURL('image/png');
          const a = document.createElement('a');
          a.href = pngUrl;
          a.download = `barcode-${data.symbology}-${data.displayText.replace(/[^a-zA-Z0-9]/g, '_')}.png`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          toast({
            variant: 'success',
            title: 'PNG Downloaded',
            description: 'High-resolution raster image saved',
          });
        }
      };
    } catch {
      toast({
        variant: 'destructive',
        title: 'Download Failed',
        description: 'Could not export PNG barcode file',
      });
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Hero Barcode Canvas Card */}
      <Card className="border-border/60 bg-card/60 backdrop-blur-md shadow-sm overflow-hidden">
        <div className="p-6 flex flex-col items-center space-y-5">
          {/* Header Specs & Status */}
          <div className="w-full flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded text-[11px] font-semibold uppercase tracking-wider bg-primary/15 text-primary border border-primary/20">
                {data.symbologyName}
              </span>
              <span className="text-xs text-muted-foreground">{data.standard}</span>
            </div>

            <div className="flex items-center gap-2">
              {data.checkDigit.isValid ? (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Check Digit: {data.checkDigit.computed} (Valid)</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-500/10 text-amber-500 border border-amber-500/20">
                  <AlertCircle className="w-3.5 h-3.5" />
                  <span>Check Mismatch (Expected {data.checkDigit.computed})</span>
                </span>
              )}
            </div>
          </div>

          {/* Barcode Vector Display Container */}
          <div className="w-full p-6 rounded-xl border border-border/80 bg-white flex items-center justify-center shadow-md overflow-x-auto">
            <div
              className="w-full flex items-center justify-center max-w-full [&>svg]:max-w-full [&>svg]:h-auto"
              dangerouslySetInnerHTML={{ __html: data.svgMarkup }}
            />
          </div>

          {/* Action & Export Buttons */}
          <div className="w-full flex items-center justify-between flex-wrap gap-2 pt-1 border-t border-border/40">
            <div className="text-xs font-mono text-muted-foreground">
              Payload: <span className="text-foreground font-semibold">{data.data}</span>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <Button
                variant="outline"
                size="sm"
                onClick={handleDownloadSvg}
                className="h-8 text-xs font-medium"
              >
                <FileCode className="w-3.5 h-3.5 mr-1 text-emerald-500" />
                Download SVG
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleDownloadPng}
                className="h-8 text-xs font-medium"
              >
                <Download className="w-3.5 h-3.5 mr-1 text-primary" />
                Download PNG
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
        {/* Metric 1: Symbology */}
        <Card className="border-border/60 bg-card/40 backdrop-blur-xs">
          <CardHeader className="p-3.5 pb-1">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="text-xs font-medium">Symbology</span>
              <Barcode className="w-4 h-4 text-primary" />
            </div>
          </CardHeader>
          <CardContent className="p-3.5 pt-0">
            <div className="text-lg font-bold tracking-tight text-foreground truncate">
              {data.symbology.toUpperCase()}
            </div>
            <p className="text-[11px] text-muted-foreground mt-0.5 truncate">
              {data.standard}
            </p>
          </CardContent>
        </Card>

        {/* Metric 2: Check Digit */}
        <Card className="border-border/60 bg-card/40 backdrop-blur-xs">
          <CardHeader className="p-3.5 pb-1">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="text-xs font-medium">Check Character</span>
              <Calculator className="w-4 h-4 text-emerald-500" />
            </div>
          </CardHeader>
          <CardContent className="p-3.5 pt-0">
            <div className="text-lg font-bold tracking-tight text-foreground font-mono">
              {data.checkDigit.computed}
            </div>
            <p className="text-[11px] text-muted-foreground mt-0.5 truncate">
              {data.checkDigit.algorithm}
            </p>
          </CardContent>
        </Card>

        {/* Metric 3: Total Modules */}
        <Card className="border-border/60 bg-card/40 backdrop-blur-xs">
          <CardHeader className="p-3.5 pb-1">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="text-xs font-medium">Total Modules</span>
              <Layers className="w-4 h-4 text-amber-500" />
            </div>
          </CardHeader>
          <CardContent className="p-3.5 pt-0">
            <div className="text-lg font-bold tracking-tight text-foreground">
              {data.modules.totalCount} modules
            </div>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              Rendered Width: {data.modules.widthPx} px
            </p>
          </CardContent>
        </Card>

        {/* Metric 4: Bar Density */}
        <Card className="border-border/60 bg-card/40 backdrop-blur-xs">
          <CardHeader className="p-3.5 pb-1">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="text-xs font-medium">Bar Density</span>
              <Activity className="w-4 h-4 text-blue-500" />
            </div>
          </CardHeader>
          <CardContent className="p-3.5 pt-0">
            <div className="text-lg font-bold tracking-tight text-foreground">
              {data.modules.darkRatio}% Dark
            </div>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              {data.modules.darkCount} bars / {data.modules.lightCount} spaces
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Check Digit Mathematical Audit Card */}
      <Card className="border-border/60 bg-card/40 backdrop-blur-xs">
        <CardHeader className="p-4 pb-2">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-sm font-semibold flex items-center gap-1.5">
                <Calculator className="w-4 h-4 text-primary" />
                <span>Check Digit Mathematical Audit</span>
              </CardTitle>
              <CardDescription className="text-xs">
                Algorithm: {data.checkDigit.algorithm}
              </CardDescription>
            </div>
            <span className="px-2.5 py-0.5 rounded text-xs font-mono font-medium bg-muted/60 border border-border/60 text-foreground">
              Formula: {data.checkDigit.formula}
            </span>
          </div>
        </CardHeader>
        <CardContent className="p-4 pt-2">
          <div className="p-3 rounded-lg bg-muted/30 border border-border/50 font-mono text-xs space-y-1.5 text-muted-foreground">
            {data.checkDigit.stepByStep.map((step, idx) => (
              <div key={idx} className="flex items-start gap-2">
                <span className="text-primary font-bold select-none">{idx + 1}.</span>
                <span className="text-foreground/90">{step}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Symbology Architecture Structural Breakdown */}
      <Card className="border-border/60 bg-card/40 backdrop-blur-xs">
        <CardHeader className="p-4 pb-2">
          <CardTitle className="text-sm font-semibold flex items-center gap-1.5">
            <BarChart3 className="w-4 h-4 text-primary" />
            <span>Symbology Architecture Breakdown</span>
          </CardTitle>
          <CardDescription className="text-xs">
            Structural encoding sections and guard boundaries
          </CardDescription>
        </CardHeader>
        <CardContent className="p-4 pt-2">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
            <div className="p-2.5 rounded-lg bg-muted/40 border border-border/50">
              <div className="text-muted-foreground text-[11px]">Start Guard</div>
              <div className="font-semibold text-foreground mt-0.5 truncate" title={data.structure.startGuard}>
                {data.structure.startGuard}
              </div>
            </div>

            <div className="p-2.5 rounded-lg bg-muted/40 border border-border/50">
              <div className="text-muted-foreground text-[11px]">Data Payload</div>
              <div className="font-semibold text-foreground mt-0.5 truncate" title={data.structure.leftData}>
                {data.structure.leftData}
              </div>
            </div>

            <div className="p-2.5 rounded-lg bg-muted/40 border border-border/50">
              <div className="text-muted-foreground text-[11px]">Check Character</div>
              <div className="font-semibold text-foreground mt-0.5 truncate" title={data.structure.checkCharacter}>
                {data.structure.checkCharacter}
              </div>
            </div>

            <div className="p-2.5 rounded-lg bg-muted/40 border border-border/50">
              <div className="text-muted-foreground text-[11px]">Stop Guard</div>
              <div className="font-semibold text-foreground mt-0.5 truncate" title={data.structure.stopGuard}>
                {data.structure.stopGuard}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Terminal UTF-8 Monospace 1D Barcode Preview */}
      <Card className="border-border/60 bg-card/40 backdrop-blur-xs">
        <CardHeader className="p-4 pb-2">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-sm font-semibold flex items-center gap-1.5">
                <Barcode className="w-4 h-4 text-primary" />
                <span>Scan-Ready Terminal 1D Art (UTF-8)</span>
              </CardTitle>
              <CardDescription className="text-xs">
                Monospace representation with centered human-readable text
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
            <pre className="inline-block font-mono text-[10px] sm:text-xs leading-[1.0] text-white select-all">
              {data.terminalArt}
            </pre>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
