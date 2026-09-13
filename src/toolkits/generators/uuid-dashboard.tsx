"use client";

import React, { useState } from 'react';
import { Fingerprint, Clock, Copy, Check, Layers, Shield, Hash, Calendar, FileCode } from 'lucide-react';
import { cn } from '@/lib/utils';
import { UUIDGeneratorData } from './uuid-inspector';

export type { UUIDGeneratorData };

interface UUIDDashboardProps {
    data: UUIDGeneratorData;
}

export function UUIDDashboard({ data }: UUIDDashboardProps) {
    const { primary, uuids, count } = data;
    const [copiedFormat, setCopiedFormat] = useState<string | null>(null);
    const [copiedBatchIndex, setCopiedBatchIndex] = useState<number | null>(null);
    const [copiedAll, setCopiedAll] = useState(false);

    const handleCopy = (text: string, formatKey: string) => {
        navigator.clipboard.writeText(text);
        setCopiedFormat(formatKey);
        setTimeout(() => setCopiedFormat(null), 1500);
    };

    const handleCopyBatchItem = (uuid: string, index: number) => {
        navigator.clipboard.writeText(uuid);
        setCopiedBatchIndex(index);
        setTimeout(() => setCopiedBatchIndex(null), 1500);
    };

    const handleCopyAll = () => {
        navigator.clipboard.writeText(uuids.join('\n'));
        setCopiedAll(true);
        setTimeout(() => setCopiedAll(false), 1500);
    };

    return (
        <div className="space-y-3 text-foreground animate-fade-in p-1">
            {/* Hero Primary UUID Card */}
            <div className="bg-card/70 border border-border/70 rounded-xl p-3.5 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                        <div className="p-1.5 rounded-lg border bg-primary/10 text-primary border-primary/20">
                            <Fingerprint className="w-4 h-4" />
                        </div>
                        <div>
                            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                {count > 1 ? 'Primary Generated UUID' : 'Generated UUID'}
                            </span>
                            <div className="flex items-center gap-2 mt-0.5">
                                <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-500 border border-emerald-500/30">
                                    {primary.version.toUpperCase()} &bull; {primary.versionLabel}
                                </span>
                                <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-muted border border-border text-muted-foreground">
                                    {primary.standardSpec}
                                </span>
                            </div>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={() => handleCopy(primary.uuid, 'hero')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-primary-foreground font-medium text-xs hover:bg-primary/90 transition-all shadow-xs"
                    >
                        {copiedFormat === 'hero' ? (
                            <>
                                <Check className="w-3.5 h-3.5" />
                                <span>Copied</span>
                            </>
                        ) : (
                            <>
                                <Copy className="w-3.5 h-3.5" />
                                <span>Copy UUID</span>
                            </>
                        )}
                    </button>
                </div>

                {/* Monospace Display Box */}
                <div className="p-3 rounded-lg bg-muted/60 border border-border/60 font-mono text-base font-semibold tracking-wide text-foreground break-all select-all flex items-center justify-between">
                    <span>{primary.uuid}</span>
                </div>
            </div>

            {/* Quick Stat Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div className="bg-card/70 border border-border/70 rounded-xl p-2.5 shadow-xs">
                    <div className="flex items-center justify-between text-muted-foreground mb-1">
                        <span className="text-xs font-medium">Version</span>
                        <Fingerprint className="w-3.5 h-3.5 text-primary" />
                    </div>
                    <div className="text-lg font-bold tracking-tight">{primary.version.toUpperCase()}</div>
                    <div className="text-[11px] text-muted-foreground truncate">{primary.versionLabel}</div>
                </div>

                <div className="bg-card/70 border border-border/70 rounded-xl p-2.5 shadow-xs">
                    <div className="flex items-center justify-between text-muted-foreground mb-1">
                        <span className="text-xs font-medium">Standard</span>
                        <Shield className="w-3.5 h-3.5 text-blue-500" />
                    </div>
                    <div className="text-lg font-bold tracking-tight">{primary.standardSpec}</div>
                    <div className="text-[11px] text-muted-foreground truncate">{primary.variant}</div>
                </div>

                <div className="bg-card/70 border border-border/70 rounded-xl p-2.5 shadow-xs">
                    <div className="flex items-center justify-between text-muted-foreground mb-1">
                        <span className="text-xs font-medium">Entropy</span>
                        <Hash className="w-3.5 h-3.5 text-emerald-500" />
                    </div>
                    <div className="text-lg font-bold tracking-tight">{primary.entropyBits} bits</div>
                    <div className="text-[11px] text-muted-foreground truncate">random state bits</div>
                </div>

                <div className="bg-card/70 border border-border/70 rounded-xl p-2.5 shadow-xs">
                    <div className="flex items-center justify-between text-muted-foreground mb-1">
                        <span className="text-xs font-medium">Temporal Type</span>
                        <Clock className="w-3.5 h-3.5 text-amber-500" />
                    </div>
                    <div className="text-lg font-bold tracking-tight">
                        {primary.isTemporal ? (primary.relativeTime || 'Timestamped') : 'CSPRNG'}
                    </div>
                    <div className="text-[11px] text-muted-foreground truncate">
                        {primary.isTemporal ? 'Time-sortable' : 'Pseudo-random'}
                    </div>
                </div>
            </div>

            {/* Decoded Timestamp Banner (if temporal) */}
            {primary.isTemporal && primary.timestampUtc && (
                <div className="bg-card/70 border border-border/70 rounded-xl p-3 shadow-xs flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                        <div className="p-1 rounded-md bg-amber-500/10 text-amber-500 border border-amber-500/20">
                            <Calendar className="w-4 h-4" />
                        </div>
                        <div>
                            <div className="text-xs font-semibold text-foreground">
                                Decoded UTC Timestamp: <span className="font-mono text-primary font-normal">{primary.timestampUtc}</span>
                            </div>
                            <div className="text-[11px] text-muted-foreground">
                                Unix Epoch: {primary.timestampUnixMs} ms &bull; {primary.relativeTime}
                            </div>
                        </div>
                    </div>
                    <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-muted/60 border text-muted-foreground">
                        RFC 9562 Epoch Sortable
                    </span>
                </div>
            )}

            {/* RFC Anatomy Breakdown */}
            <div className="bg-card/70 border border-border/70 rounded-xl p-3 shadow-xs space-y-2.5">
                <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    <div className="flex items-center gap-2">
                        <FileCode className="w-4 h-4 text-primary" />
                        <span>RFC 4122 / 9562 Anatomy Decomposition</span>
                    </div>
                    <span className="font-normal lowercase">128 bits total</span>
                </div>

                {/* 5 Segment Visual Block */}
                <div className="grid grid-cols-5 gap-1 font-mono text-xs text-center font-semibold">
                    <div className="p-2 rounded-lg bg-blue-500/15 border border-blue-500/30 text-blue-500">
                        <div className="text-sm tracking-wide truncate">{primary.anatomy.timeLow}</div>
                        <div className="text-[10px] uppercase font-sans text-muted-foreground mt-0.5">Time-Low (32b)</div>
                    </div>

                    <div className="p-2 rounded-lg bg-indigo-500/15 border border-indigo-500/30 text-indigo-500">
                        <div className="text-sm tracking-wide truncate">{primary.anatomy.timeMid}</div>
                        <div className="text-[10px] uppercase font-sans text-muted-foreground mt-0.5">Time-Mid (16b)</div>
                    </div>

                    <div className="p-2 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-500">
                        <div className="text-sm tracking-wide truncate">
                            <span className="underline underline-offset-2 font-black">{primary.anatomy.versionNibble}</span>
                            {primary.anatomy.versionAndHigh.slice(1)}
                        </div>
                        <div className="text-[10px] uppercase font-sans text-muted-foreground mt-0.5">Ver & High (16b)</div>
                    </div>

                    <div className="p-2 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-500">
                        <div className="text-sm tracking-wide truncate">
                            <span className="underline underline-offset-2 font-black">{primary.anatomy.variantNibble}</span>
                            {primary.anatomy.variantAndClock.slice(1)}
                        </div>
                        <div className="text-[10px] uppercase font-sans text-muted-foreground mt-0.5">Var & Clock (16b)</div>
                    </div>

                    <div className="p-2 rounded-lg bg-purple-500/15 border border-purple-500/30 text-purple-500">
                        <div className="text-sm tracking-wide truncate">{primary.anatomy.node}</div>
                        <div className="text-[10px] uppercase font-sans text-muted-foreground mt-0.5">Node ID (48b)</div>
                    </div>
                </div>

                <div className="text-[11px] text-muted-foreground flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-border/40">
                    <div>
                        Version nibble: <strong className="text-emerald-500 font-mono">{primary.anatomy.versionNibble}</strong> ({primary.versionLabel})
                    </div>
                    <div>
                        Variant bits: <strong className="text-amber-500 font-mono">{primary.anatomy.variantNibble}</strong> ({primary.variantLabel})
                    </div>
                </div>
            </div>

            {/* Multi-Format Export Matrix */}
            <div className="bg-card/70 border border-border/70 rounded-xl p-3 shadow-xs space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    <div className="flex items-center gap-2">
                        <Layers className="w-4 h-4 text-primary" />
                        <span>Format Matrix & Quick Copy</span>
                    </div>
                    <span className="font-normal lowercase">5 representations</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    {[
                        { label: 'Standard (hyphenated)', value: primary.formats.standard, key: 'standard' },
                        { label: 'Compact (32-char hex)', value: primary.formats.compact, key: 'compact' },
                        { label: 'Braced Format', value: primary.formats.braced, key: 'braced' },
                        { label: 'Uniform Resource Name (URN)', value: primary.formats.urn, key: 'urn' },
                        { label: 'URL-Safe Base64', value: primary.formats.base64Url, key: 'base64' },
                    ].map((item) => (
                        <div
                            key={item.key}
                            className="p-2.5 rounded-lg bg-muted/40 border border-border/50 flex items-center justify-between gap-2 hover:bg-muted/60 transition-colors"
                        >
                            <div className="min-w-0">
                                <div className="text-[10px] text-muted-foreground uppercase font-medium">{item.label}</div>
                                <div className="font-mono text-xs text-foreground truncate mt-0.5">{item.value}</div>
                            </div>
                            <button
                                type="button"
                                onClick={() => handleCopy(item.value, item.key)}
                                className={cn(
                                    "p-1.5 rounded-md border transition-all shrink-0",
                                    copiedFormat === item.key
                                        ? "bg-emerald-500/20 border-emerald-500/40 text-emerald-500"
                                        : "bg-background border-border/70 text-muted-foreground hover:text-foreground"
                                )}
                                title="Copy format"
                            >
                                {copiedFormat === item.key ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                            </button>
                        </div>
                    ))}
                </div>
            </div>

            {/* Batch List Card (when count > 1) */}
            {count > 1 && (
                <div className="bg-card/70 border border-border/70 rounded-xl p-3 shadow-xs space-y-2">
                    <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        <div className="flex items-center gap-2">
                            <Layers className="w-4 h-4 text-primary" />
                            <span>Generated Batch ({count} UUIDs)</span>
                        </div>
                        <button
                            type="button"
                            onClick={handleCopyAll}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-secondary text-secondary-foreground font-medium text-xs hover:bg-secondary/80 transition-colors"
                        >
                            {copiedAll ? (
                                <>
                                    <Check className="w-3 h-3 text-emerald-500" />
                                    <span>All Copied</span>
                                </>
                            ) : (
                                <>
                                    <Copy className="w-3 h-3" />
                                    <span>Copy All ({count})</span>
                                </>
                            )}
                        </button>
                    </div>

                    <div className="max-h-60 overflow-y-auto space-y-1.5 pr-1 text-xs">
                        {uuids.map((uuid, idx) => (
                            <div
                                key={idx}
                                className="p-2 rounded-lg bg-muted/30 border border-border/50 flex items-center justify-between gap-2 font-mono"
                            >
                                <div className="flex items-center gap-2 min-w-0">
                                    <span className="text-muted-foreground text-[10px] w-6 shrink-0">
                                        {(idx + 1).toString().padStart(2, '0')}.
                                    </span>
                                    <span className="truncate text-foreground">{uuid}</span>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => handleCopyBatchItem(uuid, idx)}
                                    className={cn(
                                        "p-1 rounded border transition-all shrink-0",
                                        copiedBatchIndex === idx
                                            ? "bg-emerald-500/20 border-emerald-500/40 text-emerald-500"
                                            : "bg-background border-border/70 text-muted-foreground hover:text-foreground"
                                    )}
                                    title="Copy this UUID"
                                >
                                    {copiedBatchIndex === idx ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                                </button>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
