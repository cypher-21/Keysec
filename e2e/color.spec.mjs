import { expect,test } from '@playwright/test';
import { readFile } from 'node:fs/promises';

const cases = [
  {id:'hex-to-rgb',fields:{'HEX Color':'abc'},output:'rgb(170, 187, 204)'},
  {id:'rgb-to-hex',fields:{Red:'1',Green:'16',Blue:'255'},output:'#0110ff'},
  {id:'hex-to-hsl',fields:{'HEX Color':'#FF5733'},output:'hsl(10.59, 100%, 60%)'},
  {id:'hsl-to-hex',fields:{'Hue (0-360)':'10.59','Saturation (0-100)':'100','Lightness (0-100)':'60'},output:'#ff5733'},
  {id:'rgb-to-cmyk',fields:{Red:'0',Green:'0',Blue:'0'},output:'cmyk(0%, 0%, 0%, 100%)'},
  {id:'cmyk-to-rgb',fields:{'Cyan (0-100)':'100','Magenta (0-100)':'0','Yellow (0-100)':'0','Key/Black (0-100)':'0'},output:'rgb(0, 255, 255)'},
  {id:'wcag-contrast',fields:{'Foreground (HEX)':'000','Background (HEX)':'fff'},output:'Contrast ratio: 21:1',display:'21:1'},
  {id:'color-adjust-lightness',fields:{'HEX Color':'#F00','Adjustment (%)':'-25'},output:'#800000'},
  {id:'color-blender',fields:{'Color 1 (HEX)':'#F00','Color 2 (HEX)':'#00F','Color 2 weight (%)':'50'},output:'#800080'},
  {id:'color-complementary',fields:{'HEX Color':'#F00'},output:'#00FFFF'},
  {id:'color-palette',fields:{'Base HEX Color':'#F00'},output:'#FF0000\n#00FF00\n#0000FF'},
];

for (const fixture of cases) {
  test('Color review: '+fixture.id,async ({page,context})=>{
    test.info().annotations.push({type:'catalog-tool',description:fixture.id});
    await context.grantPermissions(['clipboard-read','clipboard-write']);
    await page.setViewportSize({width:390,height:760});
    await page.goto('/tools/'+fixture.id);
    await page.waitForFunction(()=>document.documentElement.matches('.dark,.light'));
    for (const [label,value] of Object.entries(fixture.fields)) {
      await page.getByLabel(label,{exact:true}).fill(value);
    }
    if (fixture.display) await expect(page.getByText(fixture.display,{exact:true})).toBeVisible();
    else await expect(page.locator('pre').last()).toHaveText(fixture.output);
    const pending=page.waitForEvent('download');
    await page.getByRole('button',{name:'Download',exact:true}).first().click();
    const output=await readFile(await (await pending).path(),'utf8');
    if (fixture.display) expect(output).toContain(fixture.output);
    else expect(output).toBe(fixture.output);
    await page.getByRole('button',{name:'Copy',exact:true}).first().click();
    await expect.poll(async ()=>{
      const copied=await page.evaluate(()=>navigator.clipboard.readText());
      return copied.replace(/\r\n/g,'\n');
    }).toBe(output);
    if (fixture.id==='hex-to-rgb') {
      await expect(page.getByLabel('HEX Color picker',{exact:true})).toHaveValue('#aabbcc');
      await page.getByLabel('HEX Color',{exact:true}).fill('#12Q');
      await expect(page.getByText(/Invalid HEX color/).first()).toBeVisible();
    }
    if (fixture.id==='rgb-to-hex') {
      await page.getByLabel('Red',{exact:true}).fill('1.5');
      await expect(page.getByText(/RGB channels must be whole numbers/).first()).toBeVisible();
    }
    if (fixture.id==='wcag-contrast') {
      await page.getByLabel('Foreground (HEX)',{exact:true}).fill('#777');
      await expect(page.getByText('Fail',{exact:true})).toHaveCount(3);
    }
    if (fixture.id==='color-palette') {
      await page.getByRole('button',{name:/Triadic/}).click();
      await page.getByRole('option',{name:/Shades/}).click();
      await expect(page.getByText('Shades (Darker)',{exact:true})).toBeVisible();
      const samples=(await page.locator('pre').last().textContent()).split('\n');
      expect(new Set(samples).size).toBe(6);
    }
  });
}
