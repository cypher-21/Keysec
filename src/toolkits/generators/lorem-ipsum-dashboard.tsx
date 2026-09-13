"use client";

import { useState } from 'react';
import {
  FileText,
  Type,
  AlignLeft,
  Copy,
  Check,
  Clock,
  Download,
  BookOpen,
  Layers,
  Volume2,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { copyToClipboardSafely, downloadFile } from '@/lib/export-utils';
import { useToast } from '@/hooks/use-toast';
import { LoremIpsumData } from './lorem-ipsum-engine';

export type { LoremIpsumData };

interface LoremIpsumDashboardProps {
  data: LoremIpsumData;
}

export function LoremIpsumDashboard({ data }: LoremIpsumDashboardProps) {
  const { toast } = useToast();
  const [copiedFormat, setCopiedFormat] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'plain' | 'html' | 'markdown' | 'json'>(data.options.format || 'plain');

  const { paragraphs, metrics, formats, options } = data;

  const currentContent = formats[activeTab] || formats.plain;

  const handleCopy = async (text: string, formatName: string) => {
    const ok = await copyToClipboardSafely(text);
    if (ok) {
      setCopiedFormat(formatName);
      toast({
        variant: 'success',
        title: 'Copied',
        description: `${formatName.toUpperCase()} text copied to clipboard`,
      });
      setTimeout(() => setCopiedFormat(null), 2000);
    }
  };

  const handleDownloadTxt = () => {
    downloadFile(formats.plain, `lorem-ipsum-${Date.now()}.txt`, 'text/plain');
    toast({
      variant: 'success',
      title: 'Downloaded',
      description: 'Text file downloaded',
    });
  };

  const handleDownloadHtml = () => {
    downloadFile(formats.html, `lorem-ipsum-${Date.now()}.html`, 'text/html');
    toast({
      variant: 'success',
      title: 'Downloaded',
      description: 'HTML file downloaded',
    });
  };

  return (
    <div className="space-y-4 animate-fade-in text-card-foreground">
      {/* Hero Reader & Formatter Card */}
      <Card className="border-border/60 bg-gradient-to-br from-card/90 via-card/70 to-card/50 shadow-md backdrop-blur-sm overflow-hidden">
        <CardHeader className="p-4 sm:p-5 pb-3 border-b border-border/40">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-primary" />
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Generated Typography Reader ({metrics.paragraphs} {metrics.paragraphs === 1 ? 'Paragraph' : 'Paragraphs'})
              </span>
            </div>

            {/* Format Tabs & Action Buttons */}
            <div className="flex items-center gap-2 flex-wrap">
              <div className="inline-flex items-center p-0.5 rounded-lg bg-muted/80 border border-border/60 text-xs">
                {(['plain', 'html', 'markdown', 'json'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setActiveTab(tab)}
                    className={`px-2.5 py-1 rounded font-medium text-xs uppercase transition-all ${
                      activeTab === tab
                        ? 'bg-background text-foreground shadow-xs'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>

              <Button
                variant="outline"
                size="sm"
                onClick={() => handleCopy(currentContent, activeTab)}
                className="h-7 px-2.5 text-xs font-medium"
              >
                {copiedFormat === activeTab ? (
                  <>
                    <Check className="w-3.5 h-3.5 mr-1 text-emerald-400" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 mr-1" />
                    <span>Copy {activeTab.toUpperCase()}</span>
                  </>
                )}
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={activeTab === 'html' ? handleDownloadHtml : handleDownloadTxt}
                className="h-7 px-2.5 text-xs font-medium"
              >
                <Download className="w-3.5 h-3.5 mr-1" />
                <span>{activeTab === 'html' ? '.html' : '.txt'}</span>
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-4 sm:p-5">
          {/* Reader Display */}
          {activeTab === 'plain' || activeTab === 'markdown' ? (
            <div className="p-4 rounded-lg bg-background/60 border border-border/70 max-h-72 overflow-y-auto space-y-3 font-serif text-sm sm:text-base leading-relaxed text-foreground scrollbar-thin">
              {paragraphs.map((para, idx) => (
                <p key={idx} className="indent-4 first:indent-0">
                  {para}
                </p>
              ))}
            </div>
          ) : (
            /* Syntax Code View for HTML / JSON */
            <div className="relative p-3.5 rounded-lg bg-background/60 border border-border/80 font-mono text-xs max-h-72 overflow-y-auto scrollbar-thin">
              <pre className="text-foreground whitespace-pre-wrap break-all">
                {currentContent}
              </pre>
            </div>
          )}

          <div className="flex items-center justify-between mt-3 pt-2 border-t border-border/40 text-[11px] text-muted-foreground">
            <span>Unit Mode: {options.unit} ({options.count})</span>
            <span>Canonical Start: {options.startWithLorem ? 'Enabled' : 'Randomized'}</span>
          </div>
        </CardContent>
      </Card>

      {/* 4 Stat Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card className="border-border/60 bg-card/60 backdrop-blur-sm">
          <CardContent className="p-3 sm:p-4">
            <div className="flex items-center justify-between text-muted-foreground mb-1">
              <span className="text-xs font-medium">Total Words</span>
              <BookOpen className="w-4 h-4 text-primary" />
            </div>
            <div className="text-lg sm:text-xl font-bold font-mono text-foreground">
              {metrics.words.toLocaleString()} <span className="text-xs font-sans text-muted-foreground">words</span>
            </div>
            <div className="text-[11px] text-muted-foreground mt-0.5 truncate">
              Avg word: {metrics.avgWordLength} characters
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/60 bg-card/60 backdrop-blur-sm">
          <CardContent className="p-3 sm:p-4">
            <div className="flex items-center justify-between text-muted-foreground mb-1">
              <span className="text-xs font-medium">Total Characters</span>
              <Type className="w-4 h-4 text-primary" />
            </div>
            <div className="text-lg sm:text-xl font-bold font-mono text-foreground">
              {metrics.charactersWithSpaces.toLocaleString()} <span className="text-xs font-sans text-muted-foreground">chars</span>
            </div>
            <div className="text-[11px] text-muted-foreground mt-0.5 truncate">
              {metrics.charactersWithoutSpaces.toLocaleString()} without spaces
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/60 bg-card/60 backdrop-blur-sm">
          <CardContent className="p-3 sm:p-4">
            <div className="flex items-center justify-between text-muted-foreground mb-1">
              <span className="text-xs font-medium">Reading Time</span>
              <Clock className="w-4 h-4 text-primary" />
            </div>
            <div className="text-lg sm:text-xl font-bold font-mono text-foreground">
              {metrics.readingTimeString}
            </div>
            <div className="text-[11px] text-muted-foreground mt-0.5 truncate">
              Speaking: {metrics.speakingTimeString}
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/60 bg-card/60 backdrop-blur-sm">
          <CardContent className="p-3 sm:p-4">
            <div className="flex items-center justify-between text-muted-foreground mb-1">
              <span className="text-xs font-medium">Sentence Cadence</span>
              <AlignLeft className="w-4 h-4 text-primary" />
            </div>
            <div className="text-lg sm:text-xl font-bold font-mono text-foreground">
              {metrics.avgSentenceLength} <span className="text-xs font-sans text-muted-foreground">words/sent</span>
            </div>
            <div className="text-[11px] text-muted-foreground mt-0.5 truncate">
              {metrics.sentences} total sentences
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Typesetting Specs & Readability Matrix */}
      <Card className="border-border/60 bg-card/60 backdrop-blur-sm">
        <CardHeader className="p-3 sm:p-4 pb-2">
          <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
            <Layers className="w-4 h-4 text-primary" />
            <span>Typesetting & Content Specifications</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-3 sm:p-4 pt-0">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            <div className="p-2.5 rounded bg-background/50 border border-border/40">
              <div className="flex items-center gap-1 text-muted-foreground mb-0.5">
                <FileText className="w-3.5 h-3.5 text-primary" />
                <span>Paragraphs</span>
              </div>
              <div className="font-mono font-bold text-foreground">
                {metrics.paragraphs}
              </div>
            </div>

            <div className="p-2.5 rounded bg-background/50 border border-border/40">
              <div className="flex items-center gap-1 text-muted-foreground mb-0.5">
                <AlignLeft className="w-3.5 h-3.5 text-sky-400" />
                <span>Sentences</span>
              </div>
              <div className="font-mono font-bold text-foreground">
                {metrics.sentences}
              </div>
            </div>

            <div className="p-2.5 rounded bg-background/50 border border-border/40">
              <div className="flex items-center gap-1 text-muted-foreground mb-0.5">
                <Clock className="w-3.5 h-3.5 text-emerald-400" />
                <span>Reading (200 WPM)</span>
              </div>
              <div className="font-mono font-bold text-foreground">
                {metrics.readingTimeString}
              </div>
            </div>

            <div className="p-2.5 rounded bg-background/50 border border-border/40">
              <div className="flex items-center gap-1 text-muted-foreground mb-0.5">
                <Volume2 className="w-3.5 h-3.5 text-purple-400" />
                <span>Speaking (130 WPM)</span>
              </div>
              <div className="font-mono font-bold text-foreground">
                {metrics.speakingTimeString}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
