/**
 * Shared input validation for tool forms.
 * Relocated from the removed `src/toolkits/security-analysis/` placeholder
 * (the only consumer is `src/components/tool-executor.tsx`).
 */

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
    pattern?: string | RegExp;
    allowedChars?: string;
    sanitize?: boolean;
    message?: string;
    custom?: (value: unknown) => { valid: boolean; error?: string };
  }
): ValidationResult {
  const errors: string[] = [];

  // Required check
  if (rules.required && (input === undefined || input === null || input === '')) {
    errors.push(rules.message || 'This field is required');
    return { valid: false, errors };
  }

  // Skip further checks if not required and empty
  if (!rules.required && (input === undefined || input === null || input === '')) {
    return { valid: true, errors: [] };
  }

  // Number validation (for number type or when min/max boundaries are configured)
  const isNumericRule = rules.type === 'number' || rules.min !== undefined || rules.max !== undefined;
  if (isNumericRule) {
    if (typeof input === 'number') {
      if (!Number.isFinite(input)) {
        errors.push(rules.message || 'Please enter a valid number');
      } else {
        if (rules.min !== undefined && input < rules.min) {
          errors.push(rules.message || `Minimum value is ${rules.min}`);
        }
        if (rules.max !== undefined && input > rules.max) {
          errors.push(rules.message || `Maximum value is ${rules.max}`);
        }
      }
    } else if (typeof input === 'string') {
      const trimmed = input.trim();
      if (trimmed === '') {
        if (rules.required) {
          errors.push(rules.message || 'This field is required');
        }
      } else {
        const parsed = Number(trimmed);
        if (!Number.isFinite(parsed)) {
          errors.push(rules.message || 'Please enter a valid number');
        } else {
          if (rules.min !== undefined && parsed < rules.min) {
            errors.push(rules.message || `Minimum value is ${rules.min}`);
          }
          if (rules.max !== undefined && parsed > rules.max) {
            errors.push(rules.message || `Maximum value is ${rules.max}`);
          }
        }
      }
    } else if (input !== undefined && input !== null) {
      errors.push(rules.message || 'Please enter a valid number');
    }
  } else if (rules.type) {
    if (rules.type === 'string' && typeof input !== 'string') {
      errors.push(`Expected string, got ${typeof input}`);
    } else if (rules.type === 'array' && !Array.isArray(input)) {
      errors.push(`Expected array, got ${typeof input}`);
    } else if (rules.type === 'object' && (typeof input !== 'object' || Array.isArray(input))) {
      errors.push(`Expected object, got ${typeof input}`);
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
    if (rules.pattern) {
      try {
        const regex = typeof rules.pattern === 'string' ? new RegExp(rules.pattern) : rules.pattern;
        if (!regex.test(value)) {
          errors.push(rules.message || 'Input does not match required format');
        }
      } catch {
        errors.push('Invalid validation pattern');
      }
    }

    // Allowed characters check
    if (rules.allowedChars) {
      const invalidChars = value.split('').filter((char) => !rules.allowedChars!.includes(char));
      if (invalidChars.length > 0) {
        errors.push(`Invalid characters found: ${[...new Set(invalidChars)].join(', ')}`);
      }
    }
  }

  // Custom validation rule check
  if (rules.custom) {
    try {
      const customRes = rules.custom(input);
      if (!customRes.valid) {
        errors.push(customRes.error || rules.message || 'Invalid input value');
      }
    } catch (err: unknown) {
      errors.push(err instanceof Error ? err.message : 'Validation failed');
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    sanitized,
  };
}
