"use client";

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { HelpCircle, Keyboard, Book, Zap, Shield, Code, Palette, Lock, Github, Coffee, Linkedin, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { motion } from 'framer-motion';

import { appVersion } from '@/lib/version';
import { GITHUB_REPO_URL, GITHUB_PROFILE_URL } from '@/lib/site';

interface HelpDialogProps {
  children?: React.ReactNode;
}

// Updated shortcuts - only showing working ones
const keyboardShortcuts = [
  {
    category: 'Navigation',
    shortcuts: [
      { key: 'Ctrl + K', description: 'Open command palette (quick search)' },
      { key: 'Esc', description: 'Close dialogs & modals' },
    ]
  },
  {
    category: 'Tool Operations',
    shortcuts: [
      { key: 'Ctrl + Enter', description: 'Execute tool' },
      { key: 'Ctrl + Shift + C', description: 'Copy output to clipboard' },
      { key: 'Enter', description: 'Select highlighted tool' },
      { key: '↑ ↓', description: 'Navigate suggestions' },
      { key: 'Tab', description: 'Navigate form fields' },
    ]
  },
];

const tips = [
  {
    icon: Zap,
    title: 'Magic Bar Detection',
    description: 'Paste any text in the Magic Bar and KeySec will automatically detect the format and suggest tools.',
    color: 'text-yellow-500 bg-yellow-500/10'
  },
  {
    icon: Code,
    title: 'Chain Tools Together',
    description: 'Copy the output from one tool and paste it into another to create multi-step transformations.',
    color: 'text-primary bg-primary/10'
  },
  {
    icon: Shield,
    title: '100% Private & Secure',
    description: 'All processing happens in your browser. Your data never leaves your device - no servers, no tracking.',
    color: 'text-emerald-500 bg-emerald-500/10'
  },
];

export function HelpDialog({ children }: HelpDialogProps) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const defaultTrigger = (
    <Button variant="ghost" size="icon" className="h-8 w-8">
      <HelpCircle className="h-4 w-4" />
    </Button>
  );

  const triggerElement = children || defaultTrigger;

  // Before mount, render the trigger without Radix Dialog wrapper
  // to avoid aria-controls ID mismatch between SSR and client
  if (!mounted) {
    return <>{triggerElement}</>;
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {triggerElement}
      </DialogTrigger>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <Book className="h-5 w-5" />
            KeySec Help & Guide
          </DialogTitle>
          <DialogDescription>
            Learn how to use KeySec efficiently with keyboard shortcuts, tips, and guides.
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="shortcuts" className="w-full">
          <TabsList className="grid w-full grid-cols-3 gap-2">
            <TabsTrigger value="shortcuts" className="flex items-center gap-2 border border-input data-[state=active]:border-primary data-[state=active]:bg-background data-[state=active]:ring-1 data-[state=active]:ring-primary transition-all shadow-sm">
              <Keyboard className="h-4 w-4" />
              Shortcuts
            </TabsTrigger>
            <TabsTrigger value="tips" className="flex items-center gap-2 border border-input data-[state=active]:border-primary data-[state=active]:bg-background data-[state=active]:ring-1 data-[state=active]:ring-primary transition-all shadow-sm">
              <Zap className="h-4 w-4" />
              Tips & Tricks
            </TabsTrigger>
            <TabsTrigger value="about" className="flex items-center gap-2 border border-input data-[state=active]:border-primary data-[state=active]:bg-background data-[state=active]:ring-1 data-[state=active]:ring-primary transition-all shadow-sm">
              <Book className="h-4 w-4" />
              About
            </TabsTrigger>
          </TabsList>

          <TabsContent value="shortcuts" className="space-y-6">
            <div className="space-y-6">
              {keyboardShortcuts.map((category, index) => (
                <motion.div
                  key={category.category}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="space-y-3"
                >
                  <h3 className="text-lg font-bold text-foreground">{category.category}</h3>
                  <div className="grid gap-2">
                    {category.shortcuts.map((shortcut, shortcutIndex) => (
                      <motion.div
                        key={shortcut.key}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: (index * 0.1) + (shortcutIndex * 0.05) }}
                        className="flex items-center justify-between py-2.5 px-4 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors border border-border/50"
                      >
                        <span className="text-sm font-medium text-foreground">{shortcut.description}</span>
                        <kbd className="px-3 py-1.5 text-xs font-bold text-foreground bg-background border border-border rounded-md shadow-sm">
                          {shortcut.key}
                        </kbd>
                      </motion.div>
                    ))}
                  </div>
                </motion.div>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="tips" className="space-y-6">
            <div className="grid gap-4">
              {tips.map((tip, index) => {
                const Icon = tip.icon;
                return (
                  <motion.div
                    key={tip.title}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className="p-5 bg-card border border-border rounded-xl hover:shadow-md transition-all"
                  >
                    <div className="flex items-start gap-4">
                      <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${tip.color.split(' ')[1]}`}>
                        <Icon className={`w-6 h-6 ${tip.color.split(' ')[0]}`} />
                      </div>
                      <div>
                        <h4 className="font-bold text-foreground text-base mb-1">{tip.title}</h4>
                        <p className="text-sm text-muted-foreground leading-relaxed">{tip.description}</p>
                      </div>
                    </div>
                  </motion.div>
                );
              })}

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="p-5 bg-primary/5 border border-primary/20 rounded-xl"
              >
                <h4 className="font-bold text-foreground mb-2">💡 Pro Tip: Batch Processing</h4>
                <p className="text-sm text-muted-foreground">
                  Many tools support batch processing. Enter multiple values separated by newlines to process them all at once!
                </p>
              </motion.div>
            </div>
          </TabsContent>

          <TabsContent value="about" className="space-y-6">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center py-8"
            >
              <h2 className="text-4xl font-black text-primary mb-3">KeySec</h2>
              <p className="text-lg text-foreground font-medium">Cryptography & Developer Toolkit</p>
              <p className="text-sm text-muted-foreground mt-2">Version {appVersion}</p>
            </motion.div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.1 }}
                className="p-4 bg-card border border-border rounded-xl flex items-start gap-4 hover:bg-accent/50 transition-colors group"
              >
                <div className="w-10 h-10 rounded-lg bg-emerald-500/10 flex items-center justify-center flex-shrink-0 group-hover:bg-emerald-500/20 transition-colors">
                  <Lock className="w-5 h-5 text-emerald-500" />
                </div>
                <div>
                  <h3 className="font-bold text-foreground text-sm mb-1">Privacy First</h3>
                  <p className="text-sm font-medium text-muted-foreground">All operations run locally in your browser. No data sent to servers.</p>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.2 }}
                className="p-4 bg-card border border-border rounded-xl flex items-start gap-4 hover:bg-accent/50 transition-colors group"
              >
                <div className="w-10 h-10 rounded-lg bg-yellow-500/10 flex items-center justify-center flex-shrink-0 group-hover:bg-yellow-500/20 transition-colors">
                  <Zap className="w-5 h-5 text-yellow-500" />
                </div>
                <div>
                  <h3 className="font-bold text-foreground text-sm mb-1">Fast & Lightweight</h3>
                  <p className="text-sm font-medium text-muted-foreground">Instant processing powered by modern web APIs. No server round-trips.</p>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3 }}
                className="p-4 bg-card border border-border rounded-xl flex items-start gap-4 hover:bg-accent/50 transition-colors group"
              >
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0 group-hover:bg-primary/20 transition-colors">
                  <Palette className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <h3 className="font-bold text-foreground text-sm mb-1">Beautiful UI</h3>
                  <p className="text-sm font-medium text-muted-foreground">Clean, modern interface with dark/light themes that follow system preference.</p>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.4 }}
                className="p-4 bg-card border border-border rounded-xl flex items-start gap-4 hover:bg-accent/50 transition-colors group"
              >
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0 group-hover:bg-primary/20 transition-colors">
                  <Github className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <h3 className="font-bold text-foreground text-sm mb-1">Open Source</h3>
                  <p className="text-sm font-medium text-muted-foreground">KeySec is free and open source (MIT). Everyone is welcome to star the repository and contribute on GitHub.</p>
                </div>
              </motion.div>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="space-y-6 pt-2"
            >
              <div className="flex flex-col items-center gap-4 pt-6 border-t border-border/50">
                <p className="text-sm text-muted-foreground font-medium">
                  Made with <span className="text-red-500">❤️</span> by Parosh
                </p>
                <div className="flex items-center gap-3">
                  <a
                    href={GITHUB_PROFILE_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center h-10 w-10 rounded-full border border-input bg-background hover:bg-accent hover:text-accent-foreground transition-colors hover:border-primary/50"
                    title="GitHub"
                  >
                    <Github className="w-5 h-5" />
                  </a>

                  <a
                    href="https://www.linkedin.com/in/parosh-sec/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center h-10 w-10 rounded-full border border-input bg-background hover:bg-accent hover:text-accent-foreground transition-colors hover:border-primary/50"
                    title="LinkedIn"
                  >
                    <Linkedin className="w-5 h-5 text-[currentColor]" />
                  </a>

                  <a
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center whitespace-nowrap text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-10 py-2 rounded-full px-4 gap-2 hover:border-primary/50"
                    href="https://buymeacoffee.com/cypher_21"
                  >
                    <Coffee className="w-4 h-4 text-orange-500" />
                    Buy me a coffee
                  </a>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-3">
                  <a
                    href={GITHUB_REPO_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center whitespace-nowrap text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 py-2 rounded-full gap-2"
                  >
                    <Star className="w-4 h-4 fill-current" />
                    Star on GitHub
                  </a>
                  <a
                    href={GITHUB_REPO_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center whitespace-nowrap text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-10 py-2 rounded-full px-4 gap-2 hover:border-primary/50"
                  >
                    <Github className="w-4 h-4" />
                    Contribute
                  </a>
                </div>
                <p className="text-xs text-muted-foreground">
                  KeySec is open source (MIT) — contributions are welcome.
                </p>

                {/* Legal Links */}
                <div className="flex items-center gap-4 text-xs text-muted-foreground mt-2">
                  <Link href="/privacy" className="hover:text-foreground transition-colors hover:underline">
                    Privacy Policy
                  </Link>
                  <span>&bull;</span>
                  <Link href="/terms" className="hover:text-foreground transition-colors hover:underline">
                    Terms of Service
                  </Link>
                </div>
              </div>
            </motion.div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}