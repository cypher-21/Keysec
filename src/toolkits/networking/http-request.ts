import { parseHttpUrl } from './utils';

export function formatHttpRequest(method: string, inputUrl: string, inputHeaders: string, body: string, format: string): string {
    const url = parseHttpUrl(inputUrl);
    if (url.username || url.password) throw new Error('Remove credentials from the URL and use a header instead');
    url.hash = '';
    const names = new Set<string>();
    const headers: [string, string][] = [];
    for (const line of inputHeaders.split(/\r?\n/)) {
        if (!line.trim()) continue;
        const match = /^([!#$%&'*+.^_`|~\w-]+):([^\x00-\x08\x0a-\x1f\x7f]*)$/.exec(line);
        if (!match) throw new Error('Enter headers as Name: Value, one per line');
        const name = match[1].toLowerCase();
        if (['host','content-length','transfer-encoding'].includes(name)) {
            throw new Error('Host and body framing are generated automatically');
        }
        if (names.has(name)) throw new Error('Use each header name once');
        names.add(name);
        headers.push([match[1], match[2].trim()]);
    }
    if ((method === 'GET' || method === 'HEAD') && body && (format === 'fetch' || format === 'all')) {
        throw new Error('Fetch does not support a body on GET or HEAD');
    }

    const raw = () => [
        `${method} ${url.pathname}${url.search} HTTP/1.1`,
        `Host: ${url.host}`,
        ...headers.map(([name,value]) => `${name}: ${value}`),
        ...(body ? [`Content-Length: ${new TextEncoder().encode(body).length}`] : []),
        '',
        body,
    ].join('\r\n');
    const curl = () => {
        const quote = (text: string) => "'" + text.replace(/'/g, "'\"'\"'") + "'";
        return [
            `curl --request ${method}`,
            ...headers.map(([name,value]) => `--header ${quote(`${name}: ${value}`)}`),
            ...(body ? [`--data-binary ${quote(body)}`] : []),
            `--url ${quote(url.href)}`,
        ].join(' \\\n  ');
    };
    const fetchCode = () => {
        const options = { method, ...(headers.length ? { headers } : {}), ...(body ? { body } : {}) };
        return `fetch(${JSON.stringify(url.href)}, ${JSON.stringify(options, null, 2)})`;
    };
    if (format === 'raw') return raw();
    if (format === 'curl') return curl();
    if (format === 'fetch') return fetchCode();
    if (format === 'all') return [`Raw HTTP\n${raw()}`, `cURL\n${curl()}`, `Fetch API\n${fetchCode()}`].join('\n\n');
    throw new Error('Choose a supported output format');
}
