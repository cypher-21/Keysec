import {expect,test} from '@playwright/test';
import {readFile} from 'node:fs/promises';

const cases=[
  {id:'temperature-converter',value:'-40',output:'-40'},
  {id:'length-converter',value:'0.0000001',output:'3.28083989501312e-7'},
  {id:'weight-converter',value:'1',select:[['Kilogram','Pound'],['Pound','Kilogram']],output:'0.45359237'},
  {id:'data-size-converter',value:'1',output:'0.001'},
  {id:'time-duration-converter',value:'60',output:'1'},
  {id:'speed-converter',value:'3.6',select:[['Mile Per Hour','Meter Per Second']],output:'1'},
  {id:'area-converter',value:'1',select:[['Square Meter','Acre']],output:'43560'},
  {id:'volume-converter',value:'1',select:[['Liter','US gallon'],['US gallon','Liter']],output:'3.785411784'},
  {id:'roman-numeral-converter',value:'mcmxcix',output:'1999'},
  {id:'percentage-converter',fields:{X:'25',Y:'200'},output:'50'},
  {id:'scientific-notation-converter',value:'9.007199254740993e15',output:'9007199254740993'},
];

async function choose(page, old, next, index) {
  const buttons=page.getByRole('button',{name:old,exact:true});
  await (index===undefined ? buttons.first() : buttons.nth(index)).click();
  await page.getByRole('option',{name:next,exact:true}).click();
}

for (const fixture of cases) {
  test('Converter review: '+fixture.id,async ({page,context})=>{
    test.info().annotations.push({type:'catalog-tool',description:fixture.id});
    await context.grantPermissions(['clipboard-read','clipboard-write']);
    await page.setViewportSize({width:390,height:760});
    await page.goto('/tools/'+fixture.id);
    await page.waitForFunction(()=>document.documentElement.matches('.dark,.light'));
    for (const [old,next] of fixture.select ?? []) {
      const duplicate=await page.getByRole('button',{name:old,exact:true}).count() > 1;
      await choose(page,old,next,duplicate ? 1 : undefined);
    }
    for (const [label,value] of Object.entries(fixture.fields ?? {Value:fixture.value})) {
      await page.getByLabel(label,{exact:true}).fill(value);
    }
    await expect(page.locator('pre').last()).toHaveText(fixture.output);
    const pending=page.waitForEvent('download');
    await page.getByRole('button',{name:'Download',exact:true}).first().click();
    const file=await pending;
    expect(await readFile(await file.path(),'utf8')).toBe(fixture.output);
    await page.getByRole('button',{name:'Copy',exact:true}).first().click();
    await expect.poll(()=>page.evaluate(()=>navigator.clipboard.readText())).toBe(fixture.output);
    if (fixture.id==='data-size-converter') {
      await choose(page,'Megabyte (MB)','Kibibyte (KiB)');
      await choose(page,'Gigabyte (GB)','Byte');
      await expect(page.locator('pre').last()).toHaveText('1024');
    }
    if (fixture.id==='roman-numeral-converter') {
      await page.getByLabel('Value',{exact:true}).fill('IIII');
      await expect(page.getByText(/canonical Roman numeral/).first()).toBeVisible();
      await choose(page,'Auto Detect','Decimal → Roman');
      await page.getByLabel('Value',{exact:true}).fill('12oops');
      await expect(page.getByText(/whole decimal number/).first()).toBeVisible();
      await page.getByLabel('Value',{exact:true}).fill('3999');
      await expect(page.locator('pre').last()).toHaveText('MMMCMXCIX');
    }
    if (fixture.id==='scientific-notation-converter') {
      await choose(page,'Auto Detect','To Scientific');
      await page.getByLabel('Value',{exact:true}).fill('999.999');
      await page.getByLabel('Significant digits',{exact:true}).fill('3');
      await expect(page.locator('pre').last()).toHaveText('1.00e+3');
    }
  });
}
