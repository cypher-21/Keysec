import { describe, it, expect } from 'vitest';
import { securityTools } from '@/toolkits/security/tools';
import { defensiveGuidance } from '@/toolkits/security/defensive-guidance';
import type { Tool, ToolInput } from '@/core/types';

const sampleText: Record<string, string> = {
  payload: 'alert(1)',
  text: 'apple.com',
  file: '/etc/passwd',
  target: 'https://evil.com',
  command: 'id',
  ip: '10.10.10.10',
};

function defaults(tool: Tool): Record<string, unknown> {
  const values: Record<string, unknown> = {};
  for (const input of tool.inputs) {
    if (input.defaultValue !== undefined) values[input.name] = input.defaultValue;
    else if (input.type === 'number') values[input.name] = input.min ?? 1;
    else values[input.name] = sampleText[input.name] ?? 'test';
  }
  return values;
}

function selectInputs(tool: Tool): ToolInput[] {
  return tool.inputs.filter((i) => i.type === 'select' && Array.isArray(i.options));
}

describe('security cheatsheet expansion', () => {
  for (const tool of securityTools) {
    it(`${tool.id} renders structured, deduplicated sections for every option`, async () => {
      const selects = selectInputs(tool);
      const combinations: Record<string, unknown>[] = [{}];
      for (const select of selects) {
        for (const option of select.options ?? []) {
          combinations.push({ [select.name]: option.value });
        }
      }

      for (const overrides of combinations) {
        const inputs = { ...defaults(tool), ...overrides };
        const result = await tool.execute(inputs);
        expect(result.success, `${tool.id} failed for ${JSON.stringify(overrides)}: ${result.error}`).toBe(true);
        const cheatsheet = (result.metadata as Record<string, unknown> | undefined)?.cheatsheet as
          | { sections: Array<{ title: string; items: string[] }> }
          | undefined;
        expect(cheatsheet, `${tool.id} missing cheatsheet metadata`).toBeTruthy();
        expect(cheatsheet!.sections.length, `${tool.id} ${JSON.stringify(overrides)} has no sections`).toBeGreaterThan(0);
        for (const section of cheatsheet!.sections) {
          expect(section.title.length).toBeGreaterThan(0);
          expect(section.items.length).toBeGreaterThan(0);
          const seen = new Set<string>();
          const dupes: string[] = [];
          for (const item of section.items) {
            if (seen.has(item)) dupes.push(item);
            seen.add(item);
          }
          expect(dupes, `${tool.id}/${section.title} duplicates: ${JSON.stringify(dupes)}`).toEqual([]);
        }
        expect(result.output).not.toContain('\n---\n');
        for (const slug of ['auth-bypass', 'second-order', 'time-based-blind', 'error-based', 'auth-bypass']) {
          expect(result.output).not.toContain(slug);
        }
      }
    });
  }

  it('keeps the Phase 2A injection and object tools registered', () => {
    const ids = new Set(securityTools.map((tool) => tool.id));
    for (const id of [
      'nosql-injection-cheatsheet',
      'graphql-security-cheatsheet',
      'ldap-injection-cheatsheet',
      'xpath-injection-cheatsheet',
      'deserialization-cheatsheet',
      'prototype-pollution-cheatsheet',
      'http-request-smuggling-cheatsheet',
      'cors-misconfiguration-cheatsheet',
      'csrf-cheatsheet',
      'clickjacking-cheatsheet',
      'host-header-injection-cheatsheet',
      'file-upload-bypass-cheatsheet',
      'oauth-oidc-cheatsheet',
      'saml-injection-cheatsheet',
      'csp-bypass-cheatsheet',
      'waf-bypass-cheatsheet',
    ]) {
      expect(ids.has(id), `${id} is not registered`).toBe(true);
    }
  });

  it('keeps the Phase 3A API, race, DOM, cache and session tools registered', () => {
    const ids = new Set(securityTools.map((tool) => tool.id));
    for (const id of [
      'api-bola-bfla-cheatsheet',
      'race-conditions-cheatsheet',
      'dom-clobbering-cheatsheet',
      'hpp-cheatsheet',
      'web-cache-deception-cheatsheet',
      'session-fixation-cheatsheet',
    ]) {
      expect(ids.has(id), `${id} is not registered`).toBe(true);
    }
  });

  it('provides defensive guidance for every security tool', () => {
    for (const tool of securityTools) {
      const guidance = defensiveGuidance[tool.id];
      expect(guidance, `${tool.id} has no defensive guidance`).toBeTruthy();
      expect(guidance.control.length).toBeGreaterThan(0);
      expect(guidance.check.length).toBeGreaterThan(0);
      expect(guidance.source).toMatch(/^https?:\/\//);
      expect(guidance.label.length).toBeGreaterThan(0);
    }
  });
});
