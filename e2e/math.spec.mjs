import {expect,test} from '@playwright/test';
import {readFile} from 'node:fs/promises';

const cases=[
  {id:'big-number-calculator',fields:{'Number A':'9007199254740993','Number B':'10'},output:'9007199254741003'},
  {id:'modular-arithmetic',fields:{'Number A':'-3','Number B (Modulus/Second Number)':'11'},select:[/Modulo/,/Modular Inverse/],output:'7'},
  {id:'rsa-validator',fields:{'Prime p':'61','Prime q':'53','Public Exponent e':'17'},manual:true,visible:'2753',output:'Private exponent: 2753'},
  {id:'matrix-calculator',fields:{'Matrix A':'[[1e-8,0],[0,1e-8]]'},select:[/Multiply \(A/,/Inverse/],output:'100000000\t0\n0\t100000000'},
  {id:'boolean-algebra',fields:{Expression:'A XOR b'},visible:'Result',output:'| 1 | 1 | 0 |'},
  {id:'percentage-calculator',fields:{'Value X':'15','Value Y':'60'},output:'25'},
  {id:'unit-converter',fields:{Value:'1'},output:'3.28083989501312'},
  {id:'number-base-converter',fields:{Number:'9007199254740993'},visible:'0x20000000000001',output:'Hexadecimal: 0x20000000000001'},
  {id:'bitwise-calculator',fields:{'Value A':'0xFFFFFFFF','Value B':'1'},select:[/^AND/,/^Unsigned Right Shift/],visible:'2147483647',output:'Unsigned decimal: 2147483647'},
  {id:'scientific-notation',fields:{Number:'9007199254740993'},visible:'9007199254740993',output:'Standard: 9007199254740993'},
];
async function choose(page,button,option) {
  await page.getByRole('button',{name:button}).click();
  await page.getByRole('option',{name:option}).click();
}
for (const fixture of cases) {
  test('Math review: '+fixture.id,async ({page,context})=>{
    test.info().annotations.push({type:'catalog-tool',description:fixture.id});
    await context.grantPermissions(['clipboard-read','clipboard-write']);
    await page.setViewportSize({width:390,height:760});
    await page.goto('/tools/'+fixture.id);
    await page.waitForFunction(()=>document.documentElement.matches('.dark,.light'));
    if (fixture.select) await choose(page,...fixture.select);
    for (const [label,value] of Object.entries(fixture.fields)) await page.getByLabel(label,{exact:true}).fill(value);
    if (fixture.manual) {
      await expect(page.getByLabel('Prime p',{exact:true})).toHaveAttribute('type','password');
      await page.getByRole('button',{name:'Run',exact:true}).click();
    }
    if (fixture.visible) await expect(page.getByText(fixture.visible,{exact:true}).first()).toBeVisible();
    else await expect.poll(()=>page.locator('pre').last().textContent()).toBe(fixture.output);
    const pending=page.waitForEvent('download');
    await page.getByRole('button',{name:'Download',exact:true}).first().click();
    const output=await readFile(await (await pending).path(),'utf8');
    if (fixture.visible) expect(output).toContain(fixture.output);
    else expect(output).toBe(fixture.output);
    await page.getByRole('button',{name:'Copy',exact:true}).first().click();
    await expect.poll(async()=>{
      const copied=await page.evaluate(()=>navigator.clipboard.readText());
      return copied.replace(/\r\n/g,'\n');
    }).toBe(output);

    if (fixture.id==='boolean-algebra') {
      await page.getByLabel('Expression',{exact:true}).fill('A AND (B');
      await expect(page.getByText(/closing parenthesis/).first()).toBeVisible();
    }
    if (fixture.id==='percentage-calculator') {
      await page.getByLabel('Value Y',{exact:true}).fill('0');
      await expect(page.getByText(/zero denominator/).first()).toBeVisible();
    }
    if (fixture.id==='unit-converter') {
      await choose(page,/^m \(Length\)$/,/^hour \(Time\)$/);
      await expect(page.getByText(/units from the same category/).first()).toBeVisible();
      await choose(page,/^ft \(Length\)$/,/^minute \(Time\)$/);
      await expect(page.locator('pre').last()).toHaveText('60');
    }
    if (fixture.id==='number-base-converter') {
      await page.getByLabel('Number',{exact:true}).fill('123oops');
      await expect(page.getByText(/Invalid integer for base/).first()).toBeVisible();
    }
    if (fixture.id==='rsa-validator') {
      await page.getByLabel('Public Exponent e',{exact:true}).fill('1');
      await page.getByRole('button',{name:'Run',exact:true}).click();
      await expect(page.getByText(/exponent e must be greater than 1/).first()).toBeVisible();
    }
  });
}
