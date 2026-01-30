/**
 * Central registry for all keysec tools and categories
 * This file aggregates toolkits and provides lookup utilities
 */

import { Tool, Category } from './types';

// Toolkit category imports
import { aiCategory } from '@/toolkits/ai';
import { encodingCategory } from '@/toolkits/encoding';
import { developerCategory } from '@/toolkits/developer';
import { forensicsCategory } from '@/toolkits/forensics';
import { mathCategory } from '@/toolkits/math';
import { hashCategory } from '@/toolkits/hash';
import { textCategory } from '@/toolkits/text';
import { networkingCategory } from '@/toolkits/networking';
import { cipherCategory } from '@/toolkits/cipher';
import { generatorsCategory } from '@/toolkits/generators';
import { colorCategory } from '@/toolkits/color';
import { blockchainCategory } from '@/toolkits/blockchain';
import { passwordHashingCategory } from '@/toolkits/password-hashing';
import { compressionCategory } from '@/toolkits/compression';
import { certificatesCategory } from '@/toolkits/certificates';
import { parsersCategory } from '@/toolkits/parsers';
import { jwtCategory } from '@/toolkits/jwt';
import { securityCategory } from '@/toolkits/security';
import { convertersCategory } from '@/toolkits/converters';
import { imageCategory } from '@/toolkits/image';

/**
 * All registered categories
 * Categories are imported from individual toolkits and aggregated here
 */
export const categories: Category[] = [
    hashCategory,
    encodingCategory,
    cipherCategory,
    compressionCategory,
    jwtCategory,
    parsersCategory,
    generatorsCategory,
    passwordHashingCategory,
    certificatesCategory,
    blockchainCategory,
    colorCategory,
    developerCategory,
    mathCategory,
    convertersCategory,
    imageCategory,
    networkingCategory,
    textCategory,
    aiCategory,
    forensicsCategory,
    securityCategory,
];

/**
 * All tools flattened from categories
 */
export const allTools: Tool[] = categories.flatMap((c) => c.tools);

/**
 * Tool registry for quick lookup by ID
 */
export const toolRegistry = new Map<string, Tool>(
    allTools.map((tool) => [tool.id, tool])
);

/**
 * Get a tool by its ID
 * @param id - Tool ID to look up
 */
export function getToolById(id: string): Tool | undefined {
    return toolRegistry.get(id);
}

/**
 * Get a category by its ID
 * @param id - Category ID to look up
 */
export function getCategoryById(id: string): Category | undefined {
    return categories.find((c) => c.id === id);
}

/**
 * Search tools by query (name, description, keywords)
 * @param query - Search query
 * @param limit - Maximum results to return
 */
export function searchTools(query: string, limit: number = 10): Tool[] {
    const lowerQuery = query.toLowerCase();

    return allTools
        .filter((tool) => {
            const nameMatch = tool.name.toLowerCase().includes(lowerQuery);
            const descMatch = tool.description.toLowerCase().includes(lowerQuery);
            const keywordMatch = tool.keywords.some((k) => k.toLowerCase().includes(lowerQuery));
            return nameMatch || descMatch || keywordMatch;
        })
        .slice(0, limit);
}

