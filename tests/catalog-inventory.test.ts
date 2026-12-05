import { it, expect } from 'vitest';
import { writeFileSync } from 'node:fs';
import { allTools } from '@/core/registry';
it('records every registered tool in the audit ledger', () => {
  expect(allTools.length).toBe(302);
  writeFileSync('docs/tool-audit-catalog.json', JSON.stringify(allTools.map(t => ({ id:t.id, category:t.category, name:t.name, execution:t.execution, customComponent:t.customComponent, example:t.example, inputs:t.inputs, verification:{functionality:'pending',options:'pending',presentation:'pending',controls:'pending'} })), null, 2));
});
