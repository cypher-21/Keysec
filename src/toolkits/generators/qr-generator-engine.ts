/** QR code generator: PNG data URL + SVG markup with error-correction level selection. */

import QRCode from 'qrcode';

export type ErrorCorrectionLevel = 'L' | 'M' | 'Q' | 'H';

export interface QRCodeGeneratorOptions {
  text: string;
  errorCorrectionLevel?: ErrorCorrectionLevel;
  size?: number;
  margin?: number;
  darkColor?: string;
  lightColor?: string;
}

export interface QRCodeGeneratorData {
  text: string;
  version: number;
  errorCorrectionLevel: ErrorCorrectionLevel;
  svgMarkup: string;
  dataUrl: string;
}

export interface QRCodeEngineResult {
  output: string;
  data: QRCodeGeneratorData;
}

export async function generateQRCodeWithAnalysis(
  options: QRCodeGeneratorOptions
): Promise<QRCodeEngineResult> {
  const text = (options.text || '').trim();
  if (!text) {
    throw new Error('QR code input text cannot be empty');
  }

  const errorCorrectionLevel: ErrorCorrectionLevel =
    options.errorCorrectionLevel && ['L', 'M', 'Q', 'H'].includes(options.errorCorrectionLevel)
      ? options.errorCorrectionLevel
      : 'M';

  const size = Math.min(1024, Math.max(128, options.size || 300));
  const margin = Math.min(10, Math.max(0, options.margin ?? 2));
  const darkColor = options.darkColor || '#000000';
  const lightColor = options.lightColor || '#ffffff';

  const qr = QRCode.create(text, { errorCorrectionLevel });
  const version = qr.version;

  const color = { dark: darkColor, light: lightColor };
  const svgMarkup = await QRCode.toString(text, {
    type: 'svg',
    margin,
    width: size,
    errorCorrectionLevel,
    color,
  });

  const dataUrl = await QRCode.toDataURL(text, {
    margin,
    width: size,
    errorCorrectionLevel,
    color,
  });

  const data: QRCodeGeneratorData = { text, version, errorCorrectionLevel, svgMarkup, dataUrl };
  return { output: data.dataUrl, data };
}
