import { test,expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { applyPatch } from 'diff';

const cases=[
  {id:'code-minifier',fields:{'Code to Minify':'const sample = "x  // y";\n// remove this\nconsole.log(sample);'},match:/const sample="x  \/\/ y";console\.log\(sample\);/},
  {id:'code-beautifier',fields:{'Code to Beautify':'let x={name:"a  b"};'},match:/name:\s*"a  b"/},
  {id:'markdown-table',fields:{'Input Data':'Value,Value\nleft,right'},match:/\| Value \| Value \|\n\| :--- \| :--- \|\n\| left \| right \|/},
  {id:'json-schema-validator',fields:{'JSON Data':'{"age":"1"}','JSON Schema':'{"type":"object","properties":{"age":{"type":"integer"}}}'},match:/\/age: must be integer/},
  {id:'regex-explainer',fields:{'Regex Pattern':'(cat)','Test String (optional)':'A cat and another cat'},match:/Matches: 1\nMatch 1: "cat"/},
  {id:'ulid-generator',fields:{'Number of ULIDs':'3'},manual:true,match:/^(?:[0-7][0-9A-HJKMNP-TV-Z]{25}\n){2}[0-7][0-9A-HJKMNP-TV-Z]{25}$/},
  {id:'ini-parser',fields:{'INI File':'[__proto__]\na=1\n[main]\nx=a=b\n[main]\ny=2'},match:/"x": "a=b",\n    "y": "2"/},
  {id:'env-parser',fields:{'.env File':'export A="one=two"\n__proto__=value'},match:/"A": "one=two",\n  "__proto__": "value"/},
  {id:'user-agent-randomizer',fields:{'Number of UAs':'2'},manual:true,match:/^Mozilla\/5\.0[^\n]*\n\nMozilla\/5\.0[^\n]*$/},
  {id:'unix-timestamp',fields:{'Input (timestamp or date)':'-1'},match:/1969-12-31T23:59:59\.000Z/},
  {id:'sql-formatter',fields:{'SQL Query':"select 'from  WHERE (value)' as literal from sample;"},match:/'from  WHERE \(value\)' AS literal/},
];

for (const fixture of cases) {
  test('Developer review: '+fixture.id,async ({page})=>{
    test.info().annotations.push({type:'catalog-tool',description:fixture.id});
    await page.setViewportSize({width:390,height:760});
    await page.goto('/tools/'+fixture.id);
    await page.waitForFunction(()=>document.documentElement.matches('.dark,.light'));
    for (const [label,value] of Object.entries(fixture.fields)) await page.getByLabel(label,{exact:true}).fill(value);
    if (fixture.manual) await page.getByRole('button',{name:'Run',exact:true}).click();
    if (fixture.id==='json-schema-validator') await expect(page.getByText('Invalid',{exact:true})).toBeVisible();
    else if (fixture.id==='unix-timestamp') await expect(page.getByText('1969-12-31T23:59:59.000Z',{exact:true})).toBeVisible();
    else await expect(page.locator('pre').last()).toHaveText(fixture.match);
    const pending=page.waitForEvent('download');
    await page.getByRole('button',{name:'Download',exact:true}).first().click();
    const output=await readFile(await (await pending).path(),'utf8');
    expect(output).toMatch(fixture.match);
    if (fixture.id==='ulid-generator') {
      const ids=output.split('\n');
      expect(ids).toEqual([...new Set(ids)].sort());
    }
    if (fixture.id==='code-minifier') {
      const source=page.getByLabel('Code to Minify',{exact:true});
      await page.getByRole('button',{name:'JavaScript',exact:true}).click();
      await page.getByRole('option',{name:'CSS',exact:true}).click();
      await source.fill('div { content: "a  b"; width: calc(50% - 2px); }');
      await expect(page.locator('pre').last()).toHaveText('div{content:"a  b";width:calc(50% - 2px)}');
      await page.getByRole('button',{name:'CSS',exact:true}).click();
      await page.getByRole('option',{name:'HTML',exact:true}).click();
      await source.fill('<b>a</b><!-- note --> <i>b</i><pre>  x\n  y</pre>');
      await expect(page.locator('pre').last()).toHaveText(/<b>a<\/b><!-- note --> <i>b<\/i><pre>  x\n  y<\/pre>/);
      await source.fill('<b>a</b><!-- removable --><i>b</i>');
      await expect(page.locator('pre').last()).toHaveText('<b>a</b><i>b</i>');
    }
  });
}

test('Developer review: advanced-diff copies an applicable patch',async ({page,context})=>{
  test.info().annotations.push({type:'catalog-tool',description:'advanced-diff'});
  await context.grantPermissions(['clipboard-read','clipboard-write']);
  await page.goto('/tools/advanced-diff');
  await page.getByPlaceholder(/Paste original text/).fill('one\ntwo\n');
  await page.getByPlaceholder(/Paste modified text/).fill('one\nthree\n');
  await page.getByTitle('Copy git-compatible unified patch').click();
  await expect.poll(async()=>{
    const patch=(await page.evaluate(()=>navigator.clipboard.readText())).replace(/\r\n/g,'\n');
    return patch ? applyPatch('one\ntwo\n',patch) : '';
  }).toBe('one\nthree\n');
});
