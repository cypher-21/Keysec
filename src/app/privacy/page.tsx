import type { Metadata } from 'next';
import Link from 'next/link';
import { Shield, ArrowLeft } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description: 'KeySec privacy policy. Learn how KeySec protects your data with 100% client-side processing — no data collection, no tracking, no cookies.',
  alternates: {
    canonical: '/privacy',
  },
};

export default function PrivacyPolicyPage() {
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
            <Shield className="h-5 w-5 text-primary" />
            <h1 className="text-lg font-bold text-foreground">Privacy Policy</h1>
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

          <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-5 mb-8">
            <div className="flex items-start gap-3">
              <Shield className="w-6 h-6 text-emerald-500 mt-0.5 flex-shrink-0" />
              <div>
                <h2 className="text-base font-semibold text-foreground mt-0 mb-1">The Short Version</h2>
                <p className="text-sm text-muted-foreground mb-0">
                  KeySec processes everything in your browser. We do <strong>not</strong> collect, store, transmit, or have access to any data
                  you enter into our tools. Your data never leaves your device.
                </p>
              </div>
            </div>
          </div>

          <section className="space-y-8">
            <div>
              <h2 className="text-xl font-bold text-foreground border-b border-border pb-2">1. Information We Collect</h2>
              <p className="text-muted-foreground mt-4">
                <strong className="text-foreground">We do not collect any personal information.</strong>
              </p>
              <p className="text-muted-foreground">
                KeySec is a 100% client-side application. All cryptographic operations, encoding, hashing,
                and data transformations are performed entirely within your web browser using JavaScript.
                No data is sent to any server.
              </p>
              <p className="text-muted-foreground">
                Specifically, we do <strong>not</strong>:
              </p>
              <ul className="text-muted-foreground space-y-1">
                <li>Collect or store any text, files, or data you process</li>
                <li>Use cookies for tracking purposes</li>
                <li>Use any third-party analytics services (Google Analytics, etc.)</li>
                <li>Track your browsing behavior or tool usage</li>
                <li>Require account creation or login</li>
                <li>Store data on remote servers</li>
              </ul>
            </div>

            <div>
              <h2 className="text-xl font-bold text-foreground border-b border-border pb-2">2. Local Storage</h2>
              <p className="text-muted-foreground mt-4">
                KeySec uses your browser&apos;s <code className="px-1.5 py-0.5 bg-muted rounded text-sm">localStorage</code> for the following purposes only:
              </p>
              <ul className="text-muted-foreground space-y-1">
                <li><strong className="text-foreground">Theme preference</strong> — Remembering your dark/light mode choice</li>
                <li><strong className="text-foreground">Recent tools</strong> — Tracking which tools you used recently for quick access</li>
                <li><strong className="text-foreground">Favorite tools</strong> — Storing your starred/favorited tools</li>
              </ul>
              <p className="text-muted-foreground">
                This data never leaves your browser and can be cleared at any time by clearing your browser data.
              </p>
            </div>

            <div>
              <h2 className="text-xl font-bold text-foreground border-b border-border pb-2">3. Service Worker</h2>
              <p className="text-muted-foreground mt-4">
                KeySec uses a service worker to cache static assets (JavaScript, CSS, images) for faster loading.
                The service worker does <strong>not</strong> cache any HTML pages or user data, and does <strong>not</strong> send
                any information to external servers.
              </p>
            </div>

            <div>
              <h2 className="text-xl font-bold text-foreground border-b border-border pb-2">4. Third-Party Services</h2>
              <p className="text-muted-foreground mt-4">
                KeySec loads the following external resources:
              </p>
              <ul className="text-muted-foreground space-y-1">
                <li><strong className="text-foreground">Google Fonts</strong> — We load the Inter and JetBrains Mono fonts from Google Fonts. Google may collect
                basic connection data (IP address) when serving font files. See{' '}
                <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                  Google&apos;s Privacy Policy
                </a>.
                </li>
              </ul>
              <p className="text-muted-foreground">
                No other third-party services, scripts, or trackers are loaded.
              </p>
            </div>

            <div>
              <h2 className="text-xl font-bold text-foreground border-b border-border pb-2">5. Security</h2>
              <p className="text-muted-foreground mt-4">
                KeySec implements the following security measures:
              </p>
              <ul className="text-muted-foreground space-y-1">
                <li><strong className="text-foreground">Content Security Policy (CSP)</strong> — Restricts script execution to prevent XSS attacks</li>
                <li><strong className="text-foreground">HSTS</strong> — Enforces HTTPS connections</li>
                <li><strong className="text-foreground">X-Frame-Options: DENY</strong> — Prevents clickjacking</li>
                <li><strong className="text-foreground">Referrer-Policy</strong> — Limits referrer information</li>
              </ul>
            </div>

            <div>
              <h2 className="text-xl font-bold text-foreground border-b border-border pb-2">6. Children&apos;s Privacy</h2>
              <p className="text-muted-foreground mt-4">
                KeySec does not knowingly collect information from children under 13. Since we do not collect
                any personal information from any user, this concern does not apply.
              </p>
            </div>

            <div>
              <h2 className="text-xl font-bold text-foreground border-b border-border pb-2">7. Changes to This Policy</h2>
              <p className="text-muted-foreground mt-4">
                We may update this Privacy Policy from time to time. Any changes will be reflected on this page
                with an updated &quot;Last updated&quot; date. Since we don&apos;t collect email addresses, we cannot
                notify you directly — please check this page periodically.
              </p>
            </div>

            <div>
              <h2 className="text-xl font-bold text-foreground border-b border-border pb-2">8. Contact</h2>
              <p className="text-muted-foreground mt-4">
                If you have questions about this Privacy Policy or KeySec in general, you can reach us through
                our GitHub repository.
              </p>
            </div>
          </section>
        </div>
        </div>
      </main>
    </div>
  );
}
