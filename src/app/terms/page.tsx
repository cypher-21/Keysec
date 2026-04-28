import type { Metadata } from 'next';
import Link from 'next/link';
import { FileText, ArrowLeft } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Terms of Service',
  description: 'KeySec terms of service. Understanding your rights and responsibilities when using KeySec cryptographic toolkit.',
  alternates: {
    canonical: '/terms',
  },
};

export default function TermsOfServicePage() {
  return (
    <div className="min-h-[80vh] flex flex-col bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b border-border bg-background/80 backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center gap-3">
          <Link
            href="/"
            className="flex items-center gap-2 px-3 py-2 rounded-xl border border-border bg-background hover:bg-accent hover:border-primary/50 transition-all text-sm font-medium shadow-sm"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back</span>
          </Link>
          <div className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-primary" />
            <h1 className="text-lg font-bold text-foreground">Terms of Service</h1>
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="flex-1 max-w-5xl mx-auto px-4 py-12 w-full">
        <div className="bg-card border border-border rounded-2xl p-6 sm:p-10 md:p-12 shadow-sm">
          <div className="prose prose-neutral dark:prose-invert max-w-none">
          <p className="text-lg text-muted-foreground mb-8">
            Last updated: April 28, 2026
          </p>

          <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-5 mb-8">
            <div className="flex items-start gap-3">
              <FileText className="w-6 h-6 text-blue-500 mt-0.5 flex-shrink-0" />
              <div>
                <h2 className="text-base font-semibold text-foreground mt-0 mb-1">Summary</h2>
                <p className="text-sm text-muted-foreground mb-0">
                  KeySec is a free tool provided as-is. You&apos;re free to use it for any purpose.
                  We&apos;re not responsible for how you use the output. Don&apos;t use it for illegal activities.
                </p>
              </div>
            </div>
          </div>

          <section className="space-y-8">
            <div>
              <h2 className="text-xl font-bold text-foreground border-b border-border pb-2">1. Acceptance of Terms</h2>
              <p className="text-muted-foreground mt-4">
                By accessing or using KeySec (&quot;the Service&quot;), available at{' '}
                <a href="https://keysec.in" className="text-primary hover:underline">keysec.in</a>,
                you agree to be bound by these Terms of Service. If you do not agree to these terms,
                please do not use the Service.
              </p>
            </div>

            <div>
              <h2 className="text-xl font-bold text-foreground border-b border-border pb-2">2. Description of Service</h2>
              <p className="text-muted-foreground mt-4">
                KeySec is a free, browser-based cryptographic toolkit that provides tools for:
              </p>
              <ul className="text-muted-foreground space-y-1">
                <li>Hashing (MD5, SHA-1, SHA-256, SHA-512, etc.)</li>
                <li>Encoding and decoding (Base64, Hex, Binary, URL, etc.)</li>
                <li>Encryption and decryption (AES, DES, etc.)</li>
                <li>Data format conversion (JSON, XML, YAML, CSV, etc.)</li>
                <li>Security analysis and testing tools</li>
                <li>Developer utilities</li>
                <li>And various other cryptographic and text processing operations</li>
              </ul>
              <p className="text-muted-foreground">
                All processing is performed entirely within your web browser. No data is transmitted to any server.
              </p>
            </div>

            <div>
              <h2 className="text-xl font-bold text-foreground border-b border-border pb-2">3. Free Use</h2>
              <p className="text-muted-foreground mt-4">
                KeySec is provided free of charge. There are no premium tiers, subscriptions, or hidden fees.
                You may use the Service for personal, educational, or commercial purposes without restriction.
              </p>
            </div>

            <div>
              <h2 className="text-xl font-bold text-foreground border-b border-border pb-2">4. Acceptable Use</h2>
              <p className="text-muted-foreground mt-4">
                You agree <strong className="text-foreground">not</strong> to use KeySec:
              </p>
              <ul className="text-muted-foreground space-y-1">
                <li>For any unlawful purpose or in violation of applicable laws</li>
                <li>To generate content intended to facilitate cyberattacks against systems you do not own or have explicit permission to test</li>
                <li>To circumvent security controls in violation of applicable laws</li>
                <li>In any way that could damage, disable, or impair the Service</li>
              </ul>
              <p className="text-muted-foreground">
                <strong className="text-foreground">Security testing tools</strong> (XSS payloads, SQL injection cheat sheets, reverse shell generators, etc.)
                are provided exclusively for authorized penetration testing, security research, and educational purposes. You are solely responsible for
                ensuring you have proper authorization before using these tools against any system.
              </p>
            </div>

            <div>
              <h2 className="text-xl font-bold text-foreground border-b border-border pb-2">5. Disclaimer of Warranties</h2>
              <p className="text-muted-foreground mt-4">
                THE SERVICE IS PROVIDED &quot;AS IS&quot; AND &quot;AS AVAILABLE&quot; WITHOUT WARRANTIES OF ANY KIND,
                EITHER EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO:
              </p>
              <ul className="text-muted-foreground space-y-1">
                <li>Accuracy or correctness of cryptographic outputs</li>
                <li>Fitness for a particular purpose</li>
                <li>Uninterrupted or error-free operation</li>
                <li>Security of any specific cryptographic implementation</li>
              </ul>
              <p className="text-muted-foreground">
                While we strive for accuracy, you should <strong className="text-foreground">independently verify</strong> any
                cryptographic output before using it in security-critical applications. Do not rely solely on
                KeySec for production security operations.
              </p>
            </div>

            <div>
              <h2 className="text-xl font-bold text-foreground border-b border-border pb-2">6. Limitation of Liability</h2>
              <p className="text-muted-foreground mt-4">
                To the maximum extent permitted by law, KeySec and its creators shall not be liable for any
                indirect, incidental, special, consequential, or punitive damages, including but not limited to:
              </p>
              <ul className="text-muted-foreground space-y-1">
                <li>Loss of data or data corruption</li>
                <li>Security breaches resulting from misuse or reliance on tool outputs</li>
                <li>Financial losses arising from use of the Service</li>
                <li>Any damages arising from unauthorized use of security testing tools</li>
              </ul>
            </div>

            <div>
              <h2 className="text-xl font-bold text-foreground border-b border-border pb-2">7. Intellectual Property</h2>
              <p className="text-muted-foreground mt-4">
                The KeySec brand, design, and original source code are the intellectual property of the creator.
                Outputs generated by the tools belong to you — we claim no ownership over any data you process.
              </p>
            </div>

            <div>
              <h2 className="text-xl font-bold text-foreground border-b border-border pb-2">8. Modifications</h2>
              <p className="text-muted-foreground mt-4">
                We reserve the right to modify or discontinue the Service at any time without notice. We may also
                update these Terms of Service from time to time. Continued use of the Service after changes
                constitutes acceptance of the updated terms.
              </p>
            </div>

            <div>
              <h2 className="text-xl font-bold text-foreground border-b border-border pb-2">9. Governing Law</h2>
              <p className="text-muted-foreground mt-4">
                These Terms shall be governed by and construed in accordance with applicable laws. Any disputes
                arising from the use of the Service shall be resolved through appropriate legal channels.
              </p>
            </div>

            <div>
              <h2 className="text-xl font-bold text-foreground border-b border-border pb-2">10. Contact</h2>
              <p className="text-muted-foreground mt-4">
                If you have questions about these Terms of Service, you can reach us through our GitHub repository.
              </p>
            </div>
          </section>
        </div>
        </div>
      </main>
    </div>
  );
}
