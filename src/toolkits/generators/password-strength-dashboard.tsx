"use client";

import React from 'react';
import { ShieldCheck, ShieldAlert, Shield, Lock, Cpu, Clock, Key, Check, X, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface PasswordCriteriaItem {
    id: string;
    label: string;
    met: boolean;
    description: string;
}

export interface CrackTimeScenario {
    scenario: string;
    description: string;
    rate: string;
    timeDisplay: string;
    level: 'instant' | 'fast' | 'moderate' | 'slow' | 'centuries';
}

export interface PasswordStrengthData {
    length: number;
    score: number; // 0 - 100
    grade: 'Very Weak' | 'Weak' | 'Moderate' | 'Strong' | 'Very Strong';
    entropyBits: number;
    poolSize: number;
    lowercaseCount: number;
    uppercaseCount: number;
    digitCount: number;
    symbolCount: number;
    criteria: PasswordCriteriaItem[];
    crackTimes: CrackTimeScenario[];
    warnings: string[];
    suggestions: string[];
}

interface PasswordStrengthDashboardProps {
    data: PasswordStrengthData;
}

export function PasswordStrengthDashboard({ data }: PasswordStrengthDashboardProps) {
    const totalChars = Math.max(data.length, 1);
    const lowerPct = ((data.lowercaseCount / totalChars) * 100).toFixed(1);
    const upperPct = ((data.uppercaseCount / totalChars) * 100).toFixed(1);
    const digitPct = ((data.digitCount / totalChars) * 100).toFixed(1);
    const symbolPct = ((data.symbolCount / totalChars) * 100).toFixed(1);

    // Color theme based on grade
    const getGradeTheme = (grade: PasswordStrengthData['grade']) => {
        switch (grade) {
            case 'Very Strong':
                return {
                    badge: "bg-emerald-500/15 text-emerald-500 border-emerald-500/30",
                    progress: "bg-emerald-500",
                    icon: ShieldCheck,
                    iconColor: "text-emerald-500",
                };
            case 'Strong':
                return {
                    badge: "bg-blue-500/15 text-blue-500 border-blue-500/30",
                    progress: "bg-blue-500",
                    icon: ShieldCheck,
                    iconColor: "text-blue-500",
                };
            case 'Moderate':
                return {
                    badge: "bg-amber-500/15 text-amber-500 border-amber-500/30",
                    progress: "bg-amber-500",
                    icon: Shield,
                    iconColor: "text-amber-500",
                };
            case 'Weak':
                return {
                    badge: "bg-rose-500/15 text-rose-500 border-rose-500/30",
                    progress: "bg-rose-500",
                    icon: ShieldAlert,
                    iconColor: "text-rose-500",
                };
            case 'Very Weak':
            default:
                return {
                    badge: "bg-red-500/15 text-red-500 border-red-500/30",
                    progress: "bg-red-500",
                    icon: ShieldAlert,
                    iconColor: "text-red-500",
                };
        }
    };

    const getCrackLevelBadge = (level: CrackTimeScenario['level']) => {
        switch (level) {
            case 'centuries':
            case 'slow':
                return "text-emerald-500 font-semibold";
            case 'moderate':
                return "text-amber-500 font-semibold";
            case 'fast':
            case 'instant':
            default:
                return "text-rose-500 font-semibold";
        }
    };

    const theme = getGradeTheme(data.grade);
    const StatusIcon = theme.icon;

    return (
        <div className="space-y-3 text-foreground animate-fade-in p-1">
            {/* Hero Score Meter */}
            <div className="bg-card/70 border border-border/70 rounded-xl p-3.5 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-2.5">
                    <div className="flex items-center gap-2.5">
                        <div className={cn("p-1.5 rounded-lg border bg-muted/30", theme.badge)}>
                            <StatusIcon className="w-5 h-5" />
                        </div>
                        <div>
                            <div className="text-sm font-bold tracking-tight text-foreground flex items-center gap-2">
                                <span>Password Strength</span>
                                <span className={cn("px-2 py-0.5 rounded-full text-xs font-semibold border", theme.badge)}>
                                    {data.grade}
                                </span>
                            </div>
                            <div className="text-xs text-muted-foreground mt-0.5">
                                Score: {data.score}/100 &bull; Entropy: {data.entropyBits.toFixed(1)} bits
                            </div>
                        </div>
                    </div>

                    <div className="text-right">
                        <div className="text-2xl font-black tracking-tight text-foreground font-mono">
                            {data.score}<span className="text-xs text-muted-foreground font-sans font-normal ml-0.5">/100</span>
                        </div>
                    </div>
                </div>

                {/* Progress Bar */}
                <div className="h-2 w-full rounded-full bg-muted/60 overflow-hidden shadow-inner">
                    <div
                        style={{ width: `${Math.max(data.score, 4)}%` }}
                        className={cn("h-full transition-all duration-300 rounded-full", theme.progress)}
                    />
                </div>

                {/* Warnings / Suggestions */}
                {data.warnings && data.warnings.length > 0 && (
                    <div className="mt-2.5 pt-2 border-t border-border/40 space-y-1">
                        {data.warnings.map((w, idx) => (
                            <div key={idx} className="flex items-start gap-1.5 text-xs text-rose-500">
                                <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                                <span>{w}</span>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Quick Stat Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div className="bg-card/70 border border-border/70 rounded-xl p-2.5 shadow-xs">
                    <div className="flex items-center justify-between text-muted-foreground mb-1">
                        <span className="text-xs font-medium">Length</span>
                        <Lock className="w-3.5 h-3.5 text-primary" />
                    </div>
                    <div className="text-lg font-bold tracking-tight">{data.length}</div>
                    <div className="text-[11px] text-muted-foreground truncate">characters</div>
                </div>

                <div className="bg-card/70 border border-border/70 rounded-xl p-2.5 shadow-xs">
                    <div className="flex items-center justify-between text-muted-foreground mb-1">
                        <span className="text-xs font-medium">Entropy</span>
                        <Cpu className="w-3.5 h-3.5 text-blue-500" />
                    </div>
                    <div className="text-lg font-bold tracking-tight">{data.entropyBits.toFixed(1)}</div>
                    <div className="text-[11px] text-muted-foreground truncate">bits of entropy</div>
                </div>

                <div className="bg-card/70 border border-border/70 rounded-xl p-2.5 shadow-xs">
                    <div className="flex items-center justify-between text-muted-foreground mb-1">
                        <span className="text-xs font-medium">Pool Size</span>
                        <Key className="w-3.5 h-3.5 text-emerald-500" />
                    </div>
                    <div className="text-lg font-bold tracking-tight">{data.poolSize}</div>
                    <div className="text-[11px] text-muted-foreground truncate">character pool</div>
                </div>

                <div className="bg-card/70 border border-border/70 rounded-xl p-2.5 shadow-xs">
                    <div className="flex items-center justify-between text-muted-foreground mb-1">
                        <span className="text-xs font-medium">Char Types</span>
                        <Shield className="w-3.5 h-3.5 text-amber-500" />
                    </div>
                    <div className="text-lg font-bold tracking-tight">
                        {[data.lowercaseCount > 0, data.uppercaseCount > 0, data.digitCount > 0, data.symbolCount > 0].filter(Boolean).length}/4
                    </div>
                    <div className="text-[11px] text-muted-foreground truncate">varieties used</div>
                </div>
            </div>

            {/* Estimated Crack Times */}
            {data.crackTimes && data.crackTimes.length > 0 && (
                <div className="bg-card/70 border border-border/70 rounded-xl p-3 shadow-xs space-y-2">
                    <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        <div className="flex items-center gap-2">
                            <Clock className="w-4 h-4 text-primary" />
                            <span>Estimated Crack Times</span>
                        </div>
                        <span className="font-normal lowercase">brute-force resistance</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                        {data.crackTimes.map((item, idx) => (
                            <div key={idx} className="p-2.5 rounded-lg bg-muted/40 border border-border/50 flex items-center justify-between gap-2">
                                <div className="min-w-0">
                                    <div className="font-medium text-foreground truncate">{item.scenario}</div>
                                    <div className="text-[10px] text-muted-foreground truncate">{item.rate}</div>
                                </div>
                                <div className={cn("text-xs font-mono shrink-0", getCrackLevelBadge(item.level))}>
                                    {item.timeDisplay}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Character Composition Breakdown */}
            <div className="bg-card/70 border border-border/70 rounded-xl p-3 shadow-xs space-y-2.5">
                <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    <div className="flex items-center gap-2">
                        <Key className="w-4 h-4 text-primary" />
                        <span>Character Composition</span>
                    </div>
                    <span className="font-normal lowercase">{data.length} total</span>
                </div>

                {/* Segmented Progress Bar */}
                <div className="h-2.5 w-full rounded-full bg-muted/60 overflow-hidden flex shadow-inner">
                    {data.lowercaseCount > 0 && (
                        <div style={{ width: `${lowerPct}%` }} className="bg-blue-500 h-full transition-all" title={`Lowercase: ${data.lowercaseCount} (${lowerPct}%)`} />
                    )}
                    {data.uppercaseCount > 0 && (
                        <div style={{ width: `${upperPct}%` }} className="bg-indigo-500 h-full transition-all" title={`Uppercase: ${data.uppercaseCount} (${upperPct}%)`} />
                    )}
                    {data.digitCount > 0 && (
                        <div style={{ width: `${digitPct}%` }} className="bg-emerald-500 h-full transition-all" title={`Digits: ${data.digitCount} (${digitPct}%)`} />
                    )}
                    {data.symbolCount > 0 && (
                        <div style={{ width: `${symbolPct}%` }} className="bg-amber-500 h-full transition-all" title={`Symbols: ${data.symbolCount} (${symbolPct}%)`} />
                    )}
                </div>

                {/* Legend Chips */}
                <div className="flex flex-wrap gap-2 text-xs">
                    <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-muted/50 border border-border/50">
                        <div className="w-2 h-2 rounded-full bg-blue-500" />
                        <span className="font-medium text-foreground">Lowercase:</span>
                        <span className="text-muted-foreground">{data.lowercaseCount}</span>
                    </div>
                    <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-muted/50 border border-border/50">
                        <div className="w-2 h-2 rounded-full bg-indigo-500" />
                        <span className="font-medium text-foreground">Uppercase:</span>
                        <span className="text-muted-foreground">{data.uppercaseCount}</span>
                    </div>
                    <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-muted/50 border border-border/50">
                        <div className="w-2 h-2 rounded-full bg-emerald-500" />
                        <span className="font-medium text-foreground">Digits:</span>
                        <span className="text-muted-foreground">{data.digitCount}</span>
                    </div>
                    <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-muted/50 border border-border/50">
                        <div className="w-2 h-2 rounded-full bg-amber-500" />
                        <span className="font-medium text-foreground">Symbols:</span>
                        <span className="text-muted-foreground">{data.symbolCount}</span>
                    </div>
                </div>
            </div>

            {/* Security Criteria Checklist */}
            {data.criteria && data.criteria.length > 0 && (
                <div className="bg-card/70 border border-border/70 rounded-xl p-3 shadow-xs space-y-2">
                    <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        <div className="flex items-center gap-2">
                            <ShieldCheck className="w-4 h-4 text-primary" />
                            <span>Security Criteria Audit</span>
                        </div>
                        <span className="font-normal lowercase">
                            {data.criteria.filter(c => c.met).length}/{data.criteria.length} passed
                        </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                        {data.criteria.map((item) => (
                            <div
                                key={item.id}
                                className={cn(
                                    "p-2 rounded-lg border flex items-center justify-between gap-2 transition-colors",
                                    item.met ? "bg-emerald-500/5 border-emerald-500/20" : "bg-muted/30 border-border/50 text-muted-foreground"
                                )}
                            >
                                <div className="min-w-0">
                                    <div className={cn("font-medium truncate", item.met ? "text-foreground" : "text-muted-foreground")}>
                                        {item.label}
                                    </div>
                                    <div className="text-[10px] text-muted-foreground truncate">{item.description}</div>
                                </div>
                                <div className={cn("p-1 rounded-full shrink-0", item.met ? "bg-emerald-500/20 text-emerald-500" : "bg-muted text-muted-foreground")}>
                                    {item.met ? <Check className="w-3.5 h-3.5" /> : <X className="w-3.5 h-3.5" />}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
