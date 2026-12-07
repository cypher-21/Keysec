import { DOMParser, XMLSerializer, type Element as XmlElement } from '@xmldom/xmldom';
import { decodeJwtDetailed, isJsonObject, signJwtHmac, utf8Encode } from '@/toolkits/jwt/utils';
export class ParseUtils {
  static formatJson(input: string, indent = 2): string {
    // Validate the grammar, then change whitespace without rebuilding numbers, keys or escapes.
    JSON.parse(input);
    const tokens = input.match(/"(?:\\[\s\S]|[^"\\])*"|[{}\[\],:]|[^\s{}\[\],:"]+/g)!;
    if (!indent) return tokens.join('');
    const parts: string[] = [];
    let depth = 0;
    let length = 0;
    for (let index = 0; index < tokens.length; index++) {
      const token = tokens[index];
      const previous = tokens[index - 1];
      const closes = token === '}' || token === ']';
      if (closes) depth--;
      const opensBefore = previous === '[' || previous === '{';
      const newline = previous === ',' || (closes ? !opensBefore : opensBefore);
      const spaces = newline ? depth * indent : 0;
      length += token.length + (newline ? spaces + 1 : previous === ':' ? 1 : 0);
      if (length > 32 * 1024 * 1024) throw new Error('Formatted JSON exceeds the 32 MiB limit');
      if (newline) parts.push('\n', ' '.repeat(spaces));
      else if (previous === ':') parts.push(' ');
      parts.push(token);
      if (token === '{' || token === '[') depth++;
    }
    return parts.join('');
  }

  static minifyJson(input: string): string {
    return this.formatJson(input, 0);
  }

  static parseXmlDocument(input: string) {
    return new DOMParser({ onError: (_level, message) => { throw new Error(message); } })
      .parseFromString(input, 'application/xml');
  }

  static formatXml(input: string): string {
    const document = this.parseXmlDocument(input);
    let size = input.length;
    const whitespace = (depth: number) => {
      size += 1 + depth * 2;
      if (size > 32 * 1024 * 1024) throw new Error('Formatted XML exceeds the 32 MiB limit');
      return document.createTextNode('\n' + '  '.repeat(depth));
    };
    const indent = (element: XmlElement, depth: number) => {
      if (element.getAttribute('xml:space') === 'preserve') return;
      const children = Array.from(element.childNodes);
      if (!children.some(node => node.nodeType === 1) || children.some(node =>
        node.nodeType === 4 || (node.nodeType === 3 && /[^ \t\r\n]/.test(node.nodeValue ?? '')))) return;
      for (const node of children) {
        if (node.nodeType === 3) {
          element.removeChild(node);
          continue;
        }
        element.insertBefore(whitespace(depth + 1), node);
        if (node.nodeType === 1) indent(node as XmlElement, depth + 1);
      }
      element.appendChild(whitespace(depth));
    };
    if (!document.documentElement) throw new Error('Missing XML root element');
    indent(document.documentElement, 0);
    return new XMLSerializer().serializeToString(document);
  }

  static jwtDecode(token: string): { header: Record<string, unknown>; payload: Record<string, unknown>; signature: string } {
    const { header, payload, signature } = decodeJwtDetailed(token);
    return { header, payload, signature };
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

  // Minimal JWT HS256 encoder (header + payload as JSON -> token)
  static async jwtEncodeHS256(
    payloadJson: string,
    secret: string | Uint8Array,
    header: Record<string, unknown> = { alg: 'HS256', typ: 'JWT' }
  ): Promise<string> {
    const payload = JSON.parse(payloadJson);
    if (!isJsonObject(header)) {
      throw new Error('JWT header must be a JSON object');
    }
    if (!isJsonObject(payload)) {
      throw new Error('JWT payload must be a JSON object');
    }
    const secretBytes = typeof secret === 'string' ? utf8Encode(secret) : secret;
    return signJwtHmac(header, payload, secretBytes, 'HS256');
  }
}
