/**
 * Parsers Category definition
 */

import { Category } from '@/core/types';
import { parsersTools } from './tools';

export const parsersCategory: Category = {
    id: 'parsers',
    name: 'Parsers',
    description: 'Format conversion tools - JSON, YAML, XML, CSV, INI, TOML, ENV',
    icon: 'file-code',
    tools: parsersTools,
};
