import { Suspense } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { allTools } from '@/core/registry';
import { ToolPageClient } from './tool-page-client';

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
    );
}
