import {expect,test} from '@playwright/test';
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';

test('Decode & Verify handles real bytes, invalid input and recovery',async ({page})=>{
  await page.goto('/recipes');
  await page.getByRole('button',{name:'Try Decode & Verify',exact:true}).click({timeout:5000});
  const input=page.getByPlaceholder(/Enter your input/).locator('visible=true');
  const output=page.locator('textarea[readonly]:visible');
  const auto=page.getByRole('switch',{name:'Automatically run recipe'}).locator('visible=true');
  if(await auto.getAttribute('aria-checked')==='false') await auto.click();
  const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
  await expect(output).toHaveValue(hash(Buffer.from([0,255,128,65])));
  for(const bytes of [Buffer.alloc(0),Buffer.from('café\n\n'),Buffer.from([255,0,13,10,128])]){
    await input.fill(gzipSync(bytes).toString('base64'));
    await expect(output).toHaveValue(hash(bytes));
  }
  const gzip=gzipSync(Buffer.from('fixture'));
  const crc=Buffer.from(gzip);
  crc[crc.length-8]^=1;
  for(const invalid of ['!!bad base64!!',Buffer.from('plain text').toString('base64'),gzip.subarray(0,-3).toString('base64'),crc.toString('base64')]){
    await input.fill(invalid);
    await expect(page.getByRole('alert').filter({hasText:/gzip decompress/i})).toBeVisible();
    await expect(output).toHaveValue('');
    await input.fill(gzip.toString('base64'));
    await expect(output).toHaveValue(hash('fixture'));
  }
  await input.fill(gzipSync(Buffer.alloc(32 * 1024 * 1024 + 1)).toString('base64'));
  await expect(page.getByRole('alert').filter({hasText:/32 MiB limit/i})).toBeVisible();
  await expect(output).toHaveValue('');
  await input.clear();
  await expect(output).toHaveValue('');
});

test('Decode & Verify manual run exports the exact digest',async ({page,context})=>{
  await context.grantPermissions(['clipboard-read','clipboard-write']);
  await page.goto('/recipes');
  await page.getByRole('button',{name:'Try Decode & Verify',exact:true}).click();
  const auto=page.getByRole('switch',{name:'Automatically run recipe'}).locator('visible=true');
  if(await auto.getAttribute('aria-checked')==='true') await auto.click();
  const input=page.getByPlaceholder(/Enter your input/).locator('visible=true');
  const bytes=Buffer.from([0,255,128,10]);
  await input.fill(gzipSync(bytes).toString('base64'));
  const output=page.locator('textarea[readonly]:visible');
  await expect(output).toHaveValue('');
  await page.getByRole('button',{name:'Run',exact:true}).locator('visible=true').click();
  const digest=createHash('sha256').update(bytes).digest('hex');
  await expect(output).toHaveValue(digest);
  await page.getByTitle('Copy',{exact:true}).locator('visible=true').click();
  await expect.poll(()=>page.evaluate(()=>navigator.clipboard.readText())).toBe(digest);
  await page.getByTitle('Export',{exact:true}).locator('visible=true').click();
  const pending=page.waitForEvent('download');
  await page.getByText('Download TXT',{exact:true}).click();
  const download=await pending;
  const {readFile}=await import('node:fs/promises');
  expect(await readFile(await download.path(),'utf8')).toBe(digest);
});
