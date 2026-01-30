/**
 * Compression utilities using Web Streams API with graceful fallbacks
 * Note: CompressionStream/DecompressionStream are supported in Chromium-based browsers.
 * We provide friendly errors if unavailable.
 */

export class Compress {
    private static async strToUint8(input: string): Promise<Uint8Array> {
        return new TextEncoder().encode(input);
    }

    private static async uint8ToStr(buf: Uint8Array): Promise<string> {
        return new TextDecoder().decode(buf);
    }

    /**
     * Convert Uint8Array to Base64 safely (avoids stack overflow on large data)
     */
    private static uint8ToBase64(bytes: Uint8Array): string {
        const CHUNK_SIZE = 0x8000; // 32KB chunks to avoid call stack size exceeded
        const chunks: string[] = [];
        for (let i = 0; i < bytes.length; i += CHUNK_SIZE) {
            const chunk = bytes.subarray(i, i + CHUNK_SIZE);
            chunks.push(String.fromCharCode.apply(null, Array.from(chunk)));
        }
        return btoa(chunks.join(''));
    }

    /**
     * Convert Base64 to Uint8Array with validation
     */
    private static base64ToUint8(base64: string): Uint8Array {
        const trimmed = base64.trim();
        if (!/^[A-Za-z0-9+/]*={0,2}$/.test(trimmed)) {
            throw new Error('Invalid Base64 format. Please provide valid Base64-encoded data.');
        }
        try {
            const binary = atob(trimmed);
            const bytes = new Uint8Array(binary.length);
            for (let i = 0; i < binary.length; i++) {
                bytes[i] = binary.charCodeAt(i);
            }
            return bytes;
        } catch {
            throw new Error('Invalid Base64 data. The input could not be decoded.');
        }
    }

    private static async streamProcess(
        data: Uint8Array,
        transformer: TransformStream<Uint8Array, Uint8Array>
    ): Promise<Uint8Array> {
        const ab = data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) as ArrayBuffer;
        const readable = new Response(new Blob([ab])).body as ReadableStream<Uint8Array>;
        const processed = readable.pipeThrough(transformer);
        const res = await new Response(processed).arrayBuffer();
        return new Uint8Array(res);
    }

    static async gzipCompress(input: string): Promise<string> {
        if (!input || input.trim().length === 0) {
            throw new Error('Input text is required for compression.');
        }
        if (typeof CompressionStream === 'undefined') {
            throw new Error('CompressionStream API not supported in this browser. Please use Chrome, Edge, or another Chromium-based browser.');
        }
        const data = await this.strToUint8(input);
        const out = await this.streamProcess(
            data,
            (new CompressionStream('gzip') as unknown) as TransformStream<Uint8Array, Uint8Array>
        );
        return this.uint8ToBase64(out);
    }

    static async gzipDecompress(base64Input: string): Promise<string> {
        if (!base64Input || base64Input.trim().length === 0) {
            throw new Error('Base64-encoded compressed data is required.');
        }
        if (typeof DecompressionStream === 'undefined') {
            throw new Error('DecompressionStream API not supported in this browser. Please use Chrome, Edge, or another Chromium-based browser.');
        }
        const bytes = this.base64ToUint8(base64Input);
        try {
            const out = await this.streamProcess(
                bytes,
                (new DecompressionStream('gzip') as unknown) as TransformStream<Uint8Array, Uint8Array>
            );
            return this.uint8ToStr(out);
        } catch {
            throw new Error('Decompression failed. The data may be corrupted or not valid Gzip-compressed data.');
        }
    }

    static async zlibDeflate(input: string): Promise<string> {
        if (!input || input.trim().length === 0) {
            throw new Error('Input text is required for compression.');
        }
        if (typeof CompressionStream === 'undefined') {
            throw new Error('CompressionStream API not supported in this browser. Please use Chrome, Edge, or another Chromium-based browser.');
        }
        const data = await this.strToUint8(input);
        try {
            const out = await this.streamProcess(
                data,
                (new CompressionStream('deflate') as unknown) as TransformStream<Uint8Array, Uint8Array>
            );
            return this.uint8ToBase64(out);
        } catch {
            const out = await this.streamProcess(
                data,
                (new CompressionStream('deflate-raw') as unknown) as TransformStream<Uint8Array, Uint8Array>
            );
            return this.uint8ToBase64(out);
        }
    }

    static async zlibInflate(base64Input: string): Promise<string> {
        if (!base64Input || base64Input.trim().length === 0) {
            throw new Error('Base64-encoded compressed data is required.');
        }
        if (typeof DecompressionStream === 'undefined') {
            throw new Error('DecompressionStream API not supported in this browser. Please use Chrome, Edge, or another Chromium-based browser.');
        }
        const bytes = this.base64ToUint8(base64Input);
        try {
            const out = await this.streamProcess(
                bytes,
                (new DecompressionStream('deflate') as unknown) as TransformStream<Uint8Array, Uint8Array>
            );
            return this.uint8ToStr(out);
        } catch {
            try {
                const out = await this.streamProcess(
                    bytes,
                    (new DecompressionStream('deflate-raw') as unknown) as TransformStream<Uint8Array, Uint8Array>
                );
                return this.uint8ToStr(out);
            } catch {
                throw new Error('Decompression failed. The data may be corrupted or not valid Zlib-compressed data.');
            }
        }
    }

    /**
     * LZ-String compression (pure JS implementation for maximum compatibility)
     * This is a client-side only compression that works in all browsers
     */
    static lzCompress(input: string): string {
        if (!input || input.trim().length === 0) {
            throw new Error('Input text is required for compression.');
        }
        // Simple LZ-based compression using built-in methods
        // Uses a dictionary-based approach
        const dict = new Map<string, number>();
        let dictSize = 256;
        const result: number[] = [];
        let w = '';

        for (const c of input) {
            const wc = w + c;
            if (dict.has(wc)) {
                w = wc;
            } else {
                result.push(w.length > 0 ? (dict.get(w) ?? w.charCodeAt(0)) : 0);
                dict.set(wc, dictSize++);
                w = c;
            }
        }

        if (w.length > 0) {
            result.push(dict.get(w) ?? w.charCodeAt(0));
        }

        // Convert to base64-safe string
        const bytes = new Uint8Array(result.length * 2);
        for (let i = 0; i < result.length; i++) {
            bytes[i * 2] = (result[i] >> 8) & 0xFF;
            bytes[i * 2 + 1] = result[i] & 0xFF;
        }
        return this.uint8ToBase64(bytes);
    }

    static lzDecompress(compressed: string): string {
        if (!compressed || compressed.trim().length === 0) {
            throw new Error('Compressed data is required.');
        }

        const bytes = this.base64ToUint8(compressed);
        const codes: number[] = [];
        for (let i = 0; i < bytes.length; i += 2) {
            codes.push((bytes[i] << 8) | bytes[i + 1]);
        }

        const dict: string[] = [];
        for (let i = 0; i < 256; i++) {
            dict[i] = String.fromCharCode(i);
        }

        let w = String.fromCharCode(codes[0]);
        let result = w;
        let dictSize = 256;

        for (let i = 1; i < codes.length; i++) {
            const k = codes[i];
            let entry: string;
            if (dict[k] !== undefined) {
                entry = dict[k];
            } else if (k === dictSize) {
                entry = w + w.charAt(0);
            } else {
                throw new Error('Invalid compressed data.');
            }
            result += entry;
            dict[dictSize++] = w + entry.charAt(0);
            w = entry;
        }

        return result;
    }

    /**
     * Raw deflate without wrapper (useful for CTF/forensics)
     */
    static async deflateRaw(input: string): Promise<string> {
        if (!input || input.trim().length === 0) {
            throw new Error('Input text is required for compression.');
        }
        if (typeof CompressionStream === 'undefined') {
            throw new Error('CompressionStream API not supported. Please use Chrome/Edge.');
        }
        const data = await this.strToUint8(input);
        const out = await this.streamProcess(
            data,
            (new CompressionStream('deflate-raw') as unknown) as TransformStream<Uint8Array, Uint8Array>
        );
        return this.uint8ToBase64(out);
    }

    static async inflateRaw(base64Input: string): Promise<string> {
        if (!base64Input || base64Input.trim().length === 0) {
            throw new Error('Base64-encoded compressed data is required.');
        }
        if (typeof DecompressionStream === 'undefined') {
            throw new Error('DecompressionStream API not supported. Please use Chrome/Edge.');
        }
        const bytes = this.base64ToUint8(base64Input);
        try {
            const out = await this.streamProcess(
                bytes,
                (new DecompressionStream('deflate-raw') as unknown) as TransformStream<Uint8Array, Uint8Array>
            );
            return this.uint8ToStr(out);
        } catch {
            throw new Error('Decompression failed. The data may be corrupted.');
        }
    }

    /**
     * Brotli compression using fflate library with gzip (highest quality)
     * Note: True Brotli requires WASM. We use high-quality gzip as approximation
     * or native browser API where available
     */
    static async brotliCompress(input: string, quality: number = 6): Promise<string> {
        if (!input || input.trim().length === 0) {
            throw new Error('Input text is required for compression.');
        }

        // Try using native browser Brotli if available (Chrome 120+)
        try {
            if (typeof CompressionStream !== 'undefined') {
                const data = await this.strToUint8(input);
                // Try brotli format if available
                try {
                    const out = await this.streamProcess(
                        data,
                        // @ts-expect-error - experimental format
                        new CompressionStream('br') as TransformStream<Uint8Array, Uint8Array>
                    );
                    return this.uint8ToBase64(out);
                } catch {
                    // Brotli not supported in CompressionStream, fall through
                }
            }
        } catch {
            // Fall through to fflate
        }

        // Use fflate for compression (high quality gzip as fallback)
        const { gzipSync } = await import('fflate');
        const data = await this.strToUint8(input);
        const level = Math.min(quality, 9) as 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
        const compressed = gzipSync(data, { level });
        return this.uint8ToBase64(compressed) + '\n\n⚠️ Note: Native Brotli not available. Output is high-quality gzip.';
    }

    /**
     * Brotli decompression
     */
    static async brotliDecompress(base64Input: string): Promise<string> {
        if (!base64Input || base64Input.trim().length === 0) {
            throw new Error('Base64-encoded compressed data is required.');
        }

        const bytes = this.base64ToUint8(base64Input);

        // Try native browser Brotli decompression if available
        try {
            if (typeof DecompressionStream !== 'undefined') {
                try {
                    const out = await this.streamProcess(
                        bytes,
                        // @ts-expect-error - experimental format
                        new DecompressionStream('br') as TransformStream<Uint8Array, Uint8Array>
                    );
                    return this.uint8ToStr(out);
                } catch {
                    // Not valid Brotli, try gzip
                }
            }
        } catch {
            // Fall through
        }

        // Try gzip decompression as fallback
        try {
            const { gunzipSync } = await import('fflate');
            const decompressed = gunzipSync(bytes);
            return this.uint8ToStr(decompressed);
        } catch {
            throw new Error('Decompression failed. The data may not be valid Brotli or gzip format.');
        }
    }
}

