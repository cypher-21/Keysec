import { Suspense } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { allTools } from '@/core/registry';
import { ToolPageClient } from './tool-page-client';
import { ToolStructuredData } from '@/components/tool-structured-data';

type Props = {
    params: Promise<{ id: string }>;
};

// Generate static params for all tools at build time
export async function generateStaticParams() {
    return allTools.map((tool) => ({
        id: tool.id,
    }));
}

// Generate SEO metadata for each tool
export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { id } = await params;
    const tool = allTools.find((t) => t.id === id);

    if (!tool) {
        return {
            title: 'Tool Not Found',
            description: 'The requested tool could not be found.',
        };
    }

    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://keysec.in';
    const toolUrl = `${baseUrl}/tools/${tool.id}`;

    return {
        title: `${tool.name} - Free Online Tool`,
        description: `${tool.description} Use KeySec's free online ${tool.name} tool. 100% client-side processing, no data leaves your browser.`,
        keywords: [
            tool.name.toLowerCase(),
            ...tool.keywords,
            'online tool',
            'free',
            'keysec',
            'client-side',
            'secure',
        ],
        alternates: {
            canonical: toolUrl,
        },
        openGraph: {
            title: `${tool.name} - KeySec`,
            description: tool.description,
            url: toolUrl,
            type: 'website',
            siteName: 'KeySec',
        },
        twitter: {
            card: 'summary',
            title: `${tool.name} - KeySec`,
            description: tool.description,
        },
    };
}

export default async function ToolPage({ params }: Props) {
    const { id } = await params;
    const tool = allTools.find((t) => t.id === id);

    if (!tool) {
        notFound();
    }

    return (
        <>
            {/* 
              Server-rendered SEO content — visible to crawlers.
              This section provides real textual content so Google can understand 
              and index the page. It is visually hidden (sr-only) but accessible 
              to screen readers and search engine crawlers.
            */}
            <div className="sr-only" aria-hidden="false">
                <h1>{tool.name} - Free Online Tool | KeySec</h1>
                <p>{tool.description}</p>
                <p>
                    Use KeySec&apos;s free online {tool.name} tool. All processing happens
                    100% client-side in your browser — no data is ever sent to any server.
                    Your inputs and outputs remain completely private and secure.
                </p>
                <h2>How to Use {tool.name}</h2>
                <ol>
                    <li>Enter your data in the input field</li>
                    <li>The result appears instantly in the output panel</li>
                    <li>Click Copy to copy the result to your clipboard</li>
                    <li>Use the Download button to save results as a file</li>
                </ol>
                <h2>Features</h2>
                <ul>
                    <li>100% client-side processing — your data never leaves your browser</li>
                    <li>Real-time output as you type</li>
                    <li>Copy results to clipboard with one click</li>
                    <li>Download output as a file</li>
                    <li>Share results via URL</li>
                    <li>No sign-up required — completely free</li>
                </ul>
                <h2>Related Keywords</h2>
                <ul>
                    {tool.keywords.map(kw => <li key={kw}>{kw}</li>)}
                </ul>
            </div>

            {/* Server-rendered structured data (JSON-LD) for search engines */}
            <ToolStructuredData tool={tool} />

            {/* Interactive client component */}
            <Suspense fallback={
                <div className="flex h-full items-center justify-center bg-background">
                    <div className="flex flex-col items-center gap-3">
                        <div className="animate-spin text-primary">
                            <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M12 2v4" /><path d="m16.2 7.8 2.9-2.9" /><path d="M18 12h4" /><path d="m16.2 16.2 2.9 2.9" /><path d="M12 18v4" /><path d="m4.9 19.1 2.9-2.9" /><path d="M2 12h4" /><path d="m4.9 4.9 2.9 2.9" />
                            </svg>
                        </div>
                        <p className="text-sm text-muted-foreground font-medium">Loading tool...</p>
                    </div>
                </div>
            }>
                <ToolPageClient toolId={id} />
            </Suspense>
        </>
    );
}
