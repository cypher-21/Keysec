/**
 * Security Analysis Toolkit - placeholder for migration
 */

import { Tool, Category } from '@/core/types';

export const securityTools: Tool[] = [];

export const securityCategory: Category = {
    id: 'security-analysis',
    name: 'Security & Analysis',
    description: 'Log analysis, regex patterns, and YARA rules',
    icon: 'shield',
    tools: securityTools,
};
