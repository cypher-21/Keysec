type StreamFormat = 'gzip' | 'deflate' | 'deflate-raw' | 'brotli';

const outputLimit = 32 * 1024 * 1024;

export class Compress {
    /**
     * Convert Uint8Array to Base64 safely (avoids stack overflow on large data)
     */
    private static uint8ToBase64(bytes: Uint8Array): string {
        const CHUNK_SIZE = 0x8000; // 32KB chunks to avoid call stack size exceeded
        const chunks: string[] = [];
        for (let i = 0; i < bytes.length; i += CHUNK_SIZE) {
            const chunk = bytes.subarray(i, i + CHUNK_SIZE);
            chunks.push(String.fromCharCode(...chunk));
        }
        return btoa(chunks.join(''));
    }

    /**
     * Convert Base64 to Uint8Array with validation
     */
    private static base64ToUint8(base64: string): Uint8Array<ArrayBuffer> {
        const trimmed = base64.replace(/[\t\n\f\r ]/g, '');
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
        data: Uint8Array<ArrayBuffer>,
        transformer: CompressionStream | DecompressionStream
    ): Promise<Uint8Array> {
        const readable = new ReadableStream<BufferSource>({
            start(controller) { controller.enqueue(data); controller.close(); },
        });
        const processed = readable.pipeThrough(transformer);
        const reader = processed.getReader();
        const chunks: Uint8Array[] = [];
        let size = 0;
        try {
            while (true) {
                const { value, done } = await reader.read();
                if (done) break;
                size += value.byteLength;
                if (size > outputLimit) throw new Error('Output exceeds the 32 MiB limit');
                chunks.push(value);
            }
        } finally { await reader.cancel(); }
        return this.joinChunks(chunks, size);
    }

    private static joinChunks(chunks: Uint8Array[], size: number): Uint8Array {
        const out = new Uint8Array(size);
        let offset = 0;
        for (const chunk of chunks) { out.set(chunk, offset); offset += chunk.length; }
        return out;
    }

    static async compressText(input: string, format: StreamFormat): Promise<string> {
        if (!input) throw new Error('Enter text to compress.');
        const bytes = new TextEncoder().encode(input);
        let stream: CompressionStream;
        try { stream = new CompressionStream(format as CompressionFormat); }
        catch {
            if (format !== 'brotli') throw new Error(`Compression format ${format} is unavailable in this browser.`);
            const codec = await (await import('brotli-wasm')).default;
            return this.uint8ToBase64(codec.compress(bytes, { quality: 6 }));
        }
        return this.uint8ToBase64(await this.streamProcess(bytes, stream));
    }

    static async decompressBytes(input: string, format: StreamFormat): Promise<Uint8Array> {
        const bytes = this.base64ToUint8(input);
        if (!bytes.length) throw new Error('Enter Base64-encoded compressed data.');
        let stream: DecompressionStream;
        try { stream = new DecompressionStream(format as CompressionFormat); }
        catch {
            if (format !== 'brotli') throw new Error(`Decompression format ${format} is unavailable in this browser.`);
            return this.decodeBrotli(bytes);
        }
        return this.streamProcess(bytes, stream);
    }

    private static async decodeBrotli(bytes: Uint8Array): Promise<Uint8Array> {
        const codec = await (await import('brotli-wasm')).default;
        const stream = new codec.DecompressStream();
        const chunks: Uint8Array[] = [];
        let offset = 0;
        try {
            while (true) {
                const result = stream.decompress(bytes.subarray(offset, offset + 65536), 65536);
                try {
                    if (stream.total_out() > outputLimit) throw new Error('Decompressed output exceeds the 32 MiB limit');
                    offset += result.input_offset;
                    chunks.push(result.buf);
                    if (result.code === codec.BrotliStreamResultCode.ResultSuccess) {
                        if (offset !== bytes.length) throw new Error('Unexpected data after the Brotli stream');
                        return this.joinChunks(chunks, stream.total_out());
                    }
                    if (result.code === codec.BrotliStreamResultCode.NeedsMoreInput && offset === bytes.length) {
                        throw new Error('Incomplete Brotli stream');
                    }
                } finally { result.free(); }
            }
        } finally { stream.free(); }
    }

    static async decompressText(input: string, format: StreamFormat): Promise<string> {
        const bytes = await this.decompressBytes(input, format);
        try { return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes); }
        catch { throw new Error('The decompressed data is not valid UTF-8. Select Raw bytes to download it.'); }
    }

    /** KeySec LZW uses 16-bit big-endian codes. 0xffff marks the UTF-8 format. */
    static lzCompress(input: string): string {
        if (!input) throw new Error('Input text is required for compression.');
        const source = new TextEncoder().encode(input);
        const dict = new Map<number, number>();
        const codes = new Uint8Array(2 + source.length * 2);
        const view = new DataView(codes.buffer);
        view.setUint16(0, 0xffff);
        let offset = 2;
        let nextCode = 256;
        let prefix = source[0];
        for (let i = 1; i < source.length; i++) {
            const byte = source[i];
            const key = prefix * 256 + byte;
            const match = dict.get(key);
            if (match !== undefined) {
                prefix = match;
                continue;
            }
            view.setUint16(offset, prefix);
            offset += 2;
            if (nextCode < 0xffff) dict.set(key, nextCode++);
            prefix = byte;
        }
        view.setUint16(offset, prefix);
        return this.uint8ToBase64(codes.subarray(0, offset + 2));
    }

    static lzDecompress(compressed: string): string {
        const bytes = this.base64ToUint8(compressed);
        if (bytes.length < 4 || bytes.length % 2) throw new Error('Invalid LZW code stream');
        const view = new DataView(bytes.buffer);
        const header = view.getUint16(0);
        const utf8 = header === 0xffff;
        if (!utf8 && header !== 0) throw new Error('Unknown KeySec LZW format');
        // The legacy encoder emitted a leading NUL code and reserved index 256
        // for its first literal. Skip both to decode legacy byte-range text.
        const dict = Array.from({ length: 256 }, (_, i) => String.fromCharCode(i));
        let nextCode = utf8 ? 256 : 257;
        const first = view.getUint16(2);
        if (first >= 256) throw new Error('Invalid first LZW code');
        let word = dict[first];
        const chunks = [word];
        let length = word.length;
        for (let i = 4; i < bytes.length; i += 2) {
            const code = view.getUint16(i);
            const entry = dict[code] ?? (code === nextCode && nextCode < 0xffff ? word + word[0] : undefined);
            if (!entry) throw new Error('Invalid LZW dictionary code');
            length += entry.length;
            if (length > outputLimit) throw new Error('Decompressed output exceeds the 32 MiB limit');
            chunks.push(entry);
            if (nextCode < 0xffff) dict[nextCode++] = word + entry[0];
            word = entry;
        }
        const output = chunks.join('');
        return utf8 ? new TextDecoder('utf-8', { fatal: true, ignoreBOM: true })
            .decode(Uint8Array.from(output, c => c.charCodeAt(0))) : output;
    }

}
