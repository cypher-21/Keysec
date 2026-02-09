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
        <Suspense fallback={null}>
            <ToolPageClient toolId={id} />
        </Suspense>
    );
}
