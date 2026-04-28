"use client";

import Link from 'next/link';
import { Home, Search, ArrowRight, Shield, ShieldAlert, Moon, Sun } from 'lucide-react';
import { useTheme } from '@/components/theme-provider';

const popularTools = [
  { name: 'Base64 Encode', href: '/tools/base64-encode' },
  { name: 'SHA-256 Hash', href: '/tools/sha256' },
  { name: 'JWT Decoder', href: '/tools/jwt-decode' },
  { name: 'URL Encoder', href: '/tools/url-encode' },
  { name: 'JSON Formatter', href: '/tools/json-formatter' },
  { name: 'MD5 Hash', href: '/tools/md5' },
];

export default function NotFound() {
  const { theme, setTheme, mounted } = useTheme();
  const cycleTheme = () => setTheme(theme === 'dark' ? 'light' : 'dark');
  const ThemeIcon = mounted ? (theme === 'dark' ? Moon : Sun) : Sun;

  return (
    <div className="min-h-screen flex flex-col bg-background relative">
      {/* Theme Toggle Header */}
      <header className="absolute top-0 right-0 p-4 z-10">
        <button
          onClick={cycleTheme}
          className="flex items-center justify-center w-10 h-10 rounded-xl border border-border bg-card hover:bg-accent transition-all shadow-sm"
          title="Toggle theme"
        >
          {mounted ? <ThemeIcon className="h-4 w-4 text-foreground" /> : <Sun className="h-4 w-4 text-foreground" />}
        </button>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-16">
        <div className="max-w-xl w-full text-center space-y-8">
          {/* Animated 404 badge */}
          <div className="flex justify-center">
            <div className="relative">
              <div className="w-24 h-24 rounded-2xl bg-primary/10 flex items-center justify-center animate-glow">
                <ShieldAlert className="w-12 h-12 text-primary" />
              </div>
            </div>
          </div>

          {/* Error text */}
          <div className="space-y-3">
            <h1 className="text-6xl font-black text-foreground tracking-tight">
              404
            </h1>
            <p className="text-xl font-semibold text-foreground">
              Page Not Found
            </p>
            <p className="text-muted-foreground max-w-md mx-auto">
              The page you&apos;re looking for doesn&apos;t exist or has been moved.
              Let&apos;s get you back on track.
            </p>
          </div>

          {/* Action buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl border border-border bg-card hover:bg-accent transition-all font-medium text-foreground"
            >
              <Home className="w-4 h-4" />
              Go Home
            </Link>
            <Link
              href="/tools"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl border border-border bg-card hover:bg-accent transition-all font-medium text-foreground"
            >
              <Search className="w-4 h-4" />
              Browse Tools
            </Link>
          </div>

          {/* Popular tools */}
          <div className="pt-4">
            <p className="text-sm font-medium text-muted-foreground mb-4">
              Or try one of these popular tools:
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              {popularTools.map((tool) => (
                <Link
                  key={tool.href}
                  href={tool.href}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm border border-border bg-card hover:bg-accent hover:border-primary/40 transition-all text-muted-foreground hover:text-foreground"
                >
                  {tool.name}
                  <ArrowRight className="w-3 h-3" />
                </Link>
              ))}
            </div>
          </div>

          {/* Branding */}
          <div className="pt-6 flex items-center justify-center gap-2 text-sm text-muted-foreground">
            <Shield className="w-4 h-4 text-primary" />
            <span className="font-medium">KeySec</span>
            <span>— 290+ Cryptographic Tools</span>
          </div>
        </div>
      </main>
    </div>
  );
}
