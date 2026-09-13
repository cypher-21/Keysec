"use client";

import { useState } from 'react';
import {
  Mail,
  Phone,
  MapPin,
  CreditCard,
  Copy,
  Check,
  Download,
  Table,
  IdCard,
  Code2,
  Database,
  FileSpreadsheet,
  FileJson,
  Briefcase,
} from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { copyToClipboardSafely, downloadFile } from '@/lib/export-utils';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { FakeDataGeneratorData } from './fake-data-generator-engine';

export type { FakeDataGeneratorData };

interface FakeDataDashboardProps {
  data: FakeDataGeneratorData;
}

export function FakeDataDashboard({ data }: FakeDataDashboardProps) {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<'table' | 'cards' | 'export'>('table');
  const [exportFormat, setExportFormat] = useState<'json' | 'csv' | 'sql'>('json');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleCopy = async (text: string, label: string, key: string) => {
    const success = await copyToClipboardSafely(text);
    if (success) {
      setCopiedKey(key);
      toast({
        title: 'Copied',
        description: `${label} copied to clipboard.`,
      });
      setTimeout(() => setCopiedKey(null), 2000);
    }
  };

  const handleDownload = (format: 'json' | 'csv' | 'sql') => {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    if (format === 'json') {
      downloadFile(data.jsonOutput, `synthetic_${data.type}_${timestamp}.json`, 'application/json');
    } else if (format === 'csv') {
      downloadFile(data.csvOutput, `synthetic_${data.type}_${timestamp}.csv`, 'text/csv');
    } else if (format === 'sql') {
      downloadFile(data.sqlOutput, `synthetic_${data.type}_${timestamp}.sql`, 'application/sql');
    }
    toast({
      title: 'Downloaded',
      description: `Saved synthetic_${data.type}_${timestamp}.${format}`,
    });
  };

  return (
    <div className="space-y-3 w-full animate-fade-in">
      {/* ============================================================ */}
      {/* COMPACT TOOLBAR: TABS + QUICK EXPORT ACTIONS */}
      {/* ============================================================ */}
      <div className="flex items-center justify-between gap-2.5 flex-wrap pb-2 border-b border-border/40">
        {/* View Switcher Tabs */}
        <div className="inline-flex p-0.5 rounded-lg bg-muted/60 border border-border/60">
          <button
            type="button"
            onClick={() => setActiveTab('table')}
            className={cn(
              "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all",
              activeTab === 'table'
                ? "bg-background text-foreground shadow-xs border border-border/40"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Table className="w-3.5 h-3.5 text-primary" />
            <span>Data Table</span>
          </button>
          {(data.type === 'person' || data.type === 'cards') && (
            <button
              type="button"
              onClick={() => setActiveTab('cards')}
              className={cn(
                "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all",
                activeTab === 'cards'
                  ? "bg-background text-foreground shadow-xs border border-border/40"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <IdCard className="w-3.5 h-3.5 text-primary" />
              <span>Persona Cards</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setActiveTab('export')}
            className={cn(
              "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all",
              activeTab === 'export'
                ? "bg-background text-foreground shadow-xs border border-border/40"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Code2 className="w-3.5 h-3.5 text-primary" />
            <span>Export Code</span>
          </button>
        </div>

        {/* Dataset Summary Pill & Export Buttons */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="hidden sm:flex items-center gap-1.5 text-xs text-muted-foreground font-mono mr-1">
            <span className="font-semibold text-foreground">{data.count}</span>
            <span className="capitalize">{data.type}</span>
            <span>({data.payloadSizeKb} KB)</span>
          </div>

          <div className="flex items-center gap-1.5">
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleDownload('json')}
              className="h-7 px-2.5 text-xs gap-1 border-border/60 hover:border-primary/50"
              title="Download JSON file"
            >
              <FileJson className="w-3.5 h-3.5 text-blue-400" />
              <span>JSON</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleDownload('csv')}
              className="h-7 px-2.5 text-xs gap-1 border-border/60 hover:border-primary/50"
              title="Download CSV file"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
              <span>CSV</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleDownload('sql')}
              className="h-7 px-2.5 text-xs gap-1 border-border/60 hover:border-primary/50"
              title="Download SQL file"
            >
              <Database className="w-3.5 h-3.5 text-amber-400" />
              <span>SQL</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleCopy(data.jsonOutput, 'Full JSON Dataset', 'all-json')}
              className="h-7 px-2.5 text-xs gap-1 border-border/60 hover:border-primary/50"
              title="Copy JSON to clipboard"
            >
              {copiedKey === 'all-json' ? (
                <Check className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>Copy</span>
            </Button>
          </div>
        </div>
      </div>

      {/* ============================================================ */}
      {/* 1. TAB CONTENT: DATA TABLE (DEFAULT) */}
      {/* ============================================================ */}
      {activeTab === 'table' && (
        <Card className="border-border/50 bg-card/60 backdrop-blur-sm overflow-hidden shadow-sm">
          <div className="overflow-x-auto w-full">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="sticky top-0 z-10 bg-muted/90 backdrop-blur-xs">
                <tr className="border-b border-border/40 text-muted-foreground font-semibold">
                  <th className="py-2.5 px-3 w-10 text-center">#</th>
                  {data.type === 'person' && (
                    <>
                      <th className="py-2.5 px-3">Full Name</th>
                      <th className="py-2.5 px-3">Email</th>
                      <th className="py-2.5 px-3">Phone</th>
                      <th className="py-2.5 px-3">City / State</th>
                      <th className="py-2.5 px-3">Company & Role</th>
                      <th className="py-2.5 px-3">Test Card (Luhn)</th>
                    </>
                  )}
                  {data.type === 'names' && (
                    <>
                      <th className="py-2.5 px-3">Prefix</th>
                      <th className="py-2.5 px-3">First Name</th>
                      <th className="py-2.5 px-3">Last Name</th>
                      <th className="py-2.5 px-3">Full Name</th>
                      <th className="py-2.5 px-3">Gender</th>
                    </>
                  )}
                  {data.type === 'emails' && (
                    <>
                      <th className="py-2.5 px-3">Email Address</th>
                      <th className="py-2.5 px-3">Username Handle</th>
                      <th className="py-2.5 px-3">Person Name</th>
                    </>
                  )}
                  {data.type === 'addresses' && (
                    <>
                      <th className="py-2.5 px-3">Street Address</th>
                      <th className="py-2.5 px-3">City</th>
                      <th className="py-2.5 px-3">State</th>
                      <th className="py-2.5 px-3">Postal Code</th>
                      <th className="py-2.5 px-3">Country</th>
                    </>
                  )}
                  {data.type === 'phones' && (
                    <>
                      <th className="py-2.5 px-3">National Format</th>
                      <th className="py-2.5 px-3">E.164 Standard</th>
                      <th className="py-2.5 px-3">Associated Person</th>
                    </>
                  )}
                  {data.type === 'cards' && (
                    <>
                      <th className="py-2.5 px-3">Brand</th>
                      <th className="py-2.5 px-3">Card Number</th>
                      <th className="py-2.5 px-3">Expiry</th>
                      <th className="py-2.5 px-3">CVV</th>
                      <th className="py-2.5 px-3">Cardholder</th>
                    </>
                  )}
                  {data.type === 'companies' && (
                    <>
                      <th className="py-2.5 px-3">Company Name</th>
                      <th className="py-2.5 px-3">Department</th>
                      <th className="py-2.5 px-3">Job Title</th>
                      <th className="py-2.5 px-3">Employee</th>
                    </>
                  )}
                  {data.type === 'dates' && (
                    <>
                      <th className="py-2.5 px-3">ISO Date</th>
                      <th className="py-2.5 px-3">Age</th>
                      <th className="py-2.5 px-3">Associated Person</th>
                    </>
                  )}
                  <th className="py-2.5 px-3 text-right w-16">Copy</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/30">
                {data.records.map((person, idx) => (
                  <tr key={person.id} className="hover:bg-muted/20 transition-colors">
                    <td className="py-2.5 px-3 text-center text-muted-foreground font-mono">
                      {idx + 1}
                    </td>

                    {data.type === 'person' && (
                      <>
                        <td className="py-2.5 px-3 font-medium text-foreground whitespace-nowrap">
                          {person.fullName}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-muted-foreground whitespace-nowrap">
                          {person.email}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-muted-foreground whitespace-nowrap">
                          {person.phone}
                        </td>
                        <td className="py-2.5 px-3 text-muted-foreground whitespace-nowrap">
                          {person.city}, {person.state}
                        </td>
                        <td className="py-2.5 px-3 text-muted-foreground whitespace-nowrap">
                          {person.companyName} ({person.jobTitle})
                        </td>
                        <td className="py-2.5 px-3 font-mono text-foreground whitespace-nowrap">
                          {person.cardBrand} • {person.formattedCardNumber}
                        </td>
                      </>
                    )}

                    {data.type === 'names' && (
                      <>
                        <td className="py-2.5 px-3 text-muted-foreground">{person.title}</td>
                        <td className="py-2.5 px-3 font-medium text-foreground">{person.firstName}</td>
                        <td className="py-2.5 px-3 font-medium text-foreground">{person.lastName}</td>
                        <td className="py-2.5 px-3 text-muted-foreground">{person.fullName}</td>
                        <td className="py-2.5 px-3 text-muted-foreground">{person.gender}</td>
                      </>
                    )}

                    {data.type === 'emails' && (
                      <>
                        <td className="py-2.5 px-3 font-mono text-foreground">{person.email}</td>
                        <td className="py-2.5 px-3 font-mono text-muted-foreground">@{person.username}</td>
                        <td className="py-2.5 px-3 text-muted-foreground">{person.fullName}</td>
                      </>
                    )}

                    {data.type === 'addresses' && (
                      <>
                        <td className="py-2.5 px-3 text-foreground">{person.street}</td>
                        <td className="py-2.5 px-3 text-muted-foreground">{person.city}</td>
                        <td className="py-2.5 px-3 text-muted-foreground">{person.state}</td>
                        <td className="py-2.5 px-3 font-mono text-muted-foreground">{person.postalCode}</td>
                        <td className="py-2.5 px-3 text-muted-foreground">{person.country}</td>
                      </>
                    )}

                    {data.type === 'phones' && (
                      <>
                        <td className="py-2.5 px-3 font-mono text-foreground">{person.phone}</td>
                        <td className="py-2.5 px-3 font-mono text-muted-foreground">{person.e164Phone}</td>
                        <td className="py-2.5 px-3 text-muted-foreground">{person.fullName}</td>
                      </>
                    )}

                    {data.type === 'cards' && (
                      <>
                        <td className="py-2.5 px-3 font-semibold text-foreground">{person.cardBrand}</td>
                        <td className="py-2.5 px-3 font-mono font-medium text-foreground whitespace-nowrap">{person.formattedCardNumber}</td>
                        <td className="py-2.5 px-3 font-mono text-muted-foreground">{person.cardExpiry}</td>
                        <td className="py-2.5 px-3 font-mono text-muted-foreground">{person.cardCvv}</td>
                        <td className="py-2.5 px-3 text-muted-foreground">{person.fullName}</td>
                      </>
                    )}

                    {data.type === 'companies' && (
                      <>
                        <td className="py-2.5 px-3 font-semibold text-foreground">{person.companyName}</td>
                        <td className="py-2.5 px-3 text-muted-foreground">{person.department}</td>
                        <td className="py-2.5 px-3 text-foreground">{person.jobTitle}</td>
                        <td className="py-2.5 px-3 text-muted-foreground">{person.fullName}</td>
                      </>
                    )}

                    {data.type === 'dates' && (
                      <>
                        <td className="py-2.5 px-3 font-mono text-foreground">{person.dobIso}</td>
                        <td className="py-2.5 px-3 font-mono text-muted-foreground">{person.age}y</td>
                        <td className="py-2.5 px-3 text-muted-foreground">{person.fullName}</td>
                      </>
                    )}

                    <td className="py-2.5 px-3 text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          handleCopy(
                            JSON.stringify(person, null, 2),
                            `Record #${idx + 1}`,
                            `row-${person.id}`
                          )
                        }
                        className="h-6 w-6 p-0 text-muted-foreground hover:text-foreground"
                        title="Copy record JSON"
                      >
                        {copiedKey === `row-${person.id}` ? (
                          <Check className="w-3 h-3 text-emerald-400" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* ============================================================ */}
      {/* 2. TAB CONTENT: PERSONA CARDS (SINGLE COLUMN STACK) */}
      {/* ============================================================ */}
      {activeTab === 'cards' && (
        <div className="flex flex-col gap-3.5 w-full">
          {data.records.map((person) => (
            <Card
              key={person.id}
              className="border-border/50 bg-card/70 backdrop-blur-sm shadow-xs hover:border-primary/40 transition-colors w-full"
            >
              <CardHeader className="p-3.5 pb-2.5 border-b border-border/30">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-primary/10 border border-primary/25 text-primary flex items-center justify-center font-bold text-xs shrink-0">
                      {person.initials}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-sm text-foreground">
                          {person.fullName}
                        </span>
                        <span className="text-[11px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground font-mono">
                          {person.gender}, {person.age} yrs
                        </span>
                        <span className="text-[11px] px-1.5 py-0.5 rounded bg-muted/60 text-muted-foreground font-mono">
                          DOB: {person.dobIso}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-1 flex-wrap">
                        <Briefcase className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                        <span className="font-medium text-foreground/90">{person.jobTitle}</span>
                        <span className="text-border">•</span>
                        <span>{person.department}</span>
                        <span className="text-border">•</span>
                        <span className="text-foreground/80">{person.companyName}</span>
                      </div>
                    </div>
                  </div>

                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      handleCopy(JSON.stringify(person, null, 2), `Persona ${person.fullName}`, `card-${person.id}`)
                    }
                    className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground gap-1 border border-border/40 hover:border-border"
                    title="Copy Persona JSON"
                  >
                    {copiedKey === `card-${person.id}` ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span className="hidden sm:inline">Copy JSON</span>
                  </Button>
                </div>
              </CardHeader>

              <CardContent className="p-3.5 space-y-2.5 text-xs">
                {/* Contact & Location Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                  <div className="flex items-center justify-between p-2 rounded bg-muted/25 border border-border/30">
                    <div className="flex items-center gap-2 min-w-0">
                      <Mail className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                      <span className="font-mono text-xs text-foreground truncate">{person.email}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy(person.email, 'Email', `email-${person.id}`)}
                      className="text-muted-foreground hover:text-foreground ml-1 p-0.5 shrink-0"
                      title="Copy Email"
                    >
                      {copiedKey === `email-${person.id}` ? (
                        <Check className="w-3 h-3 text-emerald-400" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                    </button>
                  </div>

                  <div className="flex items-center justify-between p-2 rounded bg-muted/25 border border-border/30">
                    <div className="flex items-center gap-2 min-w-0">
                      <Phone className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span className="font-mono text-xs text-foreground truncate">{person.phone}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy(person.phone, 'Phone', `phone-${person.id}`)}
                      className="text-muted-foreground hover:text-foreground ml-1 p-0.5 shrink-0"
                      title="Copy Phone"
                    >
                      {copiedKey === `phone-${person.id}` ? (
                        <Check className="w-3 h-3 text-emerald-400" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                    </button>
                  </div>

                  <div className="flex items-center justify-between p-2 rounded bg-muted/25 border border-border/30">
                    <div className="flex items-center gap-2 min-w-0">
                      <MapPin className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                      <span className="text-xs text-muted-foreground truncate" title={person.fullAddress}>
                        {person.fullAddress}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy(person.fullAddress, 'Address', `addr-${person.id}`)}
                      className="text-muted-foreground hover:text-foreground ml-1 p-0.5 shrink-0"
                      title="Copy Address"
                    >
                      {copiedKey === `addr-${person.id}` ? (
                        <Check className="w-3 h-3 text-emerald-400" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Test Credit Card Strip (Unmasked) */}
                <div className="flex items-center justify-between bg-muted/30 p-2.5 rounded-md border border-border/40 flex-wrap gap-2">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <div className="p-1.5 rounded bg-primary/10 text-primary border border-primary/20 shrink-0">
                      <CreditCard className="w-4 h-4" />
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-xs text-foreground">{person.cardBrand}</span>
                      <span className="text-[10px] px-1.5 py-0.2 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-mono">
                        Luhn Valid
                      </span>
                      <span className="font-mono text-xs font-medium text-foreground tracking-wider px-1.5 py-0.5 bg-background rounded border border-border/50">
                        {person.formattedCardNumber}
                      </span>
                      <span className="font-mono text-xs text-muted-foreground">
                        Exp: <span className="text-foreground">{person.cardExpiry}</span>
                      </span>
                      <span className="font-mono text-xs text-muted-foreground">
                        CVV: <span className="text-foreground">{person.cardCvv}</span>
                      </span>
                    </div>
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleCopy(person.cardNumber, 'Card Number', `cardnum-${person.id}`)}
                    className="h-7 px-2.5 text-xs text-muted-foreground hover:text-foreground gap-1 border-border/60 shrink-0"
                    title="Copy Full Card Number"
                  >
                    {copiedKey === `cardnum-${person.id}` ? (
                      <Check className="w-3 h-3 text-emerald-400" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                    <span>Copy Card</span>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* ============================================================ */}
      {/* 3. TAB CONTENT: EXPORT CODE */}
      {/* ============================================================ */}
      {activeTab === 'export' && (
        <Card className="border-border/50 bg-card/60 backdrop-blur-sm shadow-xs overflow-hidden">
          <CardHeader className="p-3 pb-2 border-b border-border/30 flex flex-row items-center justify-between">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setExportFormat('json')}
                className={cn(
                  "px-2.5 py-1 rounded text-xs font-mono font-medium transition-all",
                  exportFormat === 'json'
                    ? "bg-primary/15 text-primary border border-primary/30"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                JSON ({data.count} items)
              </button>
              <button
                type="button"
                onClick={() => setExportFormat('csv')}
                className={cn(
                  "px-2.5 py-1 rounded text-xs font-mono font-medium transition-all",
                  exportFormat === 'csv'
                    ? "bg-primary/15 text-primary border border-primary/30"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                RFC 4180 CSV
              </button>
              <button
                type="button"
                onClick={() => setExportFormat('sql')}
                className={cn(
                  "px-2.5 py-1 rounded text-xs font-mono font-medium transition-all",
                  exportFormat === 'sql'
                    ? "bg-primary/15 text-primary border border-primary/30"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                SQL INSERT
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleDownload(exportFormat)}
                className="h-6 px-2 text-xs gap-1"
              >
                <Download className="w-3 h-3" />
                <span>.{exportFormat}</span>
              </Button>
              <Button
                variant="default"
                size="sm"
                onClick={() => {
                  const content =
                    exportFormat === 'json'
                      ? data.jsonOutput
                      : exportFormat === 'csv'
                      ? data.csvOutput
                      : data.sqlOutput;
                  handleCopy(content, `${exportFormat.toUpperCase()} Export`, `exp-${exportFormat}`);
                }}
                className="h-6 px-2 text-xs gap-1"
              >
                {copiedKey === `exp-${exportFormat}` ? (
                  <Check className="w-3 h-3 text-emerald-400" />
                ) : (
                  <Copy className="w-3 h-3" />
                )}
                <span>Copy</span>
              </Button>
            </div>
          </CardHeader>

          <CardContent className="p-0">
            <pre className="p-3 text-xs font-mono text-muted-foreground bg-muted/20 overflow-x-auto leading-relaxed">
              {exportFormat === 'json' && data.jsonOutput}
              {exportFormat === 'csv' && data.csvOutput}
              {exportFormat === 'sql' && data.sqlOutput}
            </pre>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
