import type { Metadata } from 'next';
import { categories } from '@/core/registry';
import { ToolsIndexClient, type ToolsIndexCategory } from './tools-index-client';

const totalTools = categories.reduce((sum, c) => sum + c.tools.length, 0);

export function generateMetadata(): Metadata {
    return {
        title: 'All Tools - Free Online Developer & Security Tools',
        description: `Browse ${totalTools} free online tools for hashing, encoding, decoding, encryption, cipher operations, and security analysis. Search and filter by category. All tools run 100% client-side — your data never leaves your browser.`,
        keywords: [
            'online tools', 'free tools', 'developer tools', 'security tools',
            'hashing tools', 'encoding tools', 'decoding tools', 'encryption tools',
            'cipher tools', 'cryptography toolkit', 'keysec tools',
        ],
        alternates: {
            canonical: 'https://keysec.in/tools',
        },
        openGraph: {
            title: 'All Tools - KeySec',
            description: `Browse ${totalTools} free online developer and security tools.`,
            type: 'website',
            siteName: 'KeySec',
        },
    };
}

/**
 * /tools index page — server-rendered directory of all tools organized by category,
 * enhanced client-side with live search and category filtering (ToolsIndexClient).
 * The client component is still server-rendered, so every tool link stays crawlable.
 */
export default function ToolsIndexPage() {
    const summaries: ToolsIndexCategory[] = categories
        .filter(cat => cat.tools.length > 0)
        .map(cat => ({
            id: cat.id,
            name: cat.name,
            description: cat.description,
            tools: cat.tools.map(tool => ({
                id: tool.id,
                name: tool.name,
                category: tool.category,
                description: tool.description,
                keywords: tool.keywords,
            })),
        }));

    return <ToolsIndexClient categories={summaries} />;
}
