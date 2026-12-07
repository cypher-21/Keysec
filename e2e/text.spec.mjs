import {expect,test} from '@playwright/test';
import {readFile} from 'node:fs/promises';

const cases=[
  {id:'case-converter',fields:{Input:'HTTPServer trèsBien'},output:'httpServerTrèsBien'},
  {id:'text-analyze',fields:{'Input Text':'A🙂 constructor constructor'},visible:'Unicode code points',
    verify:output=>expect(JSON.parse(output)).toMatchObject({chars:26,wordCount:3,topWords:[{word:'constructor',count:2},{word:'a',count:1}]})},
  {id:'sort-lines',fields:{'Input Text':'z\na\n'},output:'a\nz\n'},
  {id:'remove-duplicates',fields:{'Input Text':'x\nx\ny\n'},output:'x\ny\n'},
  {id:'remove-empty-lines',fields:{'Input Text':'a\n \n  b\n'},output:'a\n  b\n'},
  {id:'extract-emails',fields:{'Input Text':'Contact a..b@example.com or valid+tag@example.org.'},output:'valid+tag@example.org'},
  {id:'regex-tester',fields:{'Input Text':'cat cat',Pattern:'(cat)',Flags:'i'},output:'cat'},
  {id:'line-numbers-add',fields:{'Input Text':'alpha\nbeta\n','Start From':'0'},output:'0  alpha\n1  beta\n'},
  {id:'reverse-lines',fields:{'Input Text':'z\na\n'},output:'a\nz\n'},
  {id:'text-reverse',fields:{'Input Text':'A👩‍💻e\u0301'},output:'e\u0301👩‍💻A'},
  {id:'levenshtein-distance',fields:{'String 1':'👩‍💻a','String 2':'a'},visible:'50.00%',verify:output=>expect(output).toContain('Edit distance: 1')},
  {id:'run-length-encode',fields:{'Input Text':'11🙂🙂'},output:'{"runs":[["1",2],["🙂",2]]}'},
  {id:'flag-extractor',fields:{'Input Text':'toy+{Red} toy+{red} '+Buffer.from('FLAG{demo-é}').toString('base64'),'Custom flag prefix (optional)':'toy+'},output:'toy+{Red}\ntoy+{red}\nFLAG{demo-é}'},
  {id:'find-replace',fields:{'Input Text':'cat cat',Find:'cat','Replace With':'$& $1'},output:'$& $1 $& $1'},
  {id:'charset-detect',fields:{'Input Text':'a🙂\n'},visible:'Unicode character analysis',verify:output=>expect(output).toContain('Code points: 3\nUTF-16 code units: 4\nBytes as UTF-8: 6')},
];

for (const fixture of cases) {
  test('Text review: '+fixture.id,async ({page,context})=>{
    test.info().annotations.push({type:'catalog-tool',description:fixture.id});
    await context.grantPermissions(['clipboard-read','clipboard-write']);
    await page.setViewportSize({width:390,height:760});
    await page.goto('/tools/'+fixture.id);
    await page.waitForFunction(()=>document.documentElement.matches('.dark,.light'));
    for (const [label,value] of Object.entries(fixture.fields)) await page.getByLabel(label,{exact:true}).fill(value);
    if (fixture.visible) await expect(page.getByText(fixture.visible,{exact:true})).toBeVisible();
    else await expect.poll(()=>page.locator('pre').last().textContent()).toBe(fixture.output);
    const pending=page.waitForEvent('download');
    await page.getByRole('button',{name:'Download',exact:true}).first().click();
    const output=await readFile(await (await pending).path(),'utf8');
    if (fixture.verify) fixture.verify(output);
    else expect(output).toBe(fixture.output);
    await page.getByRole('button',{name:'Copy',exact:true}).first().click();
    await expect.poll(async()=>(await page.evaluate(()=>navigator.clipboard.readText())).replace(/\r\n/g,'\n')).toBe(output);
    if (fixture.id==='regex-tester') {
      await page.getByRole('checkbox',{name:'Replace matches even if replacement is empty'}).click();
      await expect.poll(()=>page.locator('pre').last().textContent()).toBe(' cat');
      await page.getByLabel('Pattern',{exact:true}).fill('(');
      await expect(page.getByText(/Invalid regex/).first()).toBeVisible();
    }
  });
}
