"use client";

import { Tool } from '@/types';

interface ToolStructuredDataProps {
    tool: Tool;
}

/**
 * Tool-specific JSON-LD Structured Data for SEO
 * Provides Schema.org markup for individual tool pages
 */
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
        </>
    );
}
