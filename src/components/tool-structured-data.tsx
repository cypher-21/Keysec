/**
 * Tool-specific JSON-LD Structured Data for SEO
 * Provides Schema.org markup for individual tool pages
 * 
 * NOTE: This is a SERVER component — no "use client" directive.
 * Structured data must be server-rendered to be visible to crawlers.
 */

import { Tool } from '@/core/types';

interface ToolStructuredDataProps {
    tool: Tool;
}

export function ToolStructuredData({ tool }: ToolStructuredDataProps) {
    const baseUrl = "https://keysec.in";
    const toolUrl = `${baseUrl}/tools/${tool.id}`;

    const softwareApplicationSchema = {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        "name": `${tool.name} - KeySec`,
        "applicationCategory": "DeveloperApplication",
        "operatingSystem": "Web Browser",
        "url": toolUrl,
        "description": tool.description,
        "offers": {
            "@type": "Offer",
            "price": "0",
            "priceCurrency": "USD"
        },
        "featureList": tool.keywords,
        "isPartOf": {
            "@type": "WebApplication",
            "name": "KeySec",
            "url": baseUrl
        }
    };

    const webPageSchema = {
        "@context": "https://schema.org",
        "@type": "WebPage",
        "name": `${tool.name} - Free Online Tool`,
        "description": tool.description,
        "url": toolUrl,
        "isPartOf": {
            "@type": "WebSite",
            "name": "KeySec",
            "url": baseUrl
        },
        "breadcrumb": {
            "@type": "BreadcrumbList",
            "itemListElement": [
                {
                    "@type": "ListItem",
                    "position": 1,
                    "name": "Home",
                    "item": baseUrl
                },
                {
                    "@type": "ListItem",
                    "position": 2,
                    "name": "Tools",
                    "item": `${baseUrl}/tools`
                },
                {
                    "@type": "ListItem",
                    "position": 3,
                    "name": tool.name,
                    "item": toolUrl
                }
            ]
        }
    };

    const faqSchema = {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        "mainEntity": [
            {
                "@type": "Question",
                "name": `What is ${tool.name}?`,
                "acceptedAnswer": {
                    "@type": "Answer",
                    "text": tool.description
                }
            },
            {
                "@type": "Question",
                "name": `Is the ${tool.name} tool free?`,
                "acceptedAnswer": {
                    "@type": "Answer",
                    "text": "Yes, all KeySec tools are completely free to use with 100% client-side processing. No sign-up required."
                }
            },
            {
                "@type": "Question",
                "name": "Is my data safe when using this tool?",
                "acceptedAnswer": {
                    "@type": "Answer",
                    "text": "Absolutely. All processing happens entirely in your browser. No data is ever sent to any server. Your inputs and outputs remain completely private."
                }
            }
        ]
    };

    return (
        <>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(softwareApplicationSchema) }}
            />
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(webPageSchema) }}
            />
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
            />
        </>
    );
}
