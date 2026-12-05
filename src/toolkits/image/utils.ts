/**
 * Image Tools Toolkit - Utility functions
 * All operations use the browser's Canvas API - 100% client-side
 */

/**
 * Load an image from a File or base64 string
 */
export function loadImage(source: File | string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
            if (!img.width || !img.height || img.width * img.height > 16_000_000) { reject(new Error('Image must contain 1 to 16 million pixels')); return; }
            resolve(img);
        };
        img.onerror = () => reject(new Error('Failed to load image'));

        if (source instanceof File) {
            const reader = new FileReader();
            reader.onload = (e) => {
                img.src = e.target?.result as string;
            };
            reader.onerror = () => reject(new Error('Failed to read file'));
            reader.readAsDataURL(source);
        } else {
            // Assume base64 or URL
            img.src = source;
        }
    });
}

/**
 * Convert image to specified format
 */
export async function convertImageFormat(
    file: File,
    targetFormat: 'png' | 'jpeg' | 'webp',
    quality: number = 0.92
): Promise<{ dataUrl: string; size: number }> {
    const img = await loadImage(file);
    const canvas = document.createElement('canvas');
    canvas.width = img.width;
    canvas.height = img.height;

    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas not supported');

    // For JPEG, fill with white background (no transparency)
    if (targetFormat === 'jpeg') {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    ctx.drawImage(img, 0, 0);

    const mimeType = `image/${targetFormat}`;
    const dataUrl = canvas.toDataURL(mimeType, quality);
    const size = Math.round((dataUrl.length - `data:${mimeType};base64,`.length) * 0.75);

    return { dataUrl, size };
}

/**
 * Resize image to specified dimensions
 */
export async function resizeImage(
    file: File,
    width: number,
    height: number,
    maintainAspect: boolean = true,
    format: 'png' | 'jpeg' | 'webp' = 'png',
    quality: number = 0.92
): Promise<{ dataUrl: string; width: number; height: number; size: number }> {
    const img = await loadImage(file);

    let targetWidth = width;
    let targetHeight = height;

    if (maintainAspect) {
        const aspectRatio = img.width / img.height;
        if (width / height > aspectRatio) {
            targetWidth = Math.round(height * aspectRatio);
        } else {
            targetHeight = Math.round(width / aspectRatio);
        }
    }

    const canvas = document.createElement('canvas');
    targetWidth = Math.max(1, targetWidth);
    targetHeight = Math.max(1, targetHeight);
    if (targetWidth * targetHeight > 16_000_000) throw new Error('Output exceeds the 16 million pixel limit');
    canvas.width = targetWidth;
    canvas.height = targetHeight;

    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas not supported');

    if (format === 'jpeg') {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

    const mimeType = `image/${format}`;
    const dataUrl = canvas.toDataURL(mimeType, quality);
    const size = Math.round((dataUrl.length - `data:${mimeType};base64,`.length) * 0.75);

    return { dataUrl, width: targetWidth, height: targetHeight, size };
}

/**
 * Compress image by reducing quality
 */
export async function compressImage(
    file: File,
    quality: number = 0.7,
    maxWidth?: number,
    maxHeight?: number
): Promise<{ dataUrl: string; originalSize: number; compressedSize: number; ratio: number }> {
    const img = await loadImage(file);
    const originalSize = file.size;

    let width = img.width;
    let height = img.height;

    // Optionally resize if dimensions exceed max
    if (maxWidth && width > maxWidth) {
        height = Math.round((maxWidth / width) * height);
        width = maxWidth;
    }
    if (maxHeight && height > maxHeight) {
        width = Math.round((maxHeight / height) * width);
        height = maxHeight;
    }

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas not supported');

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, width, height);

    // Always output as JPEG for compression
    const dataUrl = canvas.toDataURL('image/jpeg', quality);
    const compressedSize = Math.round((dataUrl.length - 'data:image/jpeg;base64,'.length) * 0.75);
    const ratio = compressedSize / originalSize;

    return { dataUrl, originalSize, compressedSize, ratio };
}

/**
 * Flip or rotate image
 */
export async function transformImage(
    file: File,
    operation: 'flip-horizontal' | 'flip-vertical' | 'rotate-90' | 'rotate-180' | 'rotate-270',
    format: 'png' | 'jpeg' | 'webp' = 'png',
    quality: number = 0.92
): Promise<{ dataUrl: string; width: number; height: number }> {
    const img = await loadImage(file);

    const isRotate90or270 = operation === 'rotate-90' || operation === 'rotate-270';
    const canvas = document.createElement('canvas');

    if (isRotate90or270) {
        canvas.width = img.height;
        canvas.height = img.width;
    } else {
        canvas.width = img.width;
        canvas.height = img.height;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas not supported');

    if (format === 'jpeg') {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    ctx.save();

    switch (operation) {
        case 'flip-horizontal':
            ctx.translate(canvas.width, 0);
            ctx.scale(-1, 1);
            break;
        case 'flip-vertical':
            ctx.translate(0, canvas.height);
            ctx.scale(1, -1);
            break;
        case 'rotate-90':
            ctx.translate(canvas.width, 0);
            ctx.rotate(Math.PI / 2);
            break;
        case 'rotate-180':
            ctx.translate(canvas.width, canvas.height);
            ctx.rotate(Math.PI);
            break;
        case 'rotate-270':
            ctx.translate(0, canvas.height);
            ctx.rotate(-Math.PI / 2);
            break;
    }

    ctx.drawImage(img, 0, 0);
    ctx.restore();

    const mimeType = `image/${format}`;
    const dataUrl = canvas.toDataURL(mimeType, quality);

    return { dataUrl, width: canvas.width, height: canvas.height };
}

/**
 * Extract dominant colors from image
 */
export async function extractColors(
    file: File,
    numColors: number = 5
): Promise<{ colors: string[]; palette: { hex: string; rgb: string; count: number }[] }> {
    const img = await loadImage(file);

    // Sample at a smaller size for performance
    const sampleSize = 100;
    const canvas = document.createElement('canvas');
    const scale = Math.min(sampleSize / img.width, sampleSize / img.height, 1);
    canvas.width = Math.max(1, Math.round(img.width * scale));
    canvas.height = Math.max(1, Math.round(img.height * scale));

    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas not supported');

    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const pixels = imageData.data;

    // Count colors (quantized to reduce unique colors)
    const colorCounts: Map<string, number> = new Map();
    const quantize = (v: number) => Math.min(255, Math.round(v / 32) * 32);

    for (let i = 0; i < pixels.length; i += 4) {
        const r = quantize(pixels[i]);
        const g = quantize(pixels[i + 1]);
        const b = quantize(pixels[i + 2]);
        const a = pixels[i + 3];

        if (a < 128) continue; // Skip transparent pixels

        const key = `${r},${g},${b}`;
        colorCounts.set(key, (colorCounts.get(key) || 0) + 1);
    }

    // Sort by count and take top N
    const sorted = [...colorCounts.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, numColors);

    const palette = sorted.map(([rgb, count]) => {
        const [r, g, b] = rgb.split(',').map(Number);
        const hex = '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('');
        return { hex, rgb: `rgb(${r}, ${g}, ${b})`, count };
    });

    return {
        colors: palette.map(p => p.hex),
        palette
    };
}

/**
 * Get image information
 */
export async function getImageInfo(file: File): Promise<{
    name: string;
    type: string;
    size: number;
    width: number;
    height: number;
    aspectRatio: string;
}> {
    const img = await loadImage(file);

    const gcd = (a: number, b: number): number => b === 0 ? a : gcd(b, a % b);
    const divisor = gcd(img.width, img.height);
    const aspectRatio = `${img.width / divisor}:${img.height / divisor}`;

    return {
        name: file.name,
        type: file.type,
        size: file.size,
        width: img.width,
        height: img.height,
        aspectRatio
    };
}

/**
 * Convert image to grayscale
 */
export async function toGrayscale(
    file: File,
    format: 'png' | 'jpeg' | 'webp' = 'png',
    quality: number = 0.92
): Promise<{ dataUrl: string }> {
    const img = await loadImage(file);
    const canvas = document.createElement('canvas');
    canvas.width = img.width;
    canvas.height = img.height;

    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas not supported');

    ctx.drawImage(img, 0, 0);
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const pixels = imageData.data;

    for (let i = 0; i < pixels.length; i += 4) {
        const gray = 0.299 * pixels[i] + 0.587 * pixels[i + 1] + 0.114 * pixels[i + 2];
        pixels[i] = gray;
        pixels[i + 1] = gray;
        pixels[i + 2] = gray;
    }

    ctx.putImageData(imageData, 0, 0);

    const mimeType = `image/${format}`;
    const dataUrl = canvas.toDataURL(mimeType, quality);

    return { dataUrl };
}

/**
 * Invert image colors
 */
export async function invertColors(
    file: File,
    format: 'png' | 'jpeg' | 'webp' = 'png',
    quality: number = 0.92
): Promise<{ dataUrl: string }> {
    const img = await loadImage(file);
    const canvas = document.createElement('canvas');
    canvas.width = img.width;
    canvas.height = img.height;

    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas not supported');

    ctx.drawImage(img, 0, 0);
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const pixels = imageData.data;

    for (let i = 0; i < pixels.length; i += 4) {
        pixels[i] = 255 - pixels[i];
        pixels[i + 1] = 255 - pixels[i + 1];
        pixels[i + 2] = 255 - pixels[i + 2];
    }

    ctx.putImageData(imageData, 0, 0);

    const mimeType = `image/${format}`;
    const dataUrl = canvas.toDataURL(mimeType, quality);

    return { dataUrl };
}

/**
 * Format bytes to human readable
 */
export function formatBytes(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}
