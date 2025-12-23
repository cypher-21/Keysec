/**
 * QR Code and Barcode utilities
 */

export class QRBarcode {
  /**
   * Generate a QR code as a data URL
   */
  static async generateQRCode(
    data: string,
    size: number = 200,
    margin: number = 1,
    color: string = '#000000',
    backgroundColor: string = '#ffffff'
  ): Promise<string> {
    try {
      // Dynamically import qrcode library
      const QRCode = (await import('qrcode')).default;
      
      // Generate QR code as data URL
      return await QRCode.toDataURL(data, {
        width: size,
        margin,
        color: {
          dark: color,
          light: backgroundColor
        },
        type: 'image/png'
      });
    } catch (error) {
      console.error('Error generating QR code:', error);
      throw new Error('Failed to generate QR code. Make sure qrcode package is installed.');
    }
  }

  /**
   * Validate QR code data
   */
  static validateQRData(data: string): { valid: boolean; reason?: string } {
    if (!data || data.trim().length === 0) {
      return { valid: false, reason: 'Data cannot be empty' };
    }
    
    // Maximum length for QR codes varies by type, but we'll set a reasonable limit
    const maxLength = 4000; // For alphanumeric content, can be up to 4296 chars
    
    if (data.length > maxLength) {
      return { 
        valid: false, 
        reason: `Data is too long. Maximum length is ${maxLength} characters.` 
      };
    }
    
    return { valid: true };
  }

  /**
   * Generate a safe preview of the QR code data
   * (truncates long data for display)
   */
  static generateSafePreview(data: string, maxLength: number = 100): string {
    if (!data) return '';
    
    // Truncate if needed
    if (data.length > maxLength) {
      return `${data.substring(0, maxLength)}... (${data.length - maxLength} more characters)`;
    }
    
    return data;
  }

  /**
   * Generate a barcode (Code 128 format)
   * Note: This is a placeholder - actual implementation would require a barcode library
   */
  static async generateBarcode(
    data: string,
    width: number = 2,
    height: number = 100,
    _displayValue: boolean = true
  ): Promise<string> {
    try {
      void _displayValue; // intentionally unused in placeholder implementation
      // This is a simplified implementation
      // In a real app, you would use a barcode library like JsBarcode
      console.warn('Barcode generation requires a barcode library like JsBarcode');
      
      // Return a placeholder data URL for demonstration
      return `data:image/svg+xml,${encodeURIComponent(
        `<svg width="${width * data.length * 10}" height="${height}" 
             xmlns="http://www.w3.org/2000/svg">
          <rect width="100%" height="100%" fill="white"/>
          <text x="10" y="30" font-family="monospace">Barcode: ${data}</text>
          <text x="10" y="60" font-size="10">(Barcode generation requires JsBarcode)</text>
        </svg>`
      )}`;
      
      // Actual implementation would look more like this:
      /*
      const JsBarcode = (await import('jsbarcode')).default;
      const canvas = document.createElement('canvas');
      JsBarcode(canvas, data, {
        format: 'CODE128',
        width,
        height,
        displayValue,
        margin: 10,
        fontSize: 16
      });
      return canvas.toDataURL('image/png');
      */
    } catch (error) {
      console.error('Error generating barcode:', error);
      throw new Error('Failed to generate barcode. Make sure JsBarcode is installed.');
    }
  }

  /**
   * Validate barcode data
   */
  static validateBarcodeData(data: string, type: string = 'CODE128'): { valid: boolean; reason?: string } {
    if (!data || data.trim().length === 0) {
      return { valid: false, reason: 'Data cannot be empty' };
    }
    
    // Basic validation based on barcode type
    switch (type) {
      case 'CODE128':
        // CODE128 can encode all 128 ASCII characters
        if (!/^[\x00-\x7F]+$/.test(data)) {
          return { valid: false, reason: 'CODE128 can only contain ASCII characters' };
        }
        break;
        
      case 'EAN13':
        // EAN-13 must be 12 or 13 digits (with or without check digit)
        if (!/^\d{12,13}$/.test(data)) {
          return { valid: false, reason: 'EAN-13 must be 12 or 13 digits' };
        }
        break;
        
      // Add more barcode types as needed
      
      default:
        return { valid: false, reason: `Unsupported barcode type: ${type}` };
    }
    
    return { valid: true };
  }
}
