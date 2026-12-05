import { it, expect } from 'vitest';
import { writeFileSync } from 'node:fs';
import { allTools } from '@/core/registry';
import { executeTool } from '@/core/execution';
import { keyFixture } from './catalog-key-fixtures';
it('executes available catalog examples and records missing fixtures honestly', async () => {
  const rows = [];
  for (const tool of allTools) {
    const inputs = await keyFixture(tool);
    const missing = tool.inputs.filter(f => f.required && (inputs[f.name] === '' || inputs[f.name] === undefined));
    if (tool.execution === 'main' || tool.customComponent || missing.length) {
      rows.push({id:tool.id,status:'needs-fixture',reason: tool.execution === 'main' ? 'browser required' : tool.customComponent ? 'custom interface' : missing.map(f=>f.name).join(', ')}); continue;
    }
    const result = await executeTool(tool,inputs);
    rows.push({id:tool.id,status:result.success?'executed':'failed',error:result.error,output:typeof result.output === 'string'?result.output.slice(0,400):'bytes'});
  }
  writeFileSync('docs/tool-audit-baseline.json',JSON.stringify(rows,null,2));
  expect(rows.length).toBe(allTools.length);
  expect(rows.filter(row=>row.status==='failed')).toEqual([]);
},120000);
