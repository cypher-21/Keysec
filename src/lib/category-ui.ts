/**
 * Shared UI utilities for category display
 * Centralizes category icons and colors to avoid duplication
 */

import type { ComponentType } from 'react';
import {
    Hash, Code, Key, FileText, Package, FileCode, KeyRound, Lock, FileCheck,
    Layers, Palette, Terminal, Calculator, Sparkles, Globe, Wand2, Brain,
    Shield, Binary, ArrowLeftRight, Image
} from 'lucide-react';

/**
 * Icon mapping for each tool category
 */
export const categoryIcons: Record<string, ComponentType<{ className?: string }>> = {
    hash: Hash,
    encoding: Code,
    cipher: Key,
    text: FileText,
    compression: Package,
    formats: FileCode,
    parsers: FileCode,
    jwt: KeyRound,
    'password-hashing': Lock,
    certificates: FileCheck,
    blockchain: Layers,
    color: Palette,
    developer: Terminal,
    math: Calculator,
    generators: Sparkles,
    networking: Globe,
    magic: Wand2,
    ai: Brain,
    security: Shield,
    forensics: Binary,
    converters: ArrowLeftRight,
    image: Image,
};

/**
 * Color mapping for each tool category (used in home page)
 */
export const categoryColors: Record<string, string> = {
    hash: 'bg-primary/10 text-primary',
    encoding: 'bg-emerald-500/10 text-emerald-500',
    cipher: 'bg-primary/10 text-primary',
    text: 'bg-orange-500/10 text-orange-500',
    compression: 'bg-primary/10 text-primary',
    formats: 'bg-teal-500/10 text-teal-500',
    parsers: 'bg-teal-500/10 text-teal-500',
    jwt: 'bg-amber-500/10 text-amber-500',
    'password-hashing': 'bg-rose-500/10 text-rose-500',
    certificates: 'bg-green-500/10 text-green-500',
    blockchain: 'bg-primary/10 text-primary',
    color: 'bg-primary/10 text-primary',
    developer: 'bg-slate-500/10 text-slate-500',
    math: 'bg-primary/10 text-primary',
    generators: 'bg-primary/10 text-primary',
    networking: 'bg-info/10 text-info',
    ai: 'bg-primary/10 text-primary',
    security: 'bg-red-500/10 text-red-500',
    forensics: 'bg-gray-500/10 text-gray-500',
    converters: 'bg-lime-500/10 text-lime-500',
    image: 'bg-primary/10 text-primary',
};
