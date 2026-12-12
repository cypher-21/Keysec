/**
 * UUID generators (v1, v3, v4, v5, v6, v7). Client-side only.
 */

import { md5 } from '@noble/hashes/legacy.js';

function formatUUID(bytes: Uint8Array): string {
    const hex = Array.from(bytes)
        .map(b => b.toString(16).padStart(2, '0'))
        .join('');
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

const GREGORIAN_OFFSET = 122192928000000000n;

export class Generators {
    static generateUUIDv4(): string {
        const bytes = new Uint8Array(16);
        crypto.getRandomValues(bytes);
        bytes[6] = (bytes[6] & 0x0f) | 0x40;
        bytes[8] = (bytes[8] & 0x3f) | 0x80;
        return formatUUID(bytes);
    }

    static generateUUIDv1(): string {
        const timestamp = BigInt(Date.now()) * 10000n + GREGORIAN_OFFSET;
        const timeLow = Number(timestamp & 0xffffffffn);
        const timeMid = Number((timestamp >> 32n) & 0xffffn);
        const timeHigh = Number((timestamp >> 48n) & 0x0fffn) | 0x1000;

        const clockSeq = crypto.getRandomValues(new Uint16Array(1))[0];
        const node = crypto.getRandomValues(new Uint8Array(6));
        node[0] |= 1;

        const clockSeqHi = ((clockSeq >> 8) & 0x3f) | 0x80;
        const clockSeqLow = clockSeq & 0xff;

        return [
            timeLow.toString(16).padStart(8, '0'),
            timeMid.toString(16).padStart(4, '0'),
            timeHigh.toString(16).padStart(4, '0'),
            clockSeqHi.toString(16).padStart(2, '0') + clockSeqLow.toString(16).padStart(2, '0'),
            Array.from(node).map(b => b.toString(16).padStart(2, '0')).join('')
        ].join('-');
    }

    static async generateUUIDv3(name: string, namespace: string = '6ba7b810-9dad-11d1-80b4-00c04fd430c8'): Promise<string> {
        const namespaceBytes = new Uint8Array(
            namespace.replace(/-/g, '').match(/.{2}/g)!.map(byte => parseInt(byte, 16))
        );
        const nameBytes = new TextEncoder().encode(name);
        const data = new Uint8Array(namespaceBytes.length + nameBytes.length);
        data.set(namespaceBytes);
        data.set(nameBytes, namespaceBytes.length);

        const bytes = md5(data);
        bytes[6] = (bytes[6] & 0x0f) | 0x30;
        bytes[8] = (bytes[8] & 0x3f) | 0x80;
        return formatUUID(bytes);
    }

    static async generateUUIDv5(name: string, namespace: string = '6ba7b810-9dad-11d1-80b4-00c04fd430c8'): Promise<string> {
        const namespaceBytes = new Uint8Array(
            namespace.replace(/-/g, '').match(/.{2}/g)!.map(byte => parseInt(byte, 16))
        );
        const nameBytes = new TextEncoder().encode(name);
        const data = new Uint8Array(namespaceBytes.length + nameBytes.length);
        data.set(namespaceBytes);
        data.set(nameBytes, namespaceBytes.length);

        const hashBuffer = await crypto.subtle.digest('SHA-1', data);
        const bytes = new Uint8Array(hashBuffer).slice(0, 16);
        bytes[6] = (bytes[6] & 0x0f) | 0x50;
        bytes[8] = (bytes[8] & 0x3f) | 0x80;
        return formatUUID(bytes);
    }

    static generateUUIDv6(): string {
        const timestamp = BigInt(Date.now()) * 10000n + GREGORIAN_OFFSET;
        const timeHigh = Number((timestamp >> 28n) & 0xffffffffn);
        const timeMid = Number((timestamp >> 12n) & 0xffffn);
        const timeLow = Number(timestamp & 0x0fffn) | 0x6000;

        const clockSeq = crypto.getRandomValues(new Uint16Array(1))[0];
        const node = crypto.getRandomValues(new Uint8Array(6));
        node[0] |= 1;

        const clockSeqHi = ((clockSeq >> 8) & 0x3f) | 0x80;
        const clockSeqLow = clockSeq & 0xff;

        return [
            timeHigh.toString(16).padStart(8, '0'),
            timeMid.toString(16).padStart(4, '0'),
            timeLow.toString(16).padStart(4, '0'),
            clockSeqHi.toString(16).padStart(2, '0') + clockSeqLow.toString(16).padStart(2, '0'),
            Array.from(node).map(b => b.toString(16).padStart(2, '0')).join('')
        ].join('-');
    }

    static generateUUIDv7(): string {
        const now = BigInt(Date.now());
        const bytes = new Uint8Array(16);

        bytes[0] = Number((now >> 40n) & 0xffn);
        bytes[1] = Number((now >> 32n) & 0xffn);
        bytes[2] = Number((now >> 24n) & 0xffn);
        bytes[3] = Number((now >> 16n) & 0xffn);
        bytes[4] = Number((now >> 8n) & 0xffn);
        bytes[5] = Number(now & 0xffn);

        bytes.set(crypto.getRandomValues(new Uint8Array(10)), 6);
        bytes[6] = (bytes[6] & 0x0f) | 0x70;
        bytes[8] = (bytes[8] & 0x3f) | 0x80;
        return formatUUID(bytes);
    }
}
