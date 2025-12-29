/**
 * Checksum utilities - CRC32 implementation
 */

export class Checksum {
    // Table-driven CRC32 implementation (polynomial 0xEDB88320)
    private static table: number[] | null = null;

    private static makeTable(): number[] {
        const table: number[] = [];
        for (let n = 0; n < 256; n++) {
            let c = n;
            for (let k = 0; k < 8; k++) {
                c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
            }
            table[n] = c >>> 0;
        }
        return table;
    }

    static crc32(input: string): string {
        if (!input) {
            throw new Error('Input text is required');
        }
        if (!this.table) this.table = this.makeTable();
        let crc = 0 ^ -1;
        for (let i = 0; i < input.length; i++) {
            const byte = input.charCodeAt(i) & 0xFF;
            crc = (crc >>> 8) ^ (this.table[(crc ^ byte) & 0xFF] as number);
        }
        crc = (crc ^ -1) >>> 0;
        return crc.toString(16).padStart(8, '0');
    }
}
