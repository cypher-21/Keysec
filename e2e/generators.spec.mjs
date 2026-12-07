import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';

const cases = [
  {id:'password-generator', manual:true, fields:{Length:'20','Quantity (Count)':'2'}, verify:s=>expect(s).toMatch(/^[^\s]{20}\n[^\s]{20}$/)},
  {id:'uuid-generator', manual:true, select:['v4 (Random - most common)','v5 (SHA-1 deterministic)'], fields:{'Name (for v3/v5 only)':'www.example.com'}, verify:s=>expect(s).toBe('2ed6657d-e927-568b-95e1-2665a8aea6a2')},
  {id:'entropy-calculator', fields:{'Input Text':'🙂a🙂a'}, verify:s=>expect(JSON.parse(s)).toMatchObject({length:4,byteLength:10,shannonEntropy:1})},
  {id:'random-key-generator', manual:true, verify:s=>expect(s).toMatch(/^[a-f0-9]{64}$/)},
  {id:'password-strength', fields:{Password:'abc123'}, verify:s=>expect(JSON.parse(s)).toMatchObject({lowercaseCount:3,digitCount:3})},
  {id:'slug-generator', fields:{'Input Text':'Café & Music'}, verify:s=>expect(s).toBe('cafe-and-music')},
  {id:'lorem-ipsum', manual:true, select:['Paragraphs','Bytes'], fields:{'Count (Quantity)':'4'}, verify:s=>expect(s).toBe('Lore')},
  {id:'totp-generator', manual:true, fields:{'Secret Key (Base32, leave empty to generate)':'JBSWY3DPEHPK3PXP'}, verify:s=>expect(s).toMatch(/^\d{6}$/)},
  {id:'fake-data-generator', manual:true, fields:{Count:'2'}, verify:s=>expect(JSON.parse(s)).toHaveLength(2)},
  {id:'api-key-generator', manual:true, verify:s=>expect(s).toMatch(/^sk_live_[A-Za-z0-9]{24}$/)},
  {id:'cuid2-generator', manual:true, verify:s=>expect(s).toMatch(/^[a-z][a-z0-9]{23}$/)},
  {id:'snowflake-id-generator', manual:true, verify:s=>expect((BigInt(s)>>12n)&1023n).toBe(33n)},
  {id:'barcode-generator',fields:{'Barcode Payload Data':'A&B'},verify:s=>expect(s).toContain('>A&amp;B</text>')},
  {id:'qr-encode',fields:{'Payload to Encode':'KeySec fixture'}},
];

for (const fixture of cases) {
  test('Generator review: ' + fixture.id, async ({page})=>{
    test.info().annotations.push({type:'catalog-tool', description:fixture.id});
    if (['password-generator','slug-generator'].includes(fixture.id)) await page.setViewportSize({width:390,height:760});
    await page.goto('/tools/'+fixture.id);
    await page.waitForFunction(()=>document.documentElement.matches('.dark,.light'));
    const download = page.getByRole('button',{name:'Download',exact:true}).first();
    if (fixture.manual) await expect(download).toHaveCount(0);
    if (fixture.select) {
      await page.getByRole('button',{name:fixture.select[0],exact:true}).click();
      await page.getByRole('option',{name:fixture.select[1],exact:true}).click();
    }
    for (const [label,value] of Object.entries(fixture.fields ?? {})) await page.getByLabel(label,{exact:true}).fill(value);
    if (fixture.manual) await page.getByRole('button',{name:'Run',exact:true}).click();
    if (fixture.id==='barcode-generator') await expect(page.locator('svg text').filter({hasText:'A&B'}).first()).toBeVisible();
    if (fixture.id==='qr-encode') await expect(page.getByRole('button',{name:'PNG',exact:true})).toBeVisible();
    let preview;
    if (!['qr-encode','barcode-generator'].includes(fixture.id)) {
      await expect(download).toBeVisible();
      const viewSwitch = page.getByRole('button',{name:'Visual',exact:true}).locator('..');
      await viewSwitch.getByRole('button',{name:'Plain Text',exact:true}).click();
      preview = await page.locator('pre').last().textContent();
      fixture.verify(preview);
    }
    const pending=page.waitForEvent('download');
    await download.click();
    const file=await pending;
    const bytes=await readFile(await file.path());
    if (fixture.id==='qr-encode') {
      expect(file.suggestedFilename()).toMatch(/\.png$/);
      expect(bytes.subarray(0,8).toString('hex')).toBe('89504e470d0a1a0a');
    } else if (fixture.id==='barcode-generator') {
      expect(file.suggestedFilename()).toMatch(/\.svg$/);
      fixture.verify(bytes.toString());
    } else expect(bytes).toEqual(Buffer.from(preview));
  });
}
