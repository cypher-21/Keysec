export interface Tool {
  id: string;
  name: string;
  description: string;
  example?: string; // Short one-sentence usage example
  category: string;
  subcategory?: string;
  inputs: ToolInput[];
  execute: (inputs: Record<string, unknown>) => Promise<ToolResult>;
  autoDetect?: (text: string) => boolean;
  keywords: string[];
  featured?: boolean;
  // Custom component name for specialized UI (e.g., 'jwt-interactive')
  customComponent?: string;
  // If true, the tool is considered computationally expensive and may require explicit execution or loading states
  heavy?: boolean;
  /** If true, tool is informational/lookup only (e.g., cheatsheets) and won't appear in recipes */
  informational?: boolean;
}

export interface ToolInput {
  name: string;
  type: 'text' | 'number' | 'select' | 'checkbox' | 'textarea' | 'file';
  label: string;
  placeholder?: string;
  required?: boolean;
  options?: { label: string; value: string | number }[];
  min?: number;
  max?: number;
  defaultValue?: string | number | boolean;
  // For file inputs
  accept?: string; // e.g., 'image/*', '.pdf', etc.
  maxSize?: number; // in bytes
  validation?: {
    required?: boolean;
    type?: 'string' | 'number' | 'array' | 'object';
    pattern?: string | RegExp;
    minLength?: number;
    maxLength?: number;
    min?: number;
    max?: number;
    custom?: (value: unknown) => { valid: boolean; error?: string };
    sanitize?: boolean;
    message?: string;
  };
}

export interface ToolResult {
  success: boolean;
  output?: string | Uint8Array;
  error?: string;
  metadata?: Record<string, unknown>;
}

export interface Category {
  id: string;
  name: string;
  description: string;
  icon: string;
  subcategories?: Subcategory[];
  tools: Tool[];
}

export interface Subcategory {
  id: string;
  name: string;
  description: string;
  tools: Tool[];
}

export interface MagicBarSuggestion {
  tool: Tool;
  confidence: number;
  reason: string;
  detectedFormat?: string;
}

export interface SearchResult {
  tool: Tool;
  matchType: 'name' | 'description' | 'keyword' | 'category';
  score: number;
}

export type Theme = 'light' | 'dark' | 'system';

export interface AppSettings {
  theme: Theme;
  autoDetect: boolean;
  copyFeedback: boolean;
  realtimeOutput: boolean;
}

export interface ToolExecution {
  id: string;
  toolId: string;
  inputs: Record<string, unknown>;
  result?: ToolResult;
  timestamp: number;
  executionTime?: number;
}

// Hash function types
export type HashAlgorithm = 'MD5' | 'SHA1' | 'SHA256' | 'SHA512' | 'SHA3' | 'BLAKE2' | 'RIPEMD160';

// Encoding types
export type EncodingType = 'base64' | 'base32' | 'hex' | 'binary' | 'url' | 'html' | 'ascii' | 'utf8' | 'unicode';

// Cipher types
export type CipherType =
  | 'caesar'
  | 'atbash'
  | 'vigenere'
  | 'rot'
  | 'affine'
  | 'keyword'
  | 'playfair'
  | 'hill'
  | 'scytale'
  | 'aes'
  | 'des'
  | 'rsa'
  | 'rc4'
  | 'chacha20';

// Base-n encoding configuration
export interface BaseNConfig {
  base: number;
  alphabet?: string;
  padding?: boolean;
}

// Cipher configuration
export interface CipherConfig {
  key?: string;
  shift?: number;
  mode?: string;
  iv?: string;
  padding?: string;
}

// Recipe system types
export interface RecipeOperation {
  id: string;
  toolId: string;
  tool: Tool;
  inputs: Record<string, unknown>;
  enabled: boolean;
  breakpoint: boolean;
  position: number;
  result?: ToolResult;
  executionTime?: number;
}

export interface Recipe {
  id: string;
  name: string;
  description?: string;
  operations: RecipeOperation[];
  metadata: {
    created: string;
    modified: string;
    author?: string;
    version: string;
  };
}

export interface RecipeExecution {
  id: string;
  recipeId: string;
  input: string;
  output?: string;
  error?: string;
  operations: RecipeOperation[];
  executionTime: number;
  timestamp: string;
  success: boolean;
  autoBake: boolean;
}

export interface RecipeState {
  input: string;
  currentOperation: number;
  operationResults: Map<string, ToolResult>;
  globalError?: string;
  isExecuting: boolean;
  executionId: string;
}