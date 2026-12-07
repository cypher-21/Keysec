import { formatBytes } from '@/lib/utils';

export { formatBytes };
export type ImageFormat = 'png' | 'jpeg' | 'webp';
type Transform = 'flip-horizontal' | 'flip-vertical' | 'rotate-90' | 'rotate-180' | 'rotate-270';
const maxPixels = 16_000_000;

export async function loadImage(file: File): Promise<HTMLImageElement> {
    const source = URL.createObjectURL(file);
    try {
        const img = new Image();
        img.src = source;
        try {
            await img.decode();
        } catch {
            throw new Error('Unable to decode this image. Choose a supported image file.');
        }
        if (!img.naturalWidth || !img.naturalHeight || img.naturalWidth * img.naturalHeight > maxPixels) {
            throw new Error('Image must contain 1 to 16 million pixels');
        }
        return img;
    } finally {
        URL.revokeObjectURL(source);
    }
}

function makeCanvas(width: number, height: number) {
    if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1) {
        throw new Error('Image dimensions must be positive whole pixels');
    }
    if (width * height > maxPixels) throw new Error('Output exceeds the 16 million pixel limit');
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas rendering is unavailable');
    return { canvas, context };
}

async function encodeImage(canvas: HTMLCanvasElement, context: CanvasRenderingContext2D, format: ImageFormat, quality?: number) {
    if (format === 'jpeg') {
        context.save();
        context.globalCompositeOperation = 'destination-over';
        context.fillStyle = '#FFFFFF';
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.restore();
    }

    const mimeType = `image/${format}`;
    const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(result => {
            if (!result || result.type !== mimeType) {
                reject(new Error(`This browser could not encode the output as ${format.toUpperCase()}`));
            } else {
                resolve(result);
            }
        }, mimeType, quality);
    });
    const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Could not read the encoded image'));
        reader.readAsDataURL(blob);
    });
    return { dataUrl, size: blob.size, width: canvas.width, height: canvas.height };
}

function drawImage(img: HTMLImageElement, width: number, height: number) {
    const target = makeCanvas(width, height);
    target.context.drawImage(img, 0, 0, width, height);
    return target;
}

function fittedDimensions(img: HTMLImageElement, maxWidth: number, maxHeight: number, upscale: boolean) {
    const scale = Math.min(maxWidth / img.naturalWidth, maxHeight / img.naturalHeight, upscale ? Infinity : 1);
    return {
        width: Math.max(1, Math.round(img.naturalWidth * scale)),
        height: Math.max(1, Math.round(img.naturalHeight * scale)),
    };
}

function checkBounds(...bounds: (number | undefined)[]) {
    if (bounds.some(bound => bound !== undefined && (!Number.isInteger(bound) || bound < 1))) {
        throw new Error('Image dimensions must be positive whole pixels');
    }
}

export function imageFilename(name: string, format: ImageFormat, suffix = ''): string {
    const dot = name.lastIndexOf('.');
    const stem = dot > 0 ? name.slice(0, dot) : name;
    return `${stem || 'image'}${suffix}.${format === 'jpeg' ? 'jpg' : format}`;
}

export async function convertImageFormat(file: File, format: ImageFormat, quality = 0.92) {
    const img = await loadImage(file);
    const { canvas, context } = drawImage(img, img.naturalWidth, img.naturalHeight);
    return encodeImage(canvas, context, format, quality);
}

export async function resizeImage(file: File, width: number, height: number, maintainAspect = true, format: ImageFormat = 'png') {
    checkBounds(width, height);
    const img = await loadImage(file);
    const dimensions = maintainAspect ? fittedDimensions(img, width, height, true) : { width, height };
    const { canvas, context } = drawImage(img, dimensions.width, dimensions.height);
    return encodeImage(canvas, context, format, 0.92);
}

export async function compressImage(file: File, quality = 0.7, maxWidth?: number, maxHeight?: number) {
    checkBounds(maxWidth, maxHeight);
    const img = await loadImage(file);
    const { width, height } = fittedDimensions(img, maxWidth ?? Infinity, maxHeight ?? Infinity, false);
    const { canvas, context } = drawImage(img, width, height);
    return encodeImage(canvas, context, 'jpeg', quality);
}

export async function transformImage(file: File, operation: Transform, format: ImageFormat = 'png') {
    const img = await loadImage(file);
    const swapAxes = operation === 'rotate-90' || operation === 'rotate-270';
    const { width, height } = { width: img.naturalWidth, height: img.naturalHeight };
    const { canvas, context } = makeCanvas(swapAxes ? height : width, swapAxes ? width : height);
    context.save();
    switch (operation) {
        case 'flip-horizontal':
            context.translate(width, 0);
            context.scale(-1, 1);
            break;
        case 'flip-vertical':
            context.translate(0, height);
            context.scale(1, -1);
            break;
        case 'rotate-90':
            context.translate(height, 0);
            context.rotate(Math.PI / 2);
            break;
        case 'rotate-180':
            context.translate(width, height);
            context.rotate(Math.PI);
            break;
        case 'rotate-270':
            context.translate(0, width);
            context.rotate(-Math.PI / 2);
            break;
    }
    context.drawImage(img, 0, 0);
    context.restore();
    return encodeImage(canvas, context, format, 0.92);
}

export async function extractColors(file: File, numColors = 5) {
    if (!Number.isInteger(numColors) || numColors < 2 || numColors > 16) {
        throw new Error('Choose a whole number of colors from 2 to 16');
    }
    const img = await loadImage(file);
    const { width, height } = fittedDimensions(img, 100, 100, false);
    const { context } = drawImage(img, width, height);
    const { data } = context.getImageData(0, 0, width, height);
    const groups = new Map<number, { red: number; green: number; blue: number; count: number }>();
    for (let index = 0; index < data.length; index += 4) {
        const [red, green, blue, alpha] = [data[index], data[index + 1], data[index + 2], data[index + 3]];
        if (alpha < 128) continue;
        const key = (red >> 5) * 64 + (green >> 5) * 8 + (blue >> 5);
        const group = groups.get(key) ?? { red: 0, green: 0, blue: 0, count: 0 };
        group.red += red;
        group.green += green;
        group.blue += blue;
        group.count++;
        groups.set(key, group);
    }
    return [...groups.values()].sort((a, b) => b.count - a.count).slice(0, numColors).map(group => {
        const channels = [group.red, group.green, group.blue].map(sum => Math.round(sum / group.count));
        return {
            hex: '#' + channels.map(channel => channel.toString(16).padStart(2, '0')).join(''),
            rgb: `rgb(${channels.join(', ')})`,
        };
    });
}

export async function getImageInfo(file: File) {
    const img = await loadImage(file);
    const width = img.naturalWidth;
    const height = img.naturalHeight;
    const gcd = (a: number, b: number): number => b === 0 ? a : gcd(b, a % b);
    const divisor = gcd(width, height);
    return { name: file.name, type: file.type, size: file.size, width, height, aspectRatio: `${width / divisor}:${height / divisor}` };
}

export async function applyImageEffect(file: File, effect: 'grayscale' | 'invert', format: ImageFormat = 'png') {
    const img = await loadImage(file);
    const { canvas, context } = drawImage(img, img.naturalWidth, img.naturalHeight);
    const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
    const pixels = imageData.data;
    for (let index = 0; index < pixels.length; index += 4) {
        if (effect === 'grayscale') {
            const gray = 0.299 * pixels[index] + 0.587 * pixels[index + 1] + 0.114 * pixels[index + 2];
            pixels[index] = pixels[index + 1] = pixels[index + 2] = gray;
        } else {
            pixels[index] = 255 - pixels[index];
            pixels[index + 1] = 255 - pixels[index + 1];
            pixels[index + 2] = 255 - pixels[index + 2];
        }
    }
    context.putImageData(imageData, 0, 0);
    return encodeImage(canvas, context, format, 0.92);
}
