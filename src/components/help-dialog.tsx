"use client";

import { useState } from 'react';
import { HelpCircle, Keyboard, Book, Zap } from 'lucide-react';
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
import { keyboardShortcutsHelp } from '@/hooks/use-keyboard-shortcuts';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { appVersion } from '@/lib/version';

interface HelpDialogProps {
  children?: React.ReactNode;
}

export function HelpDialog({ children }: HelpDialogProps) {
  const [open, setOpen] = useState(false);

  const defaultTrigger = (
    <Button variant="ghost" size="icon" className="h-8 w-8">
      <HelpCircle className="h-4 w-4" />
    </Button>
  );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {children || defaultTrigger}
      </DialogTrigger>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Book className="h-5 w-5" />
            Keyora Help & Guide
          </DialogTitle>
          <DialogDescription>
            Learn how to use Keyora efficiently with keyboard shortcuts, tips, and guides.
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="shortcuts" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="shortcuts" className="flex items-center gap-2">
              <Keyboard className="h-4 w-4" />
              Shortcuts
            </TabsTrigger>
            <TabsTrigger value="tips" className="flex items-center gap-2">
              <Zap className="h-4 w-4" />
              Tips & Tricks
            </TabsTrigger>
            <TabsTrigger value="about" className="flex items-center gap-2">
              <Book className="h-4 w-4" />
              About
            </TabsTrigger>
          </TabsList>

          <TabsContent value="shortcuts" className="space-y-6">
            <div className="space-y-6">
              {keyboardShortcutsHelp.map((category, index) => (
                <motion.div
                  key={category.category}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="space-y-3"
                >
                  <h3 className="text-lg font-semibold">{category.category}</h3>
                  <div className="grid gap-2">
                    {category.shortcuts.map((shortcut, shortcutIndex) => (
                      <motion.div
                        key={shortcut.key}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: (index * 0.1) + (shortcutIndex * 0.05) }}
                        className="flex items-center justify-between py-2 px-3 rounded-lg hover:bg-muted/50 transition-colors"
                      >
                        <span className="text-sm">{shortcut.description}</span>
                        <kbd className="px-2 py-1 text-xs font-semibold text-muted-foreground bg-muted border border-border rounded">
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
            <div className="grid gap-6">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-4"
              >
                <h3 className="text-lg font-semibold">Magic Bar Tips</h3>
                <div className="grid gap-3">
                  <div className="flex items-start gap-3 p-3 rounded-lg bg-muted/30">
                    <div className="w-2 h-2 rounded-full bg-primary mt-2 flex-shrink-0" />
                    <div>
                      <div className="font-medium text-sm">Smart Detection</div>
                      <div className="text-sm text-muted-foreground">
                        Paste any encoded text and get instant suggestions. Works with Base64, Hex, URL encoding, and more.
                      </div>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 p-3 rounded-lg bg-muted/30">
                    <div className="w-2 h-2 rounded-full bg-info mt-2 flex-shrink-0" />
                    <div>
                      <div className="font-medium text-sm">Pattern Recognition</div>
                      <div className="text-sm text-muted-foreground">
                        The Magic Bar analyzes patterns like hash lengths, character sets, and encoding markers.
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="space-y-4"
              >
                <h3 className="text-lg font-semibold">Workflow Tips</h3>
                <div className="grid gap-3">
                  <div className="flex items-start gap-3 p-3 rounded-lg bg-muted/30">
                    <div className="w-2 h-2 rounded-full bg-success mt-2 flex-shrink-0" />
                    <div>
                      <div className="font-medium text-sm">Chain Operations</div>
                      <div className="text-sm text-muted-foreground">
                        Copy output from one tool and paste into another for complex transformations.
                      </div>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 p-3 rounded-lg bg-muted/30">
                    <div className="w-2 h-2 rounded-full bg-warning mt-2 flex-shrink-0" />
                    <div>
                      <div className="font-medium text-sm">Favorites</div>
                      <div className="text-sm text-muted-foreground">
                        Star your most-used tools for quick access from the sidebar.
                      </div>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 p-3 rounded-lg bg-muted/30">
                    <div className="w-2 h-2 rounded-full bg-info mt-2 flex-shrink-0" />
                    <div>
                      <div className="font-medium text-sm">Real-time Processing</div>
                      <div className="text-sm text-muted-foreground">
                        Most tools process your input in real-time as you type for instant results.
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="space-y-4"
              >
                <h3 className="text-lg font-semibold">Security & Privacy</h3>
                <div className="grid gap-3">
                  <div className="flex items-start gap-3 p-3 rounded-lg bg-success/10 border border-success/20">
                    <div className="w-2 h-2 rounded-full bg-success mt-2 flex-shrink-0" />
                    <div>
                      <div className="font-medium text-sm">Client-Side Processing</div>
                      <div className="text-sm text-muted-foreground">
                        All operations happen in your browser. Your data never leaves your device.
                      </div>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 p-3 rounded-lg bg-success/10 border border-success/20">
                    <div className="w-2 h-2 rounded-full bg-success mt-2 flex-shrink-0" />
                    <div>
                      <div className="font-medium text-sm">No Logging</div>
                      <div className="text-sm text-muted-foreground">
                        We don&apos;t log, store, or transmit any of your input data or results.
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="space-y-4"
              >
                <h3 className="text-lg font-semibold">Tool Layout & Parameters</h3>
                <div className="grid gap-3">
                  <div className="flex items-start gap-3 p-3 rounded-lg bg-muted/30">
                    <div className="w-2 h-2 rounded-full bg-primary mt-2 flex-shrink-0" />
                    <div>
                      <div className="font-medium text-sm">Input first, then Parameters</div>
                      <div className="text-sm text-muted-foreground">
                        Each tool shows primary text areas at the top and a labeled <span className="font-medium">Parameters</span> section below for keys and options.
                      </div>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 p-3 rounded-lg bg-muted/30">
                    <div className="w-2 h-2 rounded-full bg-info mt-2 flex-shrink-0" />
                    <div>
                      <div className="font-medium text-sm">Single-line keys with more width</div>
                      <div className="text-sm text-muted-foreground">
                        Key fields are one-line rectangular inputs and span the full row for better horizontal space.
                      </div>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 p-3 rounded-lg bg-muted/30">
                    <div className="w-2 h-2 rounded-full bg-warning mt-2 flex-shrink-0" />
                    <div>
                      <div className="font-medium text-sm">Scrollable input panel (no tiny inner scrollbars)</div>
                      <div className="text-sm text-muted-foreground">
                        The left panel scrolls if needed so parameters never get hidden by large text areas.
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.35 }}
                className="space-y-4"
              >
                <h3 className="text-lg font-semibold">Tool Updates</h3>
                <div className="grid gap-3">
                  <div className="flex items-start gap-3 p-3 rounded-lg bg-muted/30">
                    <div className="w-2 h-2 rounded-full bg-primary mt-2 flex-shrink-0" />
                    <div>
                      <div className="font-medium text-sm">New Hashes</div>
                      <div className="text-sm text-muted-foreground">
                        Added <span className="font-medium">BLAKE2b</span> and <span className="font-medium">BLAKE2s</span> with high-performance implementations.
                      </div>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 p-3 rounded-lg bg-muted/30">
                    <div className="w-2 h-2 rounded-full bg-warning mt-2 flex-shrink-0" />
                    <div>
                      <div className="font-medium text-sm">Removed Unsupported</div>
                      <div className="text-sm text-muted-foreground">
                        <span className="font-medium">MD2</span> was removed due to lack of runtime support to avoid errors.
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>
          </TabsContent>

          <TabsContent value="about" className="space-y-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              <div className="text-center space-y-4">
                <div className="text-2xl font-bold text-gradient">Keyora</div>
                <p className="text-muted-foreground">
                  Next-Generation Cryptographic Toolkit
                </p>
                <div className="text-sm text-muted-foreground">Version {appVersion}</div>
              </div>

              <div className="space-y-4">
                <h3 className="text-lg font-semibold">Features</h3>
                <div className="grid gap-2 text-sm">
                  <div className="flex items-center gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-primary" />
                    <span>50+ cryptographic and encoding tools</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-primary" />
                    <span>AI-powered input detection and suggestions</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-primary" />
                    <span>Real-time processing and instant results</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-primary" />
                    <span>Dark/Light theme with system preference</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-primary" />
                    <span>Mobile-optimized responsive design</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-primary" />
                    <span>Keyboard shortcuts for power users</span>
                  </div>
                </div>
              </div>
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">Technology Stack</h3>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <div className="font-medium mb-2">Frontend</div>
                    <div className="space-y-1 text-muted-foreground">
                      <div>• Next.js 15</div>
                      <div>• React 19</div>
                      <div>• TypeScript</div>
                      <div>• Tailwind CSS</div>
                      <div>• Framer Motion</div>
                    </div>
                  </div>
                  <div>
                    <div className="font-medium mb-2">Libraries</div>
                    <div className="space-y-1 text-muted-foreground">
                      <div>• CryptoJS</div>
                      <div>• js-base64</div>
                      <div>• Radix UI</div>
                      <div>• Lucide Icons</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Credits */}
              <div className="pt-2">
                <div className="text-center space-y-3">
                  <p className="text-sm text-muted-foreground">
                    This website is developed by Parosh.
                  </p>
                  <Button asChild variant="outline" className="rounded-full px-4">
                    <Link href="https://buymeacoffee.com/cypher_21" target="_blank" rel="noopener noreferrer">
                      <span role="img" aria-label="coffee" className="mr-1">☕</span>
                      Buy me a coffee
                    </Link>
                  </Button>
                </div>
              </div>
            </motion.div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}