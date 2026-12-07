import { it, expect } from 'vitest';
import { writeFileSync } from 'node:fs';
import { allTools } from '@/core/registry';
import { executeTool } from '@/core/execution';
import { keyFixture, optionFixture } from './catalog-key-fixtures';
it('audits option variants and invalid input boundaries for the catalog',async()=>{
 const records=[];
 for(const tool of allTools){
  if (process.env.KEYSEC_AUDIT_SCOPE === 'defensive' && tool.category === 'security') {
   records.push({id:tool.id,checks:[],reason:'Generation excluded from defensive audit'});
   continue;
  }
  const inputs=await keyFixture(tool);
  const checks:{field:string;variant:unknown;success:boolean;error?:string}[]=[];
  for(const field of tool.inputs){
   if(field.required){const r=await executeTool(tool,{...inputs,[field.name]:field.type === 'file' ? null : ''});expect(r.success,`${tool.id}.${field.name} missing`).toBe(false);checks.push({field:field.name,variant:'missing required',success:!r.success});}
   if(field.type==='number'){const r=await executeTool(tool,{...inputs,[field.name]:Number.NaN});expect(r.success,`${tool.id}.${field.name} NaN`).toBe(false);checks.push({field:field.name,variant:'NaN rejected',success:!r.success});}
   if(field.type==='select'){const r=await executeTool(tool,{...inputs,[field.name]:'__invalid_option__'});expect(r.success).toBe(false);}
   if(tool.execution==='main'||tool.customComponent)continue;
   const variants=field.type==='select'?field.options?.map(o=>o.value):field.type==='checkbox'?[true,false]:[];
   for(const variant of variants??[]){const r=await executeTool(tool,optionFixture(tool.id,{...inputs,[field.name]:variant},field.name));checks.push({field:field.name,variant,success:r.success,error:r.error});}
  }
  records.push({id:tool.id,checks});
 }
 writeFileSync('docs/tool-option-audit.json',JSON.stringify(records,null,2));
 expect(records.flatMap(r=>r.checks.filter(c=>!c.success).map(c=>({id:r.id,...c})))).toEqual([]);
},120000);

