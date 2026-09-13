"use client";

import React from 'react';
import { Binary, Activity, Cpu, Layers, ShieldCheck, BarChart3, Database, TrendingDown, Info } from 'lucide-react';
import { cn } from '@/lib/utils';
import { EntropyData } from './entropy-analyzer';

export type { EntropyData };

interface EntropyDashboardProps {
    data: EntropyData;
}

export function EntropyDashboard({ data }: EntropyDashboardProps) {
    const getTierTheme = (tier: EntropyData['randomnessTier']) => {
        switch (tier) {
            case 'Near-Maximum':
                return {
                    badge: "bg-emerald-500/15 text-emerald-500 border-emerald-500/30",
                    progress: "bg-emerald-500",
                    icon: ShieldCheck,
                };
            case 'High':
                return {
                    badge: "bg-blue-500/15 text-blue-500 border-blue-500/30",
                    progress: "bg-blue-500",
                    icon: Activity,
                };
            case 'Moderate':
                return {
                    badge: "bg-amber-500/15 text-amber-500 border-amber-500/30",
                    progress: "bg-amber-500",
                    icon: Binary,
                };
            case 'Low':
            case 'Very Low':
            default:
                return {
                    badge: "bg-rose-500/15 text-rose-500 border-rose-500/30",
                    progress: "bg-rose-500",
                    icon: Layers,
                };
        }
    };

    const theme = getTierTheme(data.randomnessTier);
    const StatusIcon = theme.icon;

    const totalChars = Math.max(data.length, 1);
    const letterPct = ((data.charTypes.letters / totalChars) * 100).toFixed(1);
    const digitPct = ((data.charTypes.digits / totalChars) * 100).toFixed(1);
    const spacePct = ((data.charTypes.whitespace / totalChars) * 100).toFixed(1);
    const punctPct = ((data.charTypes.punctuation / totalChars) * 100).toFixed(1);
    const otherPct = ((data.charTypes.other / totalChars) * 100).toFixed(1);

    // Percentage of 8.0 bits max (standard byte)
    const byteEntropyPct = Math.min(100, Math.max(0, (data.shannonEntropy / 8.0) * 100));

    return (
        <div className="space-y-3 text-foreground animate-fade-in p-1">
            {/* Hero Entropy Gauge Card */}
            <div className="bg-card/70 border border-border/70 rounded-xl p-3.5 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-2.5">
                    <div className="flex items-center gap-2.5">
                        <div className={cn("p-1.5 rounded-lg border bg-muted/30", theme.badge)}>
                            <StatusIcon className="w-5 h-5" />
                        </div>
                        <div>
                            <div className="text-sm font-bold tracking-tight text-foreground flex items-center gap-2">
                                <span>Shannon Entropy H(X)</span>
                                <span className={cn("px-2 py-0.5 rounded-full text-xs font-semibold border", theme.badge)}>
                                    {data.randomnessTier} Randomness
                                </span>
                            </div>
                            <div className="text-xs text-muted-foreground mt-0.5">
                                Efficiency: {data.metricEfficiency}% of {data.maxEntropy.toFixed(2)} bits max &bull; {data.uniqueChars} unique symbols
                            </div>
                        </div>
                    </div>

                    <div className="text-right">
                        <div className="text-2xl font-black tracking-tight text-foreground font-mono">
                            {data.shannonEntropy.toFixed(4)}
                            <span className="text-xs text-muted-foreground font-sans font-normal ml-1">bits/symbol</span>
                        </div>
                    </div>
                </div>

                {/* Progress Bar (against 8 bits/byte) */}
                <div className="space-y-1">
                    <div className="flex justify-between text-[11px] text-muted-foreground">
                        <span>0.0 bits (uniform)</span>
                        <span>{byteEntropyPct.toFixed(1)}% of 8.0 bits (byte max)</span>
                        <span>8.0 bits (ideal)</span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-muted/60 overflow-hidden shadow-inner">
                        <div
                            style={{ width: `${Math.max(byteEntropyPct, 2)}%` }}
                            className={cn("h-full transition-all duration-300 rounded-full", theme.progress)}
                        />
                    </div>
                </div>

                {/* Technical Assessment */}
                <div className="mt-2.5 pt-2 border-t border-border/40 text-xs text-muted-foreground flex items-start gap-1.5">
                    <Info className="w-3.5 h-3.5 mt-0.5 shrink-0 text-primary" />
                    <span>{data.randomnessDescription}</span>
                </div>
            </div>

            {/* 4 Stat Metric Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div className="bg-card/70 border border-border/70 rounded-xl p-2.5 shadow-xs">
                    <div className="flex items-center justify-between text-muted-foreground mb-1">
                        <span className="text-xs font-medium">Entropy</span>
                        <Binary className="w-3.5 h-3.5 text-primary" />
                    </div>
                    <div className="text-lg font-bold tracking-tight">{data.shannonEntropy.toFixed(4)}</div>
                    <div className="text-[11px] text-muted-foreground truncate">bits per character</div>
                </div>

                <div className="bg-card/70 border border-border/70 rounded-xl p-2.5 shadow-xs">
                    <div className="flex items-center justify-between text-muted-foreground mb-1">
                        <span className="text-xs font-medium">Efficiency</span>
                        <Activity className="w-3.5 h-3.5 text-blue-500" />
                    </div>
                    <div className="text-lg font-bold tracking-tight">{data.metricEfficiency}%</div>
                    <div className="text-[11px] text-muted-foreground truncate">of max theoretical</div>
                </div>

                <div className="bg-card/70 border border-border/70 rounded-xl p-2.5 shadow-xs">
                    <div className="flex items-center justify-between text-muted-foreground mb-1">
                        <span className="text-xs font-medium">Redundancy</span>
                        <TrendingDown className="w-3.5 h-3.5 text-amber-500" />
                    </div>
                    <div className="text-lg font-bold tracking-tight">{data.redundancyPercent}%</div>
                    <div className="text-[11px] text-muted-foreground truncate">compressible pattern</div>
                </div>

                <div className="bg-card/70 border border-border/70 rounded-xl p-2.5 shadow-xs">
                    <div className="flex items-center justify-between text-muted-foreground mb-1">
                        <span className="text-xs font-medium">Info Content</span>
                        <Database className="w-3.5 h-3.5 text-emerald-500" />
                    </div>
                    <div className="text-lg font-bold tracking-tight">{Math.round(data.totalInformationBits).toLocaleString()}</div>
                    <div className="text-[11px] text-muted-foreground truncate">total bits of info</div>
                </div>
            </div>

            {/* Shannon Lossless Compression Lower Bound Card */}
            <div className="bg-card/70 border border-border/70 rounded-xl p-3 shadow-xs space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    <div className="flex items-center gap-2">
                        <Cpu className="w-4 h-4 text-primary" />
                        <span>Shannon Lossless Compression Limit</span>
                    </div>
                    <span className="font-normal lowercase">Source Coding Theorem</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                    <div className="p-2.5 rounded-lg bg-muted/40 border border-border/50">
                        <div className="text-[10px] text-muted-foreground uppercase">Raw Payload Size</div>
                        <div className="text-sm font-bold font-mono text-foreground mt-0.5">
                            {data.byteLength.toLocaleString()} <span className="text-xs font-sans font-normal text-muted-foreground">bytes</span>
                        </div>
                        <div className="text-[10px] text-muted-foreground mt-0.5">{data.length.toLocaleString()} characters</div>
                    </div>

                    <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
                        <div className="text-[10px] text-emerald-500 uppercase font-medium">Theoretical Minimum Limit</div>
                        <div className="text-sm font-bold font-mono text-emerald-500 mt-0.5">
                            {data.theoreticalMinBytes.toLocaleString()} <span className="text-xs font-sans font-normal text-muted-foreground">bytes</span>
                        </div>
                        <div className="text-[10px] text-emerald-500/80 mt-0.5">Absolute Shannon Bound</div>
                    </div>

                    <div className="p-2.5 rounded-lg bg-muted/40 border border-border/50">
                        <div className="text-[10px] text-muted-foreground uppercase">Compression Potential</div>
                        <div className="text-sm font-bold font-mono text-primary mt-0.5">
                            {data.compressionRatio.toFixed(2)}x <span className="text-xs font-sans font-normal text-muted-foreground">ratio</span>
                        </div>
                        <div className="text-[10px] text-muted-foreground mt-0.5">
                            {Math.max(0, data.byteLength - data.theoreticalMinBytes).toLocaleString()} bytes reducible
                        </div>
                    </div>
                </div>
            </div>

            {/* Top Symbol Probability Spectrum */}
            {data.topSymbols && data.topSymbols.length > 0 && (
                <div className="bg-card/70 border border-border/70 rounded-xl p-3 shadow-xs space-y-2">
                    <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        <div className="flex items-center gap-2">
                            <BarChart3 className="w-4 h-4 text-primary" />
                            <span>Symbol Frequency & Surprise Spectrum</span>
                        </div>
                        <span className="font-normal lowercase">top {data.topSymbols.length} characters</span>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-xs text-left">
                            <thead>
                                <tr className="border-b border-border/50 text-[10px] text-muted-foreground uppercase">
                                    <th className="py-1.5 px-2 font-medium">Rank</th>
                                    <th className="py-1.5 px-2 font-medium">Symbol</th>
                                    <th className="py-1.5 px-2 font-medium">Code</th>
                                    <th className="py-1.5 px-2 font-medium text-right">Count</th>
                                    <th className="py-1.5 px-2 font-medium">Probability</th>
                                    <th className="py-1.5 px-2 font-medium text-right">Self-Info</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border/30">
                                {data.topSymbols.map((item, idx) => (
                                    <tr key={idx} className="hover:bg-muted/30 transition-colors">
                                        <td className="py-1.5 px-2 font-mono text-muted-foreground">{idx + 1}</td>
                                        <td className="py-1.5 px-2 font-mono font-semibold text-foreground">
                                            {item.displayChar}
                                        </td>
                                        <td className="py-1.5 px-2 font-mono text-muted-foreground text-[10px]">
                                            {item.codePoint}
                                        </td>
                                        <td className="py-1.5 px-2 font-mono text-right text-foreground">
                                            {item.count}
                                        </td>
                                        <td className="py-1.5 px-2 w-36">
                                            <div className="flex items-center gap-2">
                                                <div className="h-1.5 flex-1 rounded-full bg-muted/60 overflow-hidden">
                                                    <div
                                                        style={{ width: `${Math.max(item.probabilityPercent, 4)}%` }}
                                                        className="h-full bg-primary rounded-full"
                                                    />
                                                </div>
                                                <span className="font-mono text-[10px] text-muted-foreground w-10 text-right">
                                                    {item.probabilityPercent.toFixed(1)}%
                                                </span>
                                            </div>
                                        </td>
                                        <td className="py-1.5 px-2 font-mono text-right text-primary font-medium">
                                            {item.informationBits.toFixed(2)} b
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* Character Composition Breakdown */}
            <div className="bg-card/70 border border-border/70 rounded-xl p-3 shadow-xs space-y-2.5">
                <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    <div className="flex items-center gap-2">
                        <Layers className="w-4 h-4 text-primary" />
                        <span>Character Set Breakdown</span>
                    </div>
                    <span className="font-normal lowercase">{data.length} total chars</span>
                </div>

                {/* Segmented Progress Bar */}
                <div className="h-2.5 w-full rounded-full bg-muted/60 overflow-hidden flex shadow-inner">
                    {data.charTypes.letters > 0 && (
                        <div style={{ width: `${letterPct}%` }} className="bg-blue-500 h-full transition-all" title={`Letters: ${data.charTypes.letters} (${letterPct}%)`} />
                    )}
                    {data.charTypes.digits > 0 && (
                        <div style={{ width: `${digitPct}%` }} className="bg-emerald-500 h-full transition-all" title={`Digits: ${data.charTypes.digits} (${digitPct}%)`} />
                    )}
                    {data.charTypes.whitespace > 0 && (
                        <div style={{ width: `${spacePct}%` }} className="bg-amber-500 h-full transition-all" title={`Whitespace: ${data.charTypes.whitespace} (${spacePct}%)`} />
                    )}
                    {data.charTypes.punctuation > 0 && (
                        <div style={{ width: `${punctPct}%` }} className="bg-purple-500 h-full transition-all" title={`Punctuation: ${data.charTypes.punctuation} (${punctPct}%)`} />
                    )}
                    {data.charTypes.other > 0 && (
                        <div style={{ width: `${otherPct}%` }} className="bg-rose-500 h-full transition-all" title={`Other/Unicode: ${data.charTypes.other} (${otherPct}%)`} />
                    )}
                </div>

                {/* Legend Chips */}
                <div className="flex flex-wrap gap-2 text-xs">
                    <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-muted/50 border border-border/50">
                        <div className="w-2 h-2 rounded-full bg-blue-500" />
                        <span className="font-medium text-foreground">Letters:</span>
                        <span className="text-muted-foreground">{data.charTypes.letters}</span>
                    </div>
                    <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-muted/50 border border-border/50">
                        <div className="w-2 h-2 rounded-full bg-emerald-500" />
                        <span className="font-medium text-foreground">Digits:</span>
                        <span className="text-muted-foreground">{data.charTypes.digits}</span>
                    </div>
                    <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-muted/50 border border-border/50">
                        <div className="w-2 h-2 rounded-full bg-amber-500" />
                        <span className="font-medium text-foreground">Whitespace:</span>
                        <span className="text-muted-foreground">{data.charTypes.whitespace}</span>
                    </div>
                    <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-muted/50 border border-border/50">
                        <div className="w-2 h-2 rounded-full bg-purple-500" />
                        <span className="font-medium text-foreground">Punctuation:</span>
                        <span className="text-muted-foreground">{data.charTypes.punctuation}</span>
                    </div>
                    {data.charTypes.other > 0 && (
                        <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-muted/50 border border-border/50">
                            <div className="w-2 h-2 rounded-full bg-rose-500" />
                            <span className="font-medium text-foreground">Other:</span>
                            <span className="text-muted-foreground">{data.charTypes.other}</span>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
