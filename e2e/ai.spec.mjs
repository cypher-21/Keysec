import {expect,test} from '@playwright/test';
import {readFile} from 'node:fs/promises';

const cases=[
  {id:'toon-to-json',fields:{'TOON Input':'users[2]{id,name}:\n  1,"Alice, A."\n  "002",Bob'},verify:out=>expect(JSON.parse(out)).toEqual({users:[{id:1,name:'Alice, A.'},{id:'002',name:'Bob'}]})},
  {id:'json-to-toon',fields:{'JSON Input':'{"users":[{"id":1,"name":"Alice, A."},{"id":"002","name":"Bob"}]}'},verify:out=>expect(out).toBe('users[2]{id,name}:\n  1,"Alice, A."\n  "002",Bob')},
  {id:'prompt-cleaner',fields:{'Prompt Text':'Explain   this \n~~~txt\n  code   \n\n\n  data\n~~~\nLast   line'},verify:out=>expect(out).toBe('Explain this\n~~~txt\n  code   \n\n\n  data\n~~~\nLast line')},
  {id:'log-analyzer',fields:{'Log Text':'event_id=201; ip=192.0.2.1\nstatus=404 ip=256.0.0.1'},verify:out=>{
    expect(JSON.parse(out)).toEqual([
      {pattern:'IPv4 Address',count:1,matches:[{match:'192.0.2.1',line:1}],omittedMatches:0},
      {pattern:'HTTP Status Code',count:1,matches:[{match:'404',line:2}],omittedMatches:0},
    ]);
  }},
  {id:'yara-helper',fields:{'Rule Name':'Fixture_Detection','String Patterns (one per line)':'demo"sample','Hex Patterns (one per line)':'4d 5a ?? a?'},verify:out=>{
    expect(out).toMatch(/^rule Fixture_Detection \{/);
    expect(out).toContain('$str1 = "demo\\"sample"');
    expect(out).toContain('$hex1 = { 4D 5A ?? A? }');
    expect(out).toContain('condition:\n        any of them');
  }},
];

for (const fixture of cases) {
  test('AI review: '+fixture.id,async ({page,context})=>{
    test.info().annotations.push({type:'catalog-tool',description:fixture.id});
    await context.grantPermissions(['clipboard-read','clipboard-write']);
    await page.setViewportSize({width:390,height:760});
    await page.goto('/tools/'+fixture.id);
    await page.waitForFunction(()=>document.documentElement.matches('.dark,.light'));
    for (const [label,value] of Object.entries(fixture.fields)) await page.getByLabel(label,{exact:true}).fill(value);
    await expect(page.locator('pre').last()).toBeVisible();
    const pending=page.waitForEvent('download');
    await page.getByRole('button',{name:'Download',exact:true}).first().click();
    const output=await readFile(await (await pending).path(),'utf8');
    fixture.verify(output);
    await page.getByRole('button',{name:'Copy',exact:true}).first().click();
    await expect.poll(async()=>(await page.evaluate(()=>navigator.clipboard.readText())).replace(/\r\n/g,'\n')).toBe(output);
    if (fixture.id==='json-to-toon') {
      await page.getByLabel('JSON Input',{exact:true}).fill('{"large":9007199254740993}');
      await expect(page.getByText(/lossless numeric range/).first()).toBeVisible();
    }
    if (fixture.id==='yara-helper') {
      await page.getByLabel('Hex Patterns (one per line)',{exact:true}).fill('4D5');
      await expect(page.getByText(/whole hex bytes/).first()).toBeVisible();
    }
  });
}
