import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function debounce<TArgs extends unknown[], R>(
  func: (...args: TArgs) => R,
  wait: number
): (...args: TArgs) => void {
  let timeout: NodeJS.Timeout;
  return (...args: TArgs) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
}

export function copyToClipboard(text: string): Promise<void> {
  return navigator.clipboard.writeText(text);
}

export function formatBytes(bytes: number, decimals = 2): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}

export function isValidBase64(str: string): boolean {
  try {
    return btoa(atob(str)) === str;
  } catch {
    return false;
  }
}

export function isValidHex(str: string): boolean {
  return /^[0-9a-fA-F]+$/.test(str) && str.length % 2 === 0;
}

export function isValidUrl(str: string): boolean {
  try {
    new URL(str);
    return true;
  } catch {
    return false;
  }
}

export function detectTextFormat(text: string): string[] {
  const formats: string[] = [];
  
  // Check for different formats
  if (isValidBase64(text)) formats.push('Base64');
  if (isValidHex(text)) formats.push('Hexadecimal');
  if (isValidUrl(text)) formats.push('URL');
  if (text.includes('%') && decodeURIComponent(text) !== text) formats.push('URL Encoded');
  if (text.includes('&') && text.includes(';')) formats.push('HTML Entities');
  if (/^[01]+$/.test(text)) formats.push('Binary');
  if (/^[0-7]+$/.test(text)) formats.push('Octal');
  if (/^[a-f0-9]{32}$/i.test(text)) formats.push('MD5 Hash');
  if (/^[a-f0-9]{40}$/i.test(text)) formats.push('SHA1 Hash');
  if (/^[a-f0-9]{64}$/i.test(text)) formats.push('SHA256 Hash');
  if (/^[a-f0-9]{128}$/i.test(text)) formats.push('SHA512 Hash');
  
  return formats;
}

export function generateRandomString(length: number): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

export function escapeHtml(text: string): string {
  if (!text || typeof text !== 'string') {
    return '';
  }
  
  // Use a more secure approach with explicit character replacement
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export function unescapeHtml(html: string): string {
  if (!html || typeof html !== 'string') {
    return '';
  }
  
  // Use a more secure approach with explicit character replacement
  return html
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/&#39;/g, "'");
}

export function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/** Normalize a 3- or 6-digit hex color to #rrggbb (moved from the retired Color toolkit). */
export function normalizeHexColor(value: string): string | undefined {
  const digits = value.replace(/^#/, '');
  if (/^[0-9a-f]{6}$/i.test(digits)) return '#' + digits;
  if (/^[0-9a-f]{3}$/i.test(digits)) return '#' + Array.from(digits, digit => digit.repeat(2)).join('');
}