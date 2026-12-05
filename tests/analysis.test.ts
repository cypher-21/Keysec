import { it, expect, describe } from 'vitest';
import { extractIndicators, defang, refang, guidedDecode, convertTimestamp, analyzeEmail, inspectHar, inspectSigma, indicatorsCSV, triageFile } from '@/toolkits/forensics/analysis';

describe('local analysis workflows', () => {
  it('deduplicates indicators, validates IPs and retains offsets', () => {
    const text = '192.168.1.1\n192.168.1.1 999.1.1.1 ::1 CVE-2024-12345';
    const list = extractIndicators(text);
    expect(list.find(i => i.type === 'ipv4')).toMatchObject({ count: 2, locations: [{ offset: 0, line: 1 }, { offset: 12, line: 2 }] });
    expect(list.some(i => i.value === '999.1.1.1')).toBe(false);
    expect(list.some(i => i.type === 'ipv6' && i.value === '::1')).toBe(true);
    expect(refang(defang('https://example.com/a'))).toBe('https://example.com/a');
    expect(indicatorsCSV(list)).toContain('192[.]168[.]1[.]1');
  });
  it('tracks layers and rejects invalid UTF-8 candidates', () => {
    const candidates = guidedDecode('SGVsbG8lMjB3b3JsZA==');
    expect(candidates).toContainEqual({ operations: ['Base64 → UTF-8', 'URL decode'], output: 'Hello world' });
    expect(guidedDecode('/w==')).toEqual([]);
    expect(() => guidedDecode('x', 20)).toThrow();
  });
  it('retains timestamp precision and handles negative timestamps', () => {
    expect(convertTimestamp('116444736000000000', 'filetime').utc).toBe('1970-01-01T00:00:00.000Z');
    expect(convertTimestamp('2082844800', 'mac').utc).toBe('1970-01-01T00:00:00.000Z');
    expect(convertTimestamp('-1', 'unix-ns').utc).toBe('1969-12-31T23:59:59.999Z');
    expect(convertTimestamp('1700000000123456789', 'unix-ns').unixNanoseconds).toBe('1700000000123456789');
  });
  it('unfolds headers and reports rather than verifies authentication', () => {
    const report = analyzeEmail('From: sender@example.com\r\nSubject: A\r\n folded subject\r\nAuthentication-Results: mx; dkim=pass\r\n\r\nBody');
    expect(report.subject).toEqual(['A folded subject']);
    expect(report.reportedAuthentication).toEqual(['mx; dkim=pass']);
    expect(report.limitations[0]).toContain('not independently verified');
  });
  it('HAR summaries cannot leak secret fields or unknown extensions', () => {
    const secret = 'DO-NOT-EXPORT';
    const report = inspectHar(JSON.stringify({ log: { entries: [{ request: { method: 'POST', url: `https://user:${secret}@example.com/${secret}?token=${secret}`, headers: [{ name: 'Authorization', value: secret }], postData: { text: secret } }, response: { status: 200, content: { text: secret } }, _custom: secret }] } }));
    expect(JSON.stringify(report)).not.toContain(secret);
    expect(report.requests[0]).toMatchObject({ origin: 'https://example.com', hasAuthorization: true, hasRequestBody: true });
  });
  it('Sigma checks distinguish invalid structure from semantic validation', () => {
    expect(inspectSigma('title: Example\nlogsource:\n  product: windows\ndetection:\n  selection:\n    EventID: 1\n  condition: selection').structuralChecksPassed).toBe(true);
    expect(inspectSigma('title: Missing detection').structuralChecksPassed).toBe(false);
  });
  it('file triage operates on native files with a known SHA-256', async () => {
    const report = await triageFile(new File(['abc'], 'sample.txt'));
    expect(report.sha256).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
    expect(report.size).toBe(3);
  });
});
