"use client";

import React, { useState } from 'react';
import { Key, ShieldCheck, Cpu, Layers, Copy, Check, Terminal, Code2, Hash, Shield } from 'lucide-react';
import { cn } from '@/lib/utils';
import { KeyGeneratorData } from './key-generator-engine';

export type { KeyGeneratorData };

interface KeyGeneratorDashboardProps {
    data: KeyGeneratorData;
}

export function KeyGeneratorDashboard({ data }: KeyGeneratorDashboardProps) {
    const [copiedKey, setCopiedKey] = useState<string | null>(null);
    const [activeSnippetTab, setActiveSnippetTab] = useState<'typescript' | 'python' | 'go' | 'rust'>('typescript');

    const handleCopy = (text: string, id: string) => {
        navigator.clipboard.writeText(text);
        setCopiedKey(id);
        setTimeout(() => setCopiedKey(null), 1500);
    };

    const getTierTheme = (tier: KeyGeneratorData['securityTier']) => {
        switch (tier) {
            case 'Maximum (512-bit+)':
                return {
                    badge: "bg-purple-500/15 text-purple-500 border-purple-500/30",
                    progress: "bg-purple-500",
                    icon: ShieldCheck,
                };
            case 'Enterprise (256-bit)':
                return {
                    badge: "bg-emerald-500/15 text-emerald-500 border-emerald-500/30",
                    progress: "bg-emerald-500",
                    icon: ShieldCheck,
                };
            case 'Standard (128-bit)':
                return {
                    badge: "bg-blue-500/15 text-blue-500 border-blue-500/30",
                    progress: "bg-blue-500",
                    icon: Shield,
                };
            case 'Basic (< 128-bit)':
            default:
                return {
                    badge: "bg-amber-500/15 text-amber-500 border-amber-500/30",
                    progress: "bg-amber-500",
                    icon: Key,
                };
        }
    };

    const theme = getTierTheme(data.securityTier);
    const StatusIcon = theme.icon;

    const currentSnippet = data.formats.snippets[activeSnippetTab];

    return (
        <div className="space-y-3 text-foreground animate-fade-in p-1">
            {/* Hero Key Display Card */}
            <div className="bg-card/70 border border-border/70 rounded-xl p-3.5 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                        <div className={cn("p-1.5 rounded-lg border bg-muted/30", theme.badge)}>
                            <StatusIcon className="w-4 h-4" />
                        </div>
                        <div>
                            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                Cryptographic Key
                            </span>
                            <div className="flex items-center gap-2 mt-0.5">
                                <span className={cn("px-2 py-0.5 rounded-full text-xs font-semibold border", theme.badge)}>
                                    {data.securityTier}
                                </span>
                                <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-muted border border-border text-muted-foreground">
                                    {data.formatRequested.toUpperCase()} Format
                                </span>
                            </div>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={() => handleCopy(data.key, 'hero')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-primary-foreground font-medium text-xs hover:bg-primary/90 transition-all shadow-xs"
                    >
                        {copiedKey === 'hero' ? (
                            <>
                                <Check className="w-3.5 h-3.5" />
                                <span>Copied</span>
                            </>
                        ) : (
                            <>
                                <Copy className="w-3.5 h-3.5" />
                                <span>Copy Secret</span>
                            </>
                        )}
                    </button>
                </div>

                {/* Monospace Key Box */}
                <div className="p-3 rounded-lg bg-muted/60 border border-border/60 font-mono text-sm font-semibold tracking-wide text-foreground break-all select-all flex items-center justify-between">
                    <span>{data.key}</span>
                </div>
            </div>

            {/* 4 Stat Metric Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div className="bg-card/70 border border-border/70 rounded-xl p-2.5 shadow-xs">
                    <div className="flex items-center justify-between text-muted-foreground mb-1">
                        <span className="text-xs font-medium">Entropy</span>
                        <Hash className="w-3.5 h-3.5 text-primary" />
                    </div>
                    <div className="text-lg font-bold tracking-tight">{data.entropyBits} bits</div>
                    <div className="text-[11px] text-muted-foreground truncate">CSPRNG randomness</div>
                </div>

                <div className="bg-card/70 border border-border/70 rounded-xl p-2.5 shadow-xs">
                    <div className="flex items-center justify-between text-muted-foreground mb-1">
                        <span className="text-xs font-medium">Byte Length</span>
                        <Cpu className="w-3.5 h-3.5 text-blue-500" />
                    </div>
                    <div className="text-lg font-bold tracking-tight">{data.byteLength} bytes</div>
                    <div className="text-[11px] text-muted-foreground truncate">{data.byteLength * 8} bits in memory</div>
                </div>

                <div className="bg-card/70 border border-border/70 rounded-xl p-2.5 shadow-xs">
                    <div className="flex items-center justify-between text-muted-foreground mb-1">
                        <span className="text-xs font-medium">Character Length</span>
                        <Layers className="w-3.5 h-3.5 text-emerald-500" />
                    </div>
                    <div className="text-lg font-bold tracking-tight">{data.charLength} chars</div>
                    <div className="text-[11px] text-muted-foreground truncate">{data.formatRequested} representation</div>
                </div>

                <div className="bg-card/70 border border-border/70 rounded-xl p-2.5 shadow-xs">
                    <div className="flex items-center justify-between text-muted-foreground mb-1">
                        <span className="text-xs font-medium">Security Tier</span>
                        <ShieldCheck className="w-3.5 h-3.5 text-purple-500" />
                    </div>
                    <div className="text-sm font-bold tracking-tight mt-0.5 truncate">{data.securityTier}</div>
                    <div className="text-[11px] text-muted-foreground truncate">CSPRNG pool</div>
                </div>
            </div>

            {/* Technical Security Description */}
            <div className="bg-card/70 border border-border/70 rounded-xl p-3 shadow-xs flex items-center justify-between gap-2 text-xs text-muted-foreground">
                <div className="flex items-center gap-2">
                    <Terminal className="w-4 h-4 text-primary shrink-0" />
                    <span>{data.securityTierDescription}</span>
                </div>
                <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-muted/60 border text-muted-foreground shrink-0">
                    {data.observedEntropyBitsPerByte.toFixed(2)} b/byte entropy
                </span>
            </div>

            {/* Multi-Format Export Matrix */}
            <div className="bg-card/70 border border-border/70 rounded-xl p-3 shadow-xs space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    <div className="flex items-center gap-2">
                        <Layers className="w-4 h-4 text-primary" />
                        <span>Multi-Format Export Matrix</span>
                    </div>
                    <span className="font-normal lowercase">click to copy format</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    {[
                        { label: 'Hexadecimal (64-char)', value: data.formats.hex, id: 'hex' },
                        { label: 'Standard Base64', value: data.formats.base64, id: 'base64' },
                        { label: 'URL-Safe Base64 (JWT / Web)', value: data.formats.base64Url, id: 'base64url' },
                        { label: 'Environment Variable (.env)', value: data.formats.envVar, id: 'env' },
                    ].map((item) => (
                        <div
                            key={item.id}
                            className="p-2.5 rounded-lg bg-muted/40 border border-border/50 flex items-center justify-between gap-2 hover:bg-muted/60 transition-colors"
                        >
                            <div className="min-w-0">
                                <div className="text-[10px] text-muted-foreground uppercase font-medium">{item.label}</div>
                                <div className="font-mono text-xs text-foreground truncate mt-0.5">{item.value}</div>
                            </div>
                            <button
                                type="button"
                                onClick={() => handleCopy(item.value, item.id)}
                                className={cn(
                                    "p-1.5 rounded-md border transition-all shrink-0",
                                    copiedKey === item.id
                                        ? "bg-emerald-500/20 border-emerald-500/40 text-emerald-500"
                                        : "bg-background border-border/70 text-muted-foreground hover:text-foreground"
                                )}
                                title="Copy format"
                            >
                                {copiedKey === item.id ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                            </button>
                        </div>
                    ))}
                </div>
            </div>

            {/* Code Integration Snippets */}
            <div className="bg-card/70 border border-border/70 rounded-xl p-3 shadow-xs space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        <Code2 className="w-4 h-4 text-primary" />
                        <span>Code Integration Snippets</span>
                    </div>

                    {/* Language Tabs */}
                    <div className="flex items-center gap-1 p-0.5 rounded-lg bg-muted/70 border border-border/60 text-xs">
                        {(['typescript', 'python', 'go', 'rust'] as const).map((lang) => (
                            <button
                                key={lang}
                                type="button"
                                onClick={() => setActiveSnippetTab(lang)}
                                className={cn(
                                    "px-2.5 py-0.5 rounded font-medium text-[11px] capitalize transition-all",
                                    activeSnippetTab === lang
                                        ? "bg-background text-foreground shadow-xs"
                                        : "text-muted-foreground hover:text-foreground"
                                )}
                            >
                                {lang === 'typescript' ? 'TypeScript' : lang === 'python' ? 'Python' : lang === 'go' ? 'Go' : 'Rust'}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Snippet Code Box */}
                <div className="p-2.5 rounded-lg bg-muted/50 border border-border/60 flex items-center justify-between gap-2">
                    <pre className="font-mono text-xs text-foreground overflow-x-auto whitespace-pre-wrap break-all select-all">
                        <code>{currentSnippet}</code>
                    </pre>
                    <button
                        type="button"
                        onClick={() => handleCopy(currentSnippet, 'snippet')}
                        className={cn(
                            "p-1.5 rounded-md border transition-all shrink-0",
                            copiedKey === 'snippet'
                                ? "bg-emerald-500/20 border-emerald-500/40 text-emerald-500"
                                : "bg-background border-border/70 text-muted-foreground hover:text-foreground"
                        )}
                        title="Copy code snippet"
                    >
                        {copiedKey === 'snippet' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                </div>
            </div>
        </div>
    );
}
