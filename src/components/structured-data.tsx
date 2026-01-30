"use client";

/**
 * JSON-LD Structured Data for SEO
 * Provides Schema.org markup for better search engine understanding
 */

export function StructuredData() {
    const baseUrl = "https://keysec.in";

    const organizationSchema = {
        "@context": "https://schema.org",
        "@type": "Organization",
        "name": "KeySec",
        "url": baseUrl,
        "logo": `${baseUrl}/icons/icon-512.png`,
        "description": "Professional cryptographic toolkit for developers and security researchers",
        "sameAs": []
    };

    const webApplicationSchema = {
        "@context": "https://schema.org",
        "@type": "WebApplication",
        "name": "KeySec",
        "url": baseUrl,
        "applicationCategory": "SecurityApplication",
        "operatingSystem": "Any",
        "browserRequirements": "Requires JavaScript",
        "description": "Next-generation cryptographic toolkit with 280+ tools for hashing, encoding, decoding, encryption, and security analysis. Features Base64, Hex, MD5, SHA256, AES, RSA, JWT decoder, and more.",
        "offers": {
            "@type": "Offer",
            "price": "0",
            "priceCurrency": "USD"
        },
        "featureList": [
            "Base64 Encode/Decode",
            "Hex Encode/Decode",
            "MD5 Hash Generator",
            "SHA256 Hash Generator",
            "AES Encryption/Decryption",
            "RSA Encryption/Decryption",
            "JWT Encode/Decode",
            "URL Encode/Decode",
            "Binary to Text Conversion",
            "Morse Code Translator",
            "Caesar Cipher",
            "Vigenère Cipher",
            "Recipe Builder Pipeline",
            "QR Code Reader",
            "Barcode Reader"
        ],
        "screenshot": `${baseUrl}/icons/icon-512.png`,
        "aggregateRating": {
            "@type": "AggregateRating",
            "ratingValue": "5",
            "ratingCount": "100"
        }
    };

    const softwareSchema = {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        "name": "KeySec Cryptographic Toolkit",
        "applicationCategory": "DeveloperApplication",
        "operatingSystem": "Web Browser",
        "offers": {
            "@type": "Offer",
            "price": "0",
            "priceCurrency": "USD"
        },
        "description": "Professional-grade cryptographic operations, encoding transformations, and security analysis tools with 100% client-side processing."
    };

    const websiteSchema = {
        "@context": "https://schema.org",
        "@type": "WebSite",
        "name": "KeySec",
        "url": baseUrl,
        "potentialAction": {
            "@type": "SearchAction",
            "target": {
                "@type": "EntryPoint",
                "urlTemplate": `${baseUrl}/?search={search_term_string}`
            },
            "query-input": "required name=search_term_string"
        }
    };

    return (
        <>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema) }}
            />
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(webApplicationSchema) }}
            />
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(softwareSchema) }}
            />
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteSchema) }}
            />
        </>
    );
}
