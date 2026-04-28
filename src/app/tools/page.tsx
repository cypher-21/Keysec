import type { Metadata } from 'next';
import Link from 'next/link';
import { categories } from '@/core/registry';

export const metadata: Metadata = {
    title: 'All Tools - Free Online Developer & Security Tools',
    description: 'Browse 280+ free online tools for hashing, encoding, decoding, encryption, cipher operations, and security analysis. All tools run 100% client-side — your data never leaves your browser.',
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
        description: 'Browse 280+ free online developer and security tools.',
        type: 'website',
        siteName: 'KeySec',
    },
};

/**
 * /tools index page — server-rendered directory of all tools organized by category.
 * This is a crawlable hub page that links to every individual tool page,
 * dramatically improving internal linking and discoverability for search engines.
 */
export default function ToolsIndexPage() {
    const filteredCategories = categories.filter(cat => cat.tools.length > 0);
    const totalTools = filteredCategories.reduce((sum, c) => sum + c.tools.length, 0);

    return (
        <div className="flex-1 overflow-auto p-4 lg:p-8">
            <div className="max-w-5xl mx-auto">
                <header className="mb-8">
                    <h1 className="text-3xl lg:text-4xl font-bold text-foreground mb-2">
                        All Free Online Tools
                    </h1>
                    <p className="text-lg text-muted-foreground max-w-3xl">
                        Browse {totalTools}+ free online tools for hashing, encoding, decoding, encryption,
                        and security analysis. All processing happens 100% client-side — your data never
                        leaves your browser.
                    </p>
                </header>

                <div className="space-y-8">
                    {filteredCategories.map(category => (
                        <section key={category.id}>
                            <h2 className="text-xl font-semibold text-foreground mb-1">
                                {category.name}
                            </h2>
                            <p className="text-sm text-muted-foreground mb-3">
                                {category.description} — {category.tools.length} tools
                            </p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                                {category.tools.map(tool => (
                                    <Link
                                        key={tool.id}
                                        href={`/tools/${tool.id}`}
                                        className="block p-4 bg-card border border-border rounded-xl hover:border-primary/50 hover:shadow-md transition-all group"
                                    >
                                        <div className="font-medium text-foreground group-hover:text-primary transition-colors">
                                            {tool.name}
                                        </div>
                                        <div className="text-xs text-muted-foreground line-clamp-2 mt-1">
                                            {tool.description}
                                        </div>
                                    </Link>
                                ))}
                            </div>
                        </section>
                    ))}
                </div>
            </div>
        </div>
    );
}
