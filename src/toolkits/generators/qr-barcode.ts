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
        if (!data || data.trim().length === 0) {
            throw new Error('Data cannot be empty');
        }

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

        const maxLength = 4000;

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
     */
    static generateSafePreview(data: string, maxLength: number = 100): string {
        if (!data) return '';

        if (data.length > maxLength) {
            return `${data.substring(0, maxLength)}... (${data.length - maxLength} more characters)`;
        }

        return data;
    }

    /**
     * Generate a barcode (Code 128 format)
     */
    static async generateBarcode(
        data: string,
        width: number = 2,
        height: number = 100,
        _displayValue: boolean = true
    ): Promise<string> {
        if (!data || data.trim().length === 0) {
            throw new Error('Data cannot be empty');
        }

        try {
            void _displayValue;
            // Placeholder SVG - use JsBarcode for production
            return `data:image/svg+xml,${encodeURIComponent(
                `<svg width="${width * data.length * 10}" height="${height}" 
             xmlns="http://www.w3.org/2000/svg">
          <rect width="100%" height="100%" fill="white"/>
          <text x="10" y="30" font-family="monospace">Barcode: ${data}</text>
          <text x="10" y="60" font-size="10">(Install JsBarcode for production barcodes)</text>
        </svg>`
            )}`;
        } catch (error) {
            console.error('Error generating barcode:', error);
            throw new Error('Failed to generate barcode.');
        }
    }

    /**
     * Validate barcode data
     */
    static validateBarcodeData(data: string, type: string = 'CODE128'): { valid: boolean; reason?: string } {
        if (!data || data.trim().length === 0) {
            return { valid: false, reason: 'Data cannot be empty' };
        }

        switch (type) {
            case 'CODE128':
                if (!/^[\x00-\x7F]+$/.test(data)) {
                    return { valid: false, reason: 'CODE128 can only contain ASCII characters' };
                }
                break;

            case 'EAN13':
                if (!/^\d{12,13}$/.test(data)) {
                    return { valid: false, reason: 'EAN-13 must be 12 or 13 digits' };
                }
                break;

            default:
                return { valid: false, reason: `Unsupported barcode type: ${type}` };
        }

        return { valid: true };
    }
}
