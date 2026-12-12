import {test,expect} from '@playwright/test';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';

test('File Triage sample supports local inspection, hash copy and JSON download', async ({page,context})=>{
  await context.grantPermissions(['clipboard-read','clipboard-write']);
  await page.goto('/tools/file-triage');
  const sample = page.getByRole('button',{name:'Try sample file',exact:true});
  await expect(sample).toBeVisible({timeout:5000});
  await page.waitForFunction(()=>navigator.serviceWorker.controller !== null);
  await sample.click();
  const expected = createHash('sha256').update('KeySec File Triage sample\n').digest('hex');
  const copy = page.getByRole('button',{name:'Copy SHA-256',exact:true});
  await expect(copy).toBeVisible();
  await copy.click();
  await expect.poll(()=>page.evaluate(()=>navigator.clipboard.readText())).toBe(expected);
  const pending = page.waitForEvent('download');
  await page.getByRole('button',{name:'Download',exact:true}).click();
  const file = await pending;
  expect(file.suggestedFilename()).toMatch(/\.json$/);
  expect(JSON.parse(await readFile(await file.path(),'utf8'))).toMatchObject({name:'keysec-triage-sample.txt',sha256:expected});
  await context.setOffline(true);
  await page.locator('input[type=file]').setInputFiles({name:'other.txt',mimeType:'text/plain',buffer:Buffer.from('abc')});
  await expect(page.getByText(createHash('sha256').update('abc').digest('hex'),{exact:true})).toBeVisible();
});
