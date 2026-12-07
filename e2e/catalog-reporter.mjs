import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

export default class CatalogReporter {
  #checks = new Map();

  onTestEnd(test, result) {
    const status = result.status === 'timedOut' ? 'failed' : result.status;
    if (status !== 'passed' && status !== 'failed') return;
    for (const { type, description } of result.annotations ?? test.annotations) {
      if (type !== 'catalog-tool' || !description) continue;
      const checks = this.#checks.get(description) ?? new Map();
      checks.set(test.id, { test: test.title, status });
      this.#checks.set(description, checks);
    }
  }

  onEnd() {
    const catalog = JSON.parse(readFileSync('docs/tool-audit-baseline.json', 'utf8'));
    const rows = catalog.map(tool => {
      const browser = [...(this.#checks.get(tool.id)?.values() ?? [])];
      return {
        id: tool.id,
        execution: tool.status === 'needs-fixture' ? 'not-run-by-catalog' : tool.status,
        reference: tool.referenceChecked ? 'passed' : 'not-run-by-catalog',
        browser: browser.length ? browser : 'not-run-by-this-suite',
      };
    });
    mkdirSync('test-results', { recursive: true });
    writeFileSync('test-results/catalog-verification.json', JSON.stringify(rows, null, 2));
  }
}
