/**
 * Color conversion and manipulation utilities
 */

type RGB = { r: number; g: number; b: number };
type HSL = { h: number; s: number; l: number };
type HSV = { h: number; s: number; v: number };

export class ColorUtils {
  /**
   * Convert HEX to RGB
   */
  static hexToRgb(hex: string): RGB {
    // Remove # if present
    hex = hex.replace(/^#/, '');
    
    // Parse r, g, b values
    const bigint = parseInt(hex, 16);
    const r = (bigint >> 16) & 255;
    const g = (bigint >> 8) & 255;
    const b = bigint & 255;

    return { r, g, b };
  }

  /**
   * Convert RGB to HEX
   */
  static rgbToHex(r: number, g: number, b: number): string {
    return '#' + [r, g, b].map(x => {
      const hex = x.toString(16);
      return hex.length === 1 ? '0' + hex : hex;
    }).join('');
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
        if (t < 1/6) return p + (q - p) * 6 * t;
        if (t < 1/2) return q;
        if (t < 2/3) return p + (q - p) * (2/3 - t) * 6;
        return p;
      };

      const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
      const p = 2 * l - q;

      r = hue2rgb(p, q, h + 1/3);
      g = hue2rgb(p, q, h);
      b = hue2rgb(p, q, h - 1/3);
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
    
    if (color.startsWith('#')) {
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
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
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
      ratio: Math.round(ratio * 100) / 100, // Round to 2 decimal places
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
    const ratio = this.contrastRatio(color1, color2);
    
    return {
      ratio: Math.round(ratio * 100) / 100, // Round to 2 decimal places
      aa: ratio >= 4.5,
      aaLarge: ratio >= 3,
      aaa: ratio >= 7,
      aaaLarge: ratio >= 4.5
    };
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
}
