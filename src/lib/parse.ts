export class ParseUtils {
  static formatJson(input: string, indent: number = 2): string {
    const obj = JSON.parse(input);
    return JSON.stringify(obj, null, indent);
  }

  static minifyJson(input: string): string {
    const obj = JSON.parse(input);
    return JSON.stringify(obj);
  }

  static formatXml(input: string): string {
    // Basic pretty-print using DOMParser and XMLSerializer if available
    if (typeof DOMParser !== 'undefined' && typeof XMLSerializer !== 'undefined') {
      try {
        const parser = new DOMParser();
        const doc = parser.parseFromString(input, 'application/xml');
        const serializer = new XMLSerializer();
        const xmlStr = serializer.serializeToString(doc);
        // Simple indentation by inserting newlines between tags
        const formatted = xmlStr
          .replace(/>(\s*)</g, '>$1\n<')
          .split('\n')
          .map((line) => line.trim())
          .filter(Boolean);
        let indent = 0;
        const result: string[] = [];
        for (const line of formatted) {
          if (line.match(/^<\//)) indent = Math.max(indent - 1, 0);
          result.push('  '.repeat(indent) + line);
          if (line.match(/^<[^!?/][^>]*[^/]>/)) indent++;
        }
        return result.join('\n');
      } catch {
        // Fallback to basic formatting if browser XML processing fails
        return this.basicXmlFormat(input);
      }
    }
    // Fallback for Node.js environment or when DOMParser is not available
    return this.basicXmlFormat(input);
  }

  private static basicXmlFormat(input: string): string {
    // Simple XML formatting for environments without full XML parsing support
    try {
      // Remove whitespace between tags
      const formatted = input.replace(/>(\s*)</g, '>\n<');

      // Add indentation
      const lines = formatted.split('\n');
      let indent = 0;
      const result: string[] = [];

      for (const line of lines) {
        const trimmedLine = line.trim();
        if (!trimmedLine) continue;

        // Decrease indent for closing tags
        if (trimmedLine.startsWith('</')) {
          indent = Math.max(indent - 1, 0);
        }

        // Add indented line
        result.push('  '.repeat(indent) + trimmedLine);

        // Increase indent for opening tags (not self-closing)
        if (trimmedLine.startsWith('<') &&
          !trimmedLine.startsWith('</') &&
          !trimmedLine.endsWith('/>') &&
          !trimmedLine.startsWith('<?') &&
          !trimmedLine.startsWith('<!')) {
          indent++;
        }
      }

      return result.join('\n');
    } catch {
      // If all else fails, return the original XML
      return input;
    }
  }

  static jwtDecode(token: string): { header: Record<string, unknown>; payload: Record<string, unknown>; signature: string } {
    // Remove whitespace/newlines from the entire token first
    const cleanToken = token.replace(/\s+/g, '');
    const parts = cleanToken.split('.');

    // Allow forgiving split if user pasted with spaces/newlines but kept structure
    if (parts.length !== 3) throw new Error('Invalid JWT: expected 3 parts (header.payload.signature)');

    const [h, p, s] = parts;

    const decodeB64Url = (b64url: string) => {
      // Robust base64url decoding
      const input = b64url.replace(/-/g, '+').replace(/_/g, '/');
      const pad = input.length % 4;
      const padded = pad ? input + '='.repeat(4 - pad) : input;

      try {
        const bin = atob(padded);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        return new TextDecoder().decode(bytes);
      } catch (e) {
        throw new Error(`Failed to decode Base64 string: ${(e as Error).message}`);
      }
    };

    try {
      const header = JSON.parse(decodeB64Url(h));
      const payload = JSON.parse(decodeB64Url(p));
      return { header, payload, signature: s };
    } catch (e) {
      throw new Error(`Invalid JWT structure: ${(e as Error).message}`);
    }
  }

  static regexTest(input: string, pattern: string, flags: string = ''): { matches: string[]; groups: unknown[] } {
    let re: RegExp;
    try {
      re = new RegExp(pattern, flags);
    } catch (e) {
      throw new Error('Invalid regular expression: ' + (e as Error).message);
    }
    const matches: string[] = [];
    const groups: unknown[] = [];
    if (!flags.includes('g')) {
      const m = input.match(re);
      if (m) {
        matches.push(m[0]);
        groups.push(m.groups || null);
      }
      return { matches, groups };
    }
    let m: RegExpExecArray | null;
    while ((m = re.exec(input)) !== null) {
      matches.push(m[0]);
      groups.push(m.groups || null);
      if (m.index === re.lastIndex) re.lastIndex++; // avoid infinite loop for zero-length matches
    }
    return { matches, groups };
  }

  // Encode to base64url (no padding)
  private static toBase64Url(bytes: Uint8Array): string {
    let binary = '';
    for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
    const b64 = btoa(binary);
    return b64.replace(/=+$/g, '').replace(/\+/g, '-').replace(/\//g, '_');
  }

  private static utf8Encode(str: string): Uint8Array {
    return new TextEncoder().encode(str);
  }

  // Minimal JWT HS256 encoder (header + payload as JSON -> token)
  static async jwtEncodeHS256(payloadJson: string, secret: string, header: Record<string, unknown> = { alg: 'HS256', typ: 'JWT' }): Promise<string> {
    // parse payload JSON
    const payload = JSON.parse(payloadJson);
    const headerStr = JSON.stringify(header);
    const payloadStr = JSON.stringify(payload);

    const headerB64 = this.toBase64Url(this.utf8Encode(headerStr));
    const payloadB64 = this.toBase64Url(this.utf8Encode(payloadStr));
    const signingInput = `${headerB64}.${payloadB64}`;

    // HMAC-SHA-256 using Web Crypto API
    const keyData = this.utf8Encode(secret);
    const cryptoKey = await crypto.subtle.importKey(
      'raw',
      keyData.buffer as ArrayBuffer,
      { name: 'HMAC', hash: { name: 'SHA-256' } },
      false,
      ['sign']
    );
    const sig = new Uint8Array(
      await crypto.subtle.sign('HMAC', cryptoKey, this.utf8Encode(signingInput).buffer as ArrayBuffer)
    );
    const sigB64 = this.toBase64Url(sig);
    return `${signingInput}.${sigB64}`;
  }
}
