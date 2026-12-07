/**
 * Color conversion and manipulation utilities
 */

type RGB = { r: number; g: number; b: number };
type HSL = { h: number; s: number; l: number };
type HSV = { h: number; s: number; v: number };

export function normalizeHexColor(value: string): string | undefined {
  const digits = value.replace(/^#/, '');
  if (/^[0-9a-f]{6}$/i.test(digits)) return '#' + digits;
  if (/^[0-9a-f]{3}$/i.test(digits)) return '#' + Array.from(digits, digit => digit.repeat(2)).join('');
}

export class ColorUtils {
  /**
   * Convert HEX to RGB
   */
  static hexToRgb(hex: string): RGB {
    const normalized = normalizeHexColor(hex);
    if (!normalized) throw new Error('Enter a 3- or 6-digit hex color');
    const bigint = parseInt(normalized.slice(1), 16);
    const r = (bigint >> 16) & 255;
    const g = (bigint >> 8) & 255;
    const b = bigint & 255;

    return { r, g, b };
  }

  /**
   * Convert RGB to HEX
   */
  static rgbToHex(r: number, g: number, b: number): string {
    const channels = [r, g, b];
    if (channels.some(channel => !Number.isInteger(channel) || channel < 0 || channel > 255)) {
      throw new Error('RGB channels must be whole numbers between 0 and 255');
    }
    return '#' + channels.map(channel => channel.toString(16).padStart(2, '0')).join('');
  }

  /**
   * Convert RGB to HSL
   */
  static rgbToHsl(r: number, g: number, b: number): HSL {
    r /= 255;
    g /= 255;
    b /= 255;

    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    let h = 0;
    let s = 0;
    const l = (max + min) / 2;

    if (max === min) {
      h = s = 0; // achromatic
    } else {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);

      switch (max) {
        case r: h = (g - b) / d + (g < b ? 6 : 0); break;
        case g: h = (b - r) / d + 2; break;
        case b: h = (r - g) / d + 4; break;
      }

      h /= 6;
    }

    return { h: h * 360, s: s * 100, l: l * 100 };
  }

  /**
   * Convert HSL to RGB
   */
  static hslToRgb(h: number, s: number, l: number): RGB {
    h /= 360;
    s /= 100;
    l /= 100;

    let r, g, b;

    if (s === 0) {
      r = g = b = l; // achromatic
    } else {
      const hue2rgb = (p: number, q: number, t: number) => {
        if (t < 0) t += 1;
        if (t > 1) t -= 1;
        if (t < 1 / 6) return p + (q - p) * 6 * t;
        if (t < 1 / 2) return q;
        if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
        return p;
      };

      const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
      const p = 2 * l - q;

      r = hue2rgb(p, q, h + 1 / 3);
      g = hue2rgb(p, q, h);
      b = hue2rgb(p, q, h - 1 / 3);
    }

    return {
      r: Math.round(r * 255),
      g: Math.round(g * 255),
      b: Math.round(b * 255)
    };
  }

  /**
   * Convert RGB to HSV
   */
  static rgbToHsv(r: number, g: number, b: number): HSV {
    r /= 255;
    g /= 255;
    b /= 255;

    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    let h = 0;
    const v = max;
    const d = max - min;
    const s = max === 0 ? 0 : d / max;

    if (max === min) {
      h = 0; // achromatic
    } else {
      switch (max) {
        case r: h = (g - b) / d + (g < b ? 6 : 0); break;
        case g: h = (b - r) / d + 2; break;
        case b: h = (r - g) / d + 4; break;
      }
      h /= 6;
    }

    return { h: h * 360, s: s * 100, v: v * 100 };
  }

  /**
   * Convert HSV to RGB
   */
  static hsvToRgb(h: number, s: number, v: number): RGB {
    h = (h % 360) / 60;
    s /= 100;
    v /= 100;

    const i = Math.floor(h);
    const f = h - i;
    const p = v * (1 - s);
    const q = v * (1 - s * f);
    const t = v * (1 - s * (1 - f));

    let r, g, b;

    switch (i % 6) {
      case 0: r = v; g = t; b = p; break;
      case 1: r = q; g = v; b = p; break;
      case 2: r = p; g = v; b = t; break;
      case 3: r = p; g = q; b = v; break;
      case 4: r = t; g = p; b = v; break;
      case 5: r = v; g = p; b = q; break;
      default: r = 0; g = 0; b = 0;
    }

    return {
      r: Math.round(r * 255),
      g: Math.round(g * 255),
      b: Math.round(b * 255)
    };
  }

  /**
   * Calculate contrast ratio between two colors (WCAG 2.0)
   * Returns a ratio from 1 (no contrast) to 21 (maximum contrast)
   */
  static contrastRatio(color1: string, color2: string): number {
    const luminance1 = this.calculateLuminance(color1);
    const luminance2 = this.calculateLuminance(color2);

    const lighter = Math.max(luminance1, luminance2);
    const darker = Math.min(luminance1, luminance2);

    return (lighter + 0.05) / (darker + 0.05);
  }

  /**
   * Calculate relative luminance (WCAG 2.0)
   */
  private static calculateLuminance(color: string): number {
    // Convert to RGB if needed
    let r, g, b;

    if (normalizeHexColor(color)) {
      const rgb = this.hexToRgb(color);
      r = rgb.r;
      g = rgb.g;
      b = rgb.b;
    } else if (color.startsWith('rgb')) {
      const parts = color.match(/\d+/g);
      if (!parts || parts.length < 3) return 0;
      [r, g, b] = parts.map(Number);
    } else {
      return 0;
    }

    // Convert sRGB to linear RGB
    const toLinear = (c: number) => {
      c /= 255;
      return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    };

    const [R, G, B] = [r, g, b].map(toLinear);

    // Calculate relative luminance
    return 0.2126 * R + 0.7152 * G + 0.0722 * B;
  }

  /**
   * Check if two colors have sufficient contrast (WCAG 2.0)
   * Returns an object with AA and AAA compliance for normal and large text
   */
  static checkContrast(color1: string, color2: string) {
    const ratio = this.contrastRatio(color1, color2);

    return {
      ratio,
      aa: ratio >= 4.5,
      aaLarge: ratio >= 3,
      aaa: ratio >= 7,
      aaaLarge: ratio >= 4.5
    };
  }

  /**
   * Generate a random color
   */
  static randomColor(): string {
    return '#' + Math.floor(Math.random() * 16777215).toString(16).padStart(6, '0');
  }

  /**
   * Check WCAG 2.0 compliance between two colors
   * @returns Object with contrast ratio and compliance information
   */
  static checkWCAGCompliance(color1: string, color2: string) {
    return this.checkContrast(color1, color2);
  }

  /**
   * Lighten or darken a color by a percentage
   */
  static adjustLightness(hex: string, percent: number): string {
    const { r, g, b } = this.hexToRgb(hex);
    const hsl = this.rgbToHsl(r, g, b);

    // Adjust lightness
    hsl.l = Math.max(0, Math.min(100, hsl.l + percent));

    // Convert back to RGB and then to HEX
    const newRgb = this.hslToRgb(hsl.h, hsl.s, hsl.l);
    return this.rgbToHex(newRgb.r, newRgb.g, newRgb.b);
  }

  /**
   * Check if a color is light or dark
   */
  static isLight(color: string): boolean {
    const luminance = this.calculateLuminance(color);
    return luminance > 0.179; // Threshold for light/dark determination
  }

  /**
   * Get a contrasting text color (black or white) for a given background color
   */
  static getContrastTextColor(backgroundColor: string): string {
    return this.isLight(backgroundColor) ? '#000000' : '#FFFFFF';
  }

  /**
   * Convert RGB to CMYK
   */
  static rgbToCmyk(r: number, g: number, b: number): { c: number; m: number; y: number; k: number } {
    r /= 255;
    g /= 255;
    b /= 255;

    const k = 1 - Math.max(r, g, b);
    if (k === 1) {
      return { c: 0, m: 0, y: 0, k: 100 };
    }

    const c = (1 - r - k) / (1 - k);
    const m = (1 - g - k) / (1 - k);
    const y = (1 - b - k) / (1 - k);

    return {
      c: Math.round(c * 100),
      m: Math.round(m * 100),
      y: Math.round(y * 100),
      k: Math.round(k * 100)
    };
  }

  /**
   * Convert CMYK to RGB
   */
  static cmykToRgb(c: number, m: number, y: number, k: number): RGB {
    c /= 100;
    m /= 100;
    y /= 100;
    k /= 100;

    return {
      r: Math.round(255 * (1 - c) * (1 - k)),
      g: Math.round(255 * (1 - m) * (1 - k)),
      b: Math.round(255 * (1 - y) * (1 - k))
    };
  }

  /**
   * Blend two colors together
   */
  static blendColors(hex1: string, hex2: string, ratio: number = 0.5): string {
    const rgb1 = this.hexToRgb(hex1);
    const rgb2 = this.hexToRgb(hex2);

    const r = Math.round(rgb1.r * (1 - ratio) + rgb2.r * ratio);
    const g = Math.round(rgb1.g * (1 - ratio) + rgb2.g * ratio);
    const b = Math.round(rgb1.b * (1 - ratio) + rgb2.b * ratio);

    return this.rgbToHex(r, g, b);
  }

  /**
   * Get complementary color (opposite on color wheel)
   */
  static getComplementary(hex: string): string {
    const rgb = this.hexToRgb(hex);
    const hsl = this.rgbToHsl(rgb.r, rgb.g, rgb.b);
    hsl.h = (hsl.h + 180) % 360;
    const newRgb = this.hslToRgb(hsl.h, hsl.s, hsl.l);
    return this.rgbToHex(newRgb.r, newRgb.g, newRgb.b);
  }

  /**
   * Get triadic colors (120° apart on color wheel)
   */
  static getTriadic(hex: string): string[] {
    const rgb = this.hexToRgb(hex);
    const hsl = this.rgbToHsl(rgb.r, rgb.g, rgb.b);

    const colors = [hex];
    for (const offset of [120, 240]) {
      const newH = (hsl.h + offset) % 360;
      const newRgb = this.hslToRgb(newH, hsl.s, hsl.l);
      colors.push(this.rgbToHex(newRgb.r, newRgb.g, newRgb.b));
    }
    return colors;
  }

  /**
   * Get analogous colors (30° apart on color wheel)
   */
  static getAnalogous(hex: string): string[] {
    const rgb = this.hexToRgb(hex);
    const hsl = this.rgbToHsl(rgb.r, rgb.g, rgb.b);

    const colors = [];
    for (const offset of [-60, -30, 0, 30, 60]) {
      const newH = (hsl.h + offset + 360) % 360;
      const newRgb = this.hslToRgb(newH, hsl.s, hsl.l);
      colors.push(this.rgbToHex(newRgb.r, newRgb.g, newRgb.b));
    }
    return colors;
  }

  /**
   * Generate shades of a color (darker versions)
   */
  static getShades(hex: string, count: number = 5): string[] {
    const { r, g, b } = this.hexToRgb(hex);
    const lightness = this.rgbToHsl(r, g, b).l;
    const shades = [];
    for (let i = 0; i < count; i++) {
      const percent = -(i + 1) * (lightness / (count + 1));
      shades.push(this.adjustLightness(hex, percent));
    }
    return shades;
  }

  /**
   * Generate tints of a color (lighter versions)
   */
  static getTints(hex: string, count: number = 5): string[] {
    const { r, g, b } = this.hexToRgb(hex);
    const lightness = this.rgbToHsl(r, g, b).l;
    const tints = [];
    for (let i = 0; i < count; i++) {
      const percent = (i + 1) * ((100 - lightness) / (count + 1));
      tints.push(this.adjustLightness(hex, percent));
    }
    return tints;
  }
}
