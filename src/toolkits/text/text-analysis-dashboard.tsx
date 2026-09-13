"use client";

import React from 'react';
import { Type, FileText, Clock, BarChart2, BookOpen, AlignLeft, Hash } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface TextAnalysisData {
    chars: number;
    charsNoSpaces: number;
    wordCount: number;
    uniqueWords: number;
    sentences: number;
    paragraphs: number;
    lineCount: number;
    nonEmptyLines: number;
    readingTimeMin: number;
    speakingTimeMin: number;
    avgWordLength: number;
    avgSentenceLength: number;
    avgSyllablesPerWord: number;
    lexicalDiversity?: number;
    complexityLevel?: string;
    letters: number;
    uppercase: number;
    lowercase: number;
    digits: number;
    spaces: number;
    punctuation: number;
    special: number;
    longestWord: string;
    shortestWord: string;
    topWords: { word: string; count: number }[];
}

interface TextAnalysisDashboardProps {
    data: TextAnalysisData;
}

export function TextAnalysisDashboard({ data }: TextAnalysisDashboardProps) {
    const totalChars = Math.max(data.chars, 1);
    const lettersPct = ((data.letters / totalChars) * 100).toFixed(1);
    const digitsPct = ((data.digits / totalChars) * 100).toFixed(1);
    const spacesPct = ((data.spaces / totalChars) * 100).toFixed(1);
    const punctPct = ((data.punctuation / totalChars) * 100).toFixed(1);
    const specialPct = ((data.special / totalChars) * 100).toFixed(1);

    const lexicalDiversity = data.lexicalDiversity ?? (data.wordCount > 0 ? (data.uniqueWords / data.wordCount) * 100 : 0);
    const complexityLevel = data.complexityLevel ?? (
        data.wordCount === 0 ? 'Empty' :
        data.avgWordLength <= 4.8 && data.avgSentenceLength <= 15 ? 'Simple' :
        data.avgWordLength <= 6.2 && data.avgSentenceLength <= 25 ? 'Moderate' :
        data.avgWordLength <= 8.5 && data.avgSentenceLength <= 35 ? 'Complex' : 'Technical / Dense'
    );

    const getComplexityBadge = (level: string) => {
        switch (level) {
            case 'Simple':
                return "bg-emerald-500/15 text-emerald-500 border-emerald-500/30";
            case 'Moderate':
                return "bg-blue-500/15 text-blue-500 border-blue-500/30";
            case 'Complex':
                return "bg-amber-500/15 text-amber-500 border-amber-500/30";
            case 'Technical / Dense':
                return "bg-purple-500/15 text-purple-500 border-purple-500/30";
            default:
                return "bg-muted text-muted-foreground border-border";
        }
    };

    return (
        <div className="space-y-4 text-foreground animate-fade-in p-1">
            {/* Quick Stat Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {/* Characters */}
                <div className="bg-card/70 border border-border/70 rounded-xl p-3 shadow-xs">
                    <div className="flex items-center justify-between text-muted-foreground mb-1">
                        <span className="text-xs font-medium">Characters</span>
                        <Type className="w-3.5 h-3.5 text-primary" />
                    </div>
                    <div className="text-xl font-bold tracking-tight">{data.chars.toLocaleString()}</div>
                    <div className="text-[11px] text-muted-foreground truncate">
                        {data.charsNoSpaces.toLocaleString()} without spaces
                    </div>
                </div>

                {/* Words */}
                <div className="bg-card/70 border border-border/70 rounded-xl p-3 shadow-xs">
                    <div className="flex items-center justify-between text-muted-foreground mb-1">
                        <span className="text-xs font-medium">Words</span>
                        <AlignLeft className="w-3.5 h-3.5 text-blue-500" />
                    </div>
                    <div className="text-xl font-bold tracking-tight">{data.wordCount.toLocaleString()}</div>
                    <div className="text-[11px] text-muted-foreground truncate">
                        {data.uniqueWords.toLocaleString()} unique
                    </div>
                </div>

                {/* Sentences & Paragraphs */}
                <div className="bg-card/70 border border-border/70 rounded-xl p-3 shadow-xs">
                    <div className="flex items-center justify-between text-muted-foreground mb-1">
                        <span className="text-xs font-medium">Sentences</span>
                        <FileText className="w-3.5 h-3.5 text-emerald-500" />
                    </div>
                    <div className="text-xl font-bold tracking-tight">{data.sentences.toLocaleString()}</div>
                    <div className="text-[11px] text-muted-foreground truncate">
                        {data.paragraphs.toLocaleString()} paragraph{data.paragraphs !== 1 ? 's' : ''} • {data.lineCount} lines
                    </div>
                </div>

                {/* Reading Time */}
                <div className="bg-card/70 border border-border/70 rounded-xl p-3 shadow-xs">
                    <div className="flex items-center justify-between text-muted-foreground mb-1">
                        <span className="text-xs font-medium">Read Time</span>
                        <Clock className="w-3.5 h-3.5 text-amber-500" />
                    </div>
                    <div className="text-xl font-bold tracking-tight">~{data.readingTimeMin} min</div>
                    <div className="text-[11px] text-muted-foreground truncate">
                        ~{data.speakingTimeMin} min speaking
                    </div>
                </div>
            </div>

            {/* Text Structure & Complexity */}
            <div className="bg-card/70 border border-border/70 rounded-xl p-4 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2">
                        <BookOpen className="w-4 h-4 text-primary" />
                        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Text Structure & Complexity</span>
                    </div>
                    <div className={cn("px-2.5 py-0.5 rounded-full text-xs font-semibold border flex items-center gap-1.5", getComplexityBadge(complexityLevel))}>
                        <span>Complexity: {complexityLevel}</span>
                    </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-border/40 text-center">
                    <div>
                        <div className="text-xs text-muted-foreground">Lexical Diversity</div>
                        <div className="text-sm font-semibold text-foreground mt-0.5">{lexicalDiversity.toFixed(1)}%</div>
                        <div className="text-[10px] text-muted-foreground truncate">unique vocabulary</div>
                    </div>
                    <div>
                        <div className="text-xs text-muted-foreground">Avg Word Length</div>
                        <div className="text-sm font-semibold text-foreground mt-0.5">{data.avgWordLength.toFixed(1)} chars</div>
                        <div className="text-[10px] text-muted-foreground truncate">per word</div>
                    </div>
                    <div>
                        <div className="text-xs text-muted-foreground">Avg Sentence Length</div>
                        <div className="text-sm font-semibold text-foreground mt-0.5">{data.avgSentenceLength.toFixed(1)} words</div>
                        <div className="text-[10px] text-muted-foreground truncate">per sentence</div>
                    </div>
                    <div>
                        <div className="text-xs text-muted-foreground">Syllables / Word</div>
                        <div className="text-sm font-semibold text-foreground mt-0.5">{data.avgSyllablesPerWord.toFixed(2)}</div>
                        <div className="text-[10px] text-muted-foreground truncate">syllable density</div>
                    </div>
                </div>
            </div>

            {/* Character Composition Breakdown */}
            <div className="bg-card/70 border border-border/70 rounded-xl p-4 shadow-xs space-y-3">
                <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    <div className="flex items-center gap-2">
                        <BarChart2 className="w-4 h-4 text-primary" />
                        <span>Character Composition</span>
                    </div>
                    <span className="text-muted-foreground font-normal lowercase">{data.chars.toLocaleString()} total</span>
                </div>

                {/* Segmented Progress Bar */}
                <div className="h-3 w-full rounded-full bg-muted/60 overflow-hidden flex shadow-inner">
                    {data.letters > 0 && (
                        <div style={{ width: `${lettersPct}%` }} className="bg-blue-500 h-full transition-all" title={`Letters: ${data.letters} (${lettersPct}%)`} />
                    )}
                    {data.digits > 0 && (
                        <div style={{ width: `${digitsPct}%` }} className="bg-emerald-500 h-full transition-all" title={`Digits: ${data.digits} (${digitsPct}%)`} />
                    )}
                    {data.spaces > 0 && (
                        <div style={{ width: `${spacesPct}%` }} className="bg-zinc-400 dark:bg-zinc-600 h-full transition-all" title={`Spaces: ${data.spaces} (${spacesPct}%)`} />
                    )}
                    {data.punctuation > 0 && (
                        <div style={{ width: `${punctPct}%` }} className="bg-amber-500 h-full transition-all" title={`Punctuation: ${data.punctuation} (${punctPct}%)`} />
                    )}
                    {data.special > 0 && (
                        <div style={{ width: `${specialPct}%` }} className="bg-rose-500 h-full transition-all" title={`Special: ${data.special} (${specialPct}%)`} />
                    )}
                </div>

                {/* Legend Chips */}
                <div className="flex flex-wrap gap-2 pt-1 text-xs">
                    <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-muted/50 border border-border/50">
                        <div className="w-2 h-2 rounded-full bg-blue-500" />
                        <span className="font-medium text-foreground">Letters:</span>
                        <span className="text-muted-foreground">{data.letters} ({lettersPct}%)</span>
                        <span className="text-[10px] text-muted-foreground/75">[A-Z: {data.uppercase}, a-z: {data.lowercase}]</span>
                    </div>
                    <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-muted/50 border border-border/50">
                        <div className="w-2 h-2 rounded-full bg-emerald-500" />
                        <span className="font-medium text-foreground">Digits:</span>
                        <span className="text-muted-foreground">{data.digits} ({digitsPct}%)</span>
                    </div>
                    <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-muted/50 border border-border/50">
                        <div className="w-2 h-2 rounded-full bg-zinc-400 dark:bg-zinc-600" />
                        <span className="font-medium text-foreground">Spaces:</span>
                        <span className="text-muted-foreground">{data.spaces} ({spacesPct}%)</span>
                    </div>
                    <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-muted/50 border border-border/50">
                        <div className="w-2 h-2 rounded-full bg-amber-500" />
                        <span className="font-medium text-foreground">Punctuation:</span>
                        <span className="text-muted-foreground">{data.punctuation}</span>
                    </div>
                    {data.special > 0 && (
                        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-muted/50 border border-border/50">
                            <div className="w-2 h-2 rounded-full bg-rose-500" />
                            <span className="font-medium text-foreground">Special:</span>
                            <span className="text-muted-foreground">{data.special}</span>
                        </div>
                    )}
                </div>
            </div>

            {/* Word Analysis & Frequency */}
            <div className="bg-card/70 border border-border/70 rounded-xl p-4 shadow-xs space-y-3">
                <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    <div className="flex items-center gap-2">
                        <Hash className="w-4 h-4 text-primary" />
                        <span>Word Details & Top Frequencies</span>
                    </div>
                </div>

                {/* Extremes */}
                {(data.longestWord || data.shortestWord) && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                        {data.longestWord && (
                            <div className="p-2.5 rounded-lg bg-muted/40 border border-border/50">
                                <span className="text-muted-foreground">Longest Word: </span>
                                <span className="font-mono font-medium text-primary break-all">&quot;{data.longestWord}&quot;</span>
                                <span className="text-muted-foreground text-[11px] ml-1">({data.longestWord.length} chars)</span>
                            </div>
                        )}
                        {data.shortestWord && (
                            <div className="p-2.5 rounded-lg bg-muted/40 border border-border/50">
                                <span className="text-muted-foreground">Shortest Word: </span>
                                <span className="font-mono font-medium text-primary break-all">&quot;{data.shortestWord}&quot;</span>
                                <span className="text-muted-foreground text-[11px] ml-1">({data.shortestWord.length} chars)</span>
                            </div>
                        )}
                    </div>
                )}

                {/* Top Words Badges */}
                {data.topWords && data.topWords.length > 0 && (
                    <div className="space-y-1.5 pt-1">
                        <div className="text-[11px] font-medium text-muted-foreground">Top Words:</div>
                        <div className="flex flex-wrap gap-1.5">
                            {data.topWords.map((item, idx) => (
                                <div
                                    key={item.word + idx}
                                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-muted/50 border border-border/60 text-xs hover:border-primary/50 transition-colors"
                                >
                                    <span className="text-muted-foreground text-[10px] font-mono">#{idx + 1}</span>
                                    <span className="font-medium text-foreground">{item.word}</span>
                                    <span className="px-1.5 py-0.2 rounded-full bg-primary/10 text-primary text-[10px] font-bold">
                                        {item.count}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
