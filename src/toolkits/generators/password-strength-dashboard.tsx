"use client";

import { Check, X } from 'lucide-react';
import { StatRows } from './simple-dashboard';

export interface PasswordCriteriaItem {
    id: string;
    label: string;
    met: boolean;
    description: string;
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
    warnings: string[];
    suggestions: string[];
}

interface PasswordStrengthDashboardProps {
    data: PasswordStrengthData;
}

export function PasswordStrengthDashboard({ data }: PasswordStrengthDashboardProps) {
    return (
        <div className="space-y-4">
            <div>
                <span className="text-3xl font-bold tracking-tight text-foreground">{data.grade}</span>
                <span className="ml-2 text-sm text-muted-foreground">score {Math.round(data.score)}/100</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-muted">
                <div className="h-full rounded-full bg-primary" style={{ width: `${Math.max(0, Math.min(100, data.score))}%` }} />
            </div>
            <StatRows
                rows={[
                    ['Entropy', `${Math.round(data.entropyBits)} bits`],
                    ['Length', data.length],
                    ['Characters', `lower ${data.lowercaseCount}, upper ${data.uppercaseCount}, digits ${data.digitCount}, symbols ${data.symbolCount}`],
                ]}
            />
            {data.warnings.length > 0 && (
                <div className="space-y-1">
                    {data.warnings.map((warning) => (
                        <p key={warning} className="text-sm text-destructive">{warning}</p>
                    ))}
                </div>
            )}
            {data.suggestions.length > 0 && (
                <ul className="list-inside list-disc space-y-1 text-sm text-muted-foreground">
                    {data.suggestions.map((suggestion) => (
                        <li key={suggestion}>{suggestion}</li>
                    ))}
                </ul>
            )}
            <ul className="space-y-1.5">
                {data.criteria.map((item) => (
                    <li key={item.id} className="flex items-center gap-2 text-sm">
                        {item.met ? <Check className="h-4 w-4 shrink-0 text-primary" /> : <X className="h-4 w-4 shrink-0 text-muted-foreground" />}
                        <span className={item.met ? 'text-foreground' : 'text-muted-foreground'}>{item.label}</span>
                    </li>
                ))}
            </ul>
        </div>
    );
}
