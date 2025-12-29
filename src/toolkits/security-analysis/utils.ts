/**
 * Security utilities for XSS, LFI, SQLi, and other vulnerability protection
 */

/**
 * Sanitize HTML to prevent XSS attacks
 */
export function sanitizeHTML(input: string): string {
  if (typeof input !== 'string') {
    return String(input);
  }

  // Create a temporary div element
  const div = document.createElement('div');
  div.textContent = input;
  return div.innerHTML;
}

/**
 * Escape special characters for safe HTML output
 */
export function escapeHTML(input: string): string {
  if (typeof input !== 'string') {
    return String(input);
  }

  const map: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
    '/': '&#x2F;',
  };

  return input.replace(/[&<>"'/]/g, (char) => map[char] || char);
}

/**
 * Validate and sanitize file paths to prevent LFI (Local File Inclusion)
 */
export function sanitizeFilePath(input: string): string {
  if (typeof input !== 'string') {
    throw new Error('Invalid file path: must be a string');
  }

  // Remove null bytes
  let sanitized = input.replace(/\0/g, '');

  // Remove directory traversal attempts
  sanitized = sanitized.replace(/\.\./g, '');
  sanitized = sanitized.replace(/\/\//g, '/');

  // Remove protocol handlers and dangerous characters
  sanitized = sanitized.replace(/^(file|http|https|ftp|data):/i, '');
  sanitized = sanitized.replace(/[<>:"|?*\x00-\x1f]/g, '');

  return sanitized.trim();
}

/**
 * Validate input to prevent SQL injection patterns
 * Note: This is for display/prevention, not database queries
 */
export function isPotentiallyDangerousSQL(input: string): boolean {
  if (typeof input !== 'string') {
    return false;
  }

  const sqlPatterns = [
    /(\b(SELECT|INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|EXEC|EXECUTE|UNION|SCRIPT)\b)/i,
    /(--|#|\/\*|\*\/)/,
    /(\b(OR|AND)\b\s*\d+\s*=\s*\d+)/i,
    /(\b(OR|AND)\b\s*['"]\s*['"])/i,
  ];

  return sqlPatterns.some((pattern) => pattern.test(input));
}

/**
 * Sanitize for safe display (prevent script injection)
 */
export function sanitizeForDisplay(input: string): string {
  if (typeof input === 'object' || typeof input === 'function') {
    return '[Non-string value]';
  }

  const str = String(input);

  // Remove script tags and event handlers
  return str
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/on\w+\s*=\s*["'][^"']*["']/gi, '')
    .replace(/javascript:/gi, '');
}

/**
 * Validate URL to prevent malicious redirects
 */
export function isValidSafeURL(url: string): boolean {
  if (typeof url !== 'string' || !url.trim()) {
    return false;
  }

  try {
    const parsed = new URL(url);
    // Only allow http, https, and relative URLs
    return ['http:', 'https:', 'about:', 'data:'].includes(parsed.protocol);
  } catch {
    // Relative URLs are okay
    return !url.includes('javascript:') && !url.includes('vbscript:');
  }
}

/**
 * Comprehensive input validation for tool inputs
 */
export interface ValidationResult {
  valid: boolean;
  errors: string[];
  sanitized?: string;
}

export function validateToolInput(
  input: unknown,
  rules: {
    required?: boolean;
    type?: 'string' | 'number' | 'array' | 'object';
    minLength?: number;
    maxLength?: number;
    min?: number;
    max?: number;
    pattern?: RegExp;
    allowedChars?: string;
    sanitize?: boolean;
  }
): ValidationResult {
  const errors: string[] = [];

  // Required check
  if (rules.required && (input === undefined || input === null || input === '')) {
    errors.push('This field is required');
    return { valid: false, errors };
  }

  // Skip further checks if not required and empty
  if (!rules.required && (input === undefined || input === null || input === '')) {
    return { valid: true, errors: [] };
  }

  // Type check
  if (rules.type) {
    if (rules.type === 'string' && typeof input !== 'string') {
      errors.push(`Expected string, got ${typeof input}`);
    } else if (rules.type === 'number' && typeof input !== 'number') {
      errors.push(`Expected number, got ${typeof input}`);
    } else if (rules.type === 'array' && !Array.isArray(input)) {
      errors.push(`Expected array, got ${typeof input}`);
    } else if (rules.type === 'object' && (typeof input !== 'object' || Array.isArray(input))) {
      errors.push(`Expected object, got ${typeof input}`);
    }
  }

  // Number min/max validation
  if (typeof input === 'number') {
    if (Number.isNaN(input)) {
      errors.push('Please enter a valid number');
    } else {
      if (rules.min !== undefined && input < rules.min) {
        errors.push(`Minimum value is ${rules.min}`);
      }
      if (rules.max !== undefined && input > rules.max) {
        errors.push(`Maximum value is ${rules.max}`);
      }
    }
  }

  let sanitized: string | undefined;

  // String-specific validations
  if (typeof input === 'string') {
    let value = input;

    // Sanitize if requested
    if (rules.sanitize) {
      value = escapeHTML(value);
      sanitized = value;
    }

    // Length checks
    if (rules.minLength !== undefined && value.length < rules.minLength) {
      errors.push(`Minimum length is ${rules.minLength} characters`);
    }
    if (rules.maxLength !== undefined && value.length > rules.maxLength) {
      errors.push(`Maximum length is ${rules.maxLength} characters`);
    }

    // Pattern check
    if (rules.pattern && !rules.pattern.test(value)) {
      errors.push('Input does not match required format');
    }

    // Allowed characters check
    if (rules.allowedChars) {
      const invalidChars = value.split('').filter((char) => !rules.allowedChars!.includes(char));
      if (invalidChars.length > 0) {
        errors.push(`Invalid characters found: ${[...new Set(invalidChars)].join(', ')}`);
      }
    }

    // Check for dangerous patterns
    if (isPotentiallyDangerousSQL(value)) {
      errors.push('Input contains potentially dangerous SQL patterns');
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    sanitized,
  };
}

/**
 * Safe JSON parsing with error handling
 */
export function safeJSONParse<T = unknown>(input: string, defaultValue: T): T {
  try {
    return JSON.parse(input) as T;
  } catch {
    return defaultValue;
  }
}

/**
 * Validate base64 string
 */
export function isValidBase64(input: string): boolean {
  if (typeof input !== 'string') {
    return false;
  }

  const base64Pattern = /^[A-Za-z0-9+/]*={0,2}$/;
  if (!base64Pattern.test(input)) {
    return false;
  }

  try {
    atob(input);
    return true;
  } catch {
    return false;
  }
}

/**
 * Sanitize object keys to prevent prototype pollution
 */
export function sanitizeObject<T extends Record<string, unknown>>(obj: T): T {
  const sanitized: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(obj)) {
    // Prevent prototype pollution
    if (key === '__proto__' || key === 'constructor' || key === 'prototype') {
      continue;
    }

    if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
      sanitized[key] = sanitizeObject(value as Record<string, unknown>);
    } else {
      sanitized[key] = value;
    }
  }

  return sanitized as T;
}

