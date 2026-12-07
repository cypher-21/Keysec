"use client";

import { useMemo, useState } from 'react';
import { Check, Copy, Info, Shield } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { copyToClipboardSafely } from '@/lib/export-utils';
import { useToast } from '@/hooks/use-toast';
import type { ResultCheatsheet } from '@/core/presentation';

interface SecurityCheatsheetDashboardProps {
  data: ResultCheatsheet;
}

export function SecurityCheatsheetDashboard({ data }: SecurityCheatsheetDashboardProps) {
  const { toast } = useToast();
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const context = data.context ?? [];
  const sections = useMemo(
    () => data.sections.filter(section => section.items.length > 0),
    [data.sections]
  );
  const totalItems = useMemo(
    () => sections.reduce((sum, section) => sum + section.items.length, 0),
    [sections]
  );

  const handleCopy = async (text: string, id: string, description: string) => {
    const ok = await copyToClipboardSafely(text);
    if (!ok) {
      toast({ variant: 'destructive', title: 'Copy failed', description: 'Unable to copy to clipboard' });
      return;
    }
    setCopiedId(id);
    toast({ variant: 'success', title: 'Copied', description });
    setTimeout(() => setCopiedId(current => (current === id ? null : current)), 2000);
  };

  const copyAll = () => {
    const text = sections
      .map(section => `${section.title}\n${section.items.join('\n')}`)
      .join('\n\n');
    void handleCopy(text, 'all', `${totalItems} payload${totalItems === 1 ? '' : 's'} copied`);
  };

  return (
    <div className="space-y-4 p-1 text-foreground animate-fade-in">
      <div className="rounded-xl border border-border/70 bg-card p-4 shadow-xs">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 shrink-0 text-primary" />
              <h3 className="text-base font-semibold tracking-tight">{data.title}</h3>
            </div>
            {context.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {context.map(item => (
                  <span
                    key={`${item.label}-${item.value}`}
                    className="inline-flex max-w-full items-center gap-1 rounded-md border border-border/70 bg-muted/50 px-2 py-0.5 text-xs"
                  >
                    <span className="text-muted-foreground">{item.label}:</span>
                    <span className="truncate font-medium text-foreground">{item.value}</span>
                  </span>
                ))}
              </div>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <span className="rounded-md border border-border/70 bg-muted/40 px-2 py-1 text-xs font-medium text-muted-foreground">
              {totalItems} payload{totalItems === 1 ? '' : 's'}
            </span>
            <Button
              variant="outline"
              size="sm"
              className="h-8 text-xs"
              onClick={copyAll}
              disabled={totalItems === 0}
            >
              {copiedId === 'all' ? (
                <Check className="mr-1.5 h-3.5 w-3.5 text-emerald-500" />
              ) : (
                <Copy className="mr-1.5 h-3.5 w-3.5" />
              )}
              Copy all
            </Button>
          </div>
        </div>
      </div>

      {sections.length === 0 ? (
        <p className="rounded-md border border-border/70 bg-muted/30 p-3 text-sm text-muted-foreground">
          No payloads are available for this selection.
        </p>
      ) : (
        <div className="space-y-3">
          {sections.map((section, sectionIndex) => {
            const sectionCopyId = `section-${sectionIndex}`;
            return (
              <section
                key={`${section.title}-${sectionIndex}`}
                className="overflow-hidden rounded-xl border border-border/70 bg-card shadow-xs"
              >
                <div className="flex items-center justify-between gap-3 border-b border-border/70 bg-muted/30 px-3 py-2">
                  <div className="min-w-0">
                    <h4 className="truncate text-sm font-semibold">{section.title}</h4>
                    {section.description && (
                      <p className="text-xs text-muted-foreground">{section.description}</p>
                    )}
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="text-xs text-muted-foreground">{section.items.length}</span>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 px-2 text-xs"
                      onClick={() =>
                        void handleCopy(
                          section.items.join('\n'),
                          sectionCopyId,
                          `${section.title} copied`
                        )
                      }
                      aria-label={`Copy ${section.title}`}
                    >
                      {copiedId === sectionCopyId ? (
                        <Check className="h-3.5 w-3.5 text-emerald-500" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      <span className="ml-1 hidden sm:inline">Copy</span>
                    </Button>
                  </div>
                </div>
                <ul className="divide-y divide-border/60">
                  {section.items.map((item, itemIndex) => {
                    const itemCopyId = `${sectionIndex}-${itemIndex}`;
                    return (
                      <li key={itemCopyId} className="group flex items-start gap-2 px-3 py-2">
                        <code className="min-w-0 flex-1 whitespace-pre-wrap break-all font-mono text-xs leading-relaxed text-foreground sm:text-sm">
                          {item}
                        </code>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 w-7 shrink-0 p-0 text-muted-foreground opacity-70 transition-opacity hover:text-foreground group-hover:opacity-100"
                          onClick={() => void handleCopy(item, itemCopyId, 'Payload copied')}
                          aria-label={`Copy payload ${itemIndex + 1} from ${section.title}`}
                        >
                          {copiedId === itemCopyId ? (
                            <Check className="h-3.5 w-3.5 text-emerald-500" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </Button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
      )}

      {data.note && (
        <div className="flex items-start gap-2 rounded-xl border border-border/70 bg-muted/30 p-3 text-sm text-muted-foreground">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <p className="whitespace-pre-wrap">{data.note}</p>
        </div>
      )}
    </div>
  );
}
