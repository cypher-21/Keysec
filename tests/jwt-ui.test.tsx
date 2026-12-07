// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, it, expect, vi } from 'vitest';
import { createHmac } from 'node:crypto';
import { JWTEncode } from '@/toolkits/jwt/jwt-encode';
import { JWTInteractive } from '@/toolkits/jwt/jwt-interactive';

vi.mock('@/hooks/use-favorites', () => ({
  useFavorites: () => ({ isFavorite: () => false, toggleFavorite: vi.fn(), incrementUsage: vi.fn() }),
}));
vi.mock('@/components/sidebar-toggle', () => ({ SidebarToggle: () => null }));

function setNativeValue(element: HTMLTextAreaElement | HTMLSelectElement, value: string) {
  const proto = element instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLTextAreaElement.prototype;
  Object.getOwnPropertyDescriptor(proto, 'value')!.set!.call(element, value);
  element.dispatchEvent(new Event(element instanceof HTMLSelectElement ? 'change' : 'input', { bubbles: true }));
}

describe('JWT custom UI components', () => {
  it('JWTEncode supports Unicode payloads, Base64/ASCII secrets, and rejects non-HS256 alg', async () => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    const container = document.createElement('div');
    document.body.append(container);
    const root = createRoot(container);

    try {
      await act(async () => {
        root.render(<JWTEncode toolId="jwt-encode" toolName="JWT Encode (HS256)" toolDescription="Desc" />);
      });
      // Wait a microtask for initial async effect
      await act(async () => { await Promise.resolve(); });

      const headerBox = container.querySelector<HTMLTextAreaElement>('textarea[aria-label="JWT Header JSON"]')!;
      const payloadBox = container.querySelector<HTMLTextAreaElement>('textarea[aria-label="JWT Payload JSON"]')!;
      const secretBox = container.querySelector<HTMLTextAreaElement>('textarea[aria-label="Signing Secret"]')!;
      const formatSelect = container.querySelector<HTMLSelectElement>('#jwt-encode-format')!;

      // Unsigned Unicode preview must not crash btoa and must warn it is NOT signed
      await act(async () => {
        setNativeValue(payloadBox, '{"sub":"Ω🙂नमस्ते"}');
        await Promise.resolve();
      });
      expect(container.textContent).toContain('preview is UNSIGNED');
      expect(container.textContent).toContain('.[signature-requires-secret]');
      const copyBtn = container.querySelector<HTMLButtonElement>('button[aria-label="Copy encoded JWT"]')!;
      expect(copyBtn.disabled).toBe(true);

      // Base64 secret encoding produces HMAC matching raw decoded bytes
      const rawKey = Buffer.from([1, 2, 3, 250, 251]);
      await act(async () => {
        setNativeValue(formatSelect, 'Base64');
        setNativeValue(secretBox, rawKey.toString('base64'));
        await new Promise(r => setTimeout(r, 20));
      });
      const expectedSig = (token: string) => {
        const [h, p] = token.split('.');
        return createHmac('sha256', rawKey).update(`${h}.${p}`).digest('base64url');
      };
      const jwtMatch = container.textContent!.match(/ey[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/);
      expect(jwtMatch).not.toBeNull();
      expect(jwtMatch![0].split('.')[2]).toBe(expectedSig(jwtMatch![0]));
      expect(copyBtn.disabled).toBe(false);

      // ASCII rejects non-ASCII characters cleanly
      await act(async () => {
        setNativeValue(formatSelect, 'ASCII');
        setNativeValue(secretBox, 'secret-Ω');
        await Promise.resolve();
      });
      expect(container.textContent).toContain('Invalid Secret (ASCII)');
      expect(container.textContent).not.toContain(jwtMatch![0]);

      // Rejects alg != HS256
      await act(async () => {
        setNativeValue(formatSelect, 'UTF-8');
        setNativeValue(secretBox, 'local-secret');
        setNativeValue(headerBox, '{"alg":"RS256","typ":"JWT"}');
        await Promise.resolve();
      });
      expect(container.textContent).toContain('Header "alg" must be "HS256"');
    } finally {
      await act(async () => root.unmount());
      container.remove();
      vi.unstubAllGlobals();
    }
  });

  it('JWTInteractive distinguishes decoded-only from verified/invalid signatures without mutating the token', async () => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    const container = document.createElement('div');
    document.body.append(container);
    const root = createRoot(container);

    try {
      await act(async () => {
        root.render(<JWTInteractive toolId="jwt-interactive" toolName="JWT Interactive Editor" toolDescription="Desc" />);
      });

      const tokenBox = container.querySelector<HTMLTextAreaElement>('textarea[aria-label="Encoded JWT Token"]')!;
      const secretBox = container.querySelector<HTMLTextAreaElement>('textarea[aria-label="Secret or Public Key"]')!;
      const payloadBox = container.querySelector<HTMLTextAreaElement>('textarea[aria-label="JWT Payload JSON"]')!;

      const headerB64 = Buffer.from('{"alg":"HS256","typ":"JWT"}').toString('base64url');
      const payloadB64 = Buffer.from('{"sub":"interactive","name":"Ω"}').toString('base64url');
      const sigB64 = createHmac('sha256', 'my-secret').update(`${headerB64}.${payloadB64}`).digest('base64url');
      const token = `${headerB64}.${payloadB64}.${sigB64}`;

      await act(async () => {
        setNativeValue(tokenBox, token);
        await new Promise(r => setTimeout(r, 20));
      });
      expect(payloadBox.value).toContain('"name": "Ω"');
      expect(container.textContent).toContain('signature NOT verified');

      // Wrong secret reports Invalid signature without changing tokenBox
      await act(async () => {
        setNativeValue(secretBox, 'wrong-secret');
        await new Promise(r => setTimeout(r, 20));
      });
      expect(container.textContent).toContain('Invalid signature (HS256)');
      expect(tokenBox.value).toBe(token);

      // Right secret reports Signature verified without changing tokenBox
      await act(async () => {
        setNativeValue(secretBox, 'my-secret');
        await new Promise(r => setTimeout(r, 20));
      });
      expect(container.textContent).toContain('Signature verified (HS256)');
      expect(tokenBox.value).toBe(token);
      await act(async () => { setNativeValue(payloadBox, '{'); });
      expect(tokenBox.value).toBe('');
      expect(container.textContent).not.toContain('Signature verified (HS256)');
    } finally {
      await act(async () => root.unmount());
      container.remove();
      vi.unstubAllGlobals();
    }
  });
});
