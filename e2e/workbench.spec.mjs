import { test, expect } from '@playwright/test';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import QRCode from 'qrcode';
const image = 'public/icons/icon-48.png';
const qr = await QRCode.toBuffer('KeySec fixture');
async function open(page,id) {
  test.info().annotations.push({ type:'catalog-tool', description:id });
  await page.goto('/tools/'+id);
  await page.waitForFunction(()=>document.documentElement.matches('.dark,.light'));
}
for (const id of ['image-format-converter','image-resizer','image-compressor','image-transform','image-grayscale','image-invert']) {
  test(id+' exports a decodable image',async({page})=>{
    await open(page,id);
    await page.locator('input[type=file]').setInputFiles(image);
    const preview=page.getByAltText('Processed image');
    await expect(preview).toBeVisible();
    const size=await preview.evaluate(async img=>{await img.decode();return [img.naturalWidth,img.naturalHeight]});
    if(id!=='image-resizer') expect(size).toEqual([48,48]);
    else expect(size[0]).toBeGreaterThan(48);
    const pending=page.waitForEvent('download');
    await page.getByRole('button',{name:'Download',exact:true}).click();
    const bytes=await readFile(await (await pending).path());
    const expected=Buffer.from((await preview.getAttribute('src')).split(',')[1],'base64');
    expect(bytes.equals(expected)).toBe(true);
  });
}
for(const [id,expected] of [['image-info','48 × 48 pixels'],['image-color-extractor','Color 1'],['qr-reader','KeySec fixture'],['barcode-reader','KeySec fixture']]) {
  test(id+' reads the fixture',async({page})=>{
    await open(page,id);
    await page.locator('input[type=file]').setInputFiles(id.endsWith('reader')?{name:'fixture.png',mimeType:'image/png',buffer:qr}:image);
    await expect(page.locator('dl,pre').filter({hasText:expected}).last()).toBeVisible();
    if (id === 'image-info') {
      await expect(page.getByRole('button',{name:/^(visual|plain text)$/i})).toHaveCount(0);
      await page.getByTitle('Reset (Ctrl+R)',{exact:true}).click();
      await expect(page.locator('input[type=file]')).toHaveValue('');
      await expect(page.getByText('No result yet.')).toBeVisible();
    }
    if (id.endsWith('reader')) {
      expect(await page.locator('pre').textContent()).toBe(expected);
      const pending = page.waitForEvent('download');
      await page.getByRole('button', {name:'Download',exact:true}).click();
      expect(await readFile(await (await pending).path(),'utf8')).toBe(expected);
    }
  });
}
test('binary download preserves non-UTF8 bytes',async({page})=>{
  await open(page,'hex-to-bytes');await page.locator('textarea').first().fill('ff0080');
  await expect(page.locator('pre').last()).toHaveText('/wCA');
  const pending=page.waitForEvent('download');
  await page.getByRole('button',{name:'Download',exact:true}).click();
  expect(await readFile(await (await pending).path())).toEqual(Buffer.from([255,0,128]));
});
test('file hash benchmark checks SHA-256 against Node',async({page,context},testInfo)=>{
  await open(page,'file-hash-calculator');
  const buffer=Buffer.alloc(10*1024*1024,127);
  await mkdir(testInfo.outputDir,{recursive:true});
  const filePath=testInfo.outputPath('fixture.bin');
  await writeFile(filePath,buffer);
  const digest=createHash('sha256').update(buffer).digest('hex');
  const cdp=await context.newCDPSession(page);
  await cdp.send('Performance.enable');
  const heap=async()=> (await cdp.send('Performance.getMetrics')).metrics.find(m=>m.name==='JSHeapUsedSize').value;
  const baseline=await heap();
  let peak=baseline, sampling=true;
  const sampler=(async()=>{while(sampling){peak=Math.max(peak,await heap());await new Promise(r=>setTimeout(r,50));}})();
  const start=Date.now();
  try {
    await page.locator('input[type=file]').setInputFiles(filePath);
    await expect(page.locator('pre').filter({hasText:digest})).toBeVisible({timeout:25000});
    console.log('10 MiB file hash', {elapsedMs:Date.now()-start, sampledRendererHeapDeltaBytes:peak-baseline});
  } finally {sampling=false;await sampler;}

});
test('custom editors sign, decode, compare and preserve bytes',async({page})=>{
  await open(page,'jwt-encode');
  await page.getByPlaceholder(/"alg"/).fill('{"alg":"HS256","typ":"JWT"}');
  await page.getByPlaceholder(/"sub"/).fill('{"sub":"browser-fixture"}');
  await page.getByPlaceholder('Enter your secret key...').fill('local-fixture');
  const tokenNode=page.getByText(/^ey[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/);
  await expect(tokenNode).toBeVisible();
  const token=(await tokenNode.textContent()).trim();
  const {createHmac}=await import('node:crypto');
  const [h,p,s]=token.split('.');
  expect(s).toBe(createHmac('sha256','local-fixture').update(h+'.'+p).digest('base64url'));
  await open(page,'jwt-interactive');
  await page.getByPlaceholder(/Paste JWT token/).fill(token);
  await expect(page.getByPlaceholder(/"sub"/)).toHaveValue(/browser-fixture/);
  await open(page,'advanced-diff');
  await page.getByPlaceholder(/Paste original text/).fill('one\ntwo');
  await page.getByPlaceholder(/Paste modified text/).fill('one\nthree');
  await expect(page.getByTitle('Copy git-compatible unified patch')).toBeEnabled();
  await open(page,'hex-editor');
  const bytes=Buffer.from([0,127,128,255]);
  await page.locator('input[type=file]').setInputFiles({name:'sample.bin',mimeType:'application/octet-stream',buffer:bytes});
  const pending=page.waitForEvent('download');
  await page.getByRole('button',{name:'Export Binary',exact:true}).click();
  expect(await readFile(await (await pending).path())).toEqual(bytes);
});
test('QR generator downloads a code that decodes back to its payload',async({page})=>{
  await open(page,'qr-encode');
  await page.locator('textarea').first().fill('KeySec fixture');
  await expect(page.getByRole('button',{name:'PNG',exact:true})).toBeVisible();
  const pending=page.waitForEvent('download');
  await page.getByRole('button',{name:'PNG',exact:true}).click();
  const buffer=await readFile(await (await pending).path());
  await open(page,'qr-reader');
  await page.locator('input[type=file]').setInputFiles({name:'roundtrip.png',mimeType:'image/png',buffer});
  await expect(page.locator('pre')).toContainText('KeySec fixture');
});
test('image to ASCII preserves rows and EXIF remover emits PNG',async({page})=>{
  await open(page,'image-to-ascii');await page.locator('input[type=file]').setInputFiles(image);
  await expect(page.locator('dl')).toContainText('48 × 48');
  const ascii=await page.locator('pre').textContent();
  expect(ascii.split('\n')).toHaveLength(41);
  expect(ascii).toMatch(/^[ .:=+*#%@\-\n]+$/);
  expect(ascii.split('\n')[0].length).toBe(80);
  const exportedArt = page.waitForEvent('download');
  await page.getByRole('button', {name:'Download',exact:true}).click();
  expect(await readFile(await (await exportedArt).path(),'utf8')).toBe(ascii);
  await open(page,'exif-remover');await page.locator('input[type=file]').setInputFiles(image);
  await expect(page.locator('img[src^="data:image/png"]')).toBeVisible();
});
test('raw preview, clipboard and download preserve meaningful whitespace',async({page,context})=>{
  await context.grantPermissions(['clipboard-read','clipboard-write']);
  await open(page,'base64-decode');
  const expected='---\n\npath: C:\\data\n\nΩ\n';
  await page.locator('textarea').first().fill(Buffer.from(expected).toString('base64'));
  await expect.poll(()=>page.locator('pre').last().textContent()).toBe(expected);
  await page.getByRole('button',{name:'Copy',exact:true}).last().click();
  // Native Windows text clipboards use CRLF. The downloaded bytes below must stay exact.
  const clipboard = await page.evaluate(()=>navigator.clipboard.readText());
  expect(clipboard.replace(/\r\n/g, '\n')).toBe(expected);
  const pending=page.waitForEvent('download');
  await page.getByRole('button',{name:'Download',exact:true}).click();
  expect(await readFile(await (await pending).path(),'utf8')).toBe(expected);
});
test('open a shared recipe, run manual and automatic transformations',async({page})=>{
  const fixture={schemaVersion:1,name:'Hex to digest',operations:['hex-to-bytes','bytes-to-utf8','sha256'].map(toolId=>({toolId}))};
  await page.goto('/recipes#r='+Buffer.from(JSON.stringify(fixture)).toString('base64url'));
  const toggle=page.getByRole('switch',{name:'Automatically run recipe'}).locator('visible=true');
  if(await toggle.getAttribute('aria-checked')==='true') await toggle.click();
  const input=page.getByPlaceholder(/Enter your input/).locator('visible=true');
  await input.fill('616263');
  await page.getByRole('button',{name:'Run',exact:true}).locator('visible=true').click();
  const output=page.locator('textarea[readonly]:visible');
  await expect(output).toHaveValue(createHash('sha256').update('abc').digest('hex'));
  await toggle.click();await input.fill('ff');
  await expect(output).toHaveValue('');
  await input.fill('61');
  await expect(output).toHaveValue(createHash('sha256').update('a').digest('hex'));
});
for (const width of [390,1440]) {
  test('cold discovery at '+width+'px',async({page,context})=>{
    await page.setViewportSize({width,height:900});
    const client=await context.newCDPSession(page);
    if(width===390) await client.send('Emulation.setCPUThrottlingRate',{rate:4});
    const started=Date.now();
    await page.goto('/');
    const search=page.getByPlaceholder('Search tools...').first();
    await search.fill('sha256');
    await expect(page.getByRole('button',{name:/SHA-256/i}).first()).toBeVisible();
    const jsBytes=await page.evaluate(()=>performance.getEntriesByType('resource').filter(r=>new URL(r.name).pathname.endsWith('.js')).reduce((total,r)=>total+r.transferSize,0));
    console.log('cold search',JSON.stringify({width,elapsedMs:Date.now()-started,jsTransferBytes:jsBytes}));
  });
}
test('cancelling a long manual recipe clears the active run',async({page})=>{
  const fixture={schemaVersion:1,name:'Cancellation fixture',operations:Array.from({length:100},()=>({toolId:'sha256'}))};
  await page.goto('/recipes#r='+Buffer.from(JSON.stringify(fixture)).toString('base64url'));
  const toggle=page.getByRole('switch',{name:'Automatically run recipe'}).locator('visible=true');
  if(await toggle.getAttribute('aria-checked')==='true') await toggle.click();
  await page.getByPlaceholder(/Enter your input/).locator('visible=true').fill('cancel this fixture');
  const run=page.getByRole('button',{name:'Run',exact:true}).locator('visible=true');
  await run.click();
  const started=Date.now();
  await page.getByRole('button',{name:'Cancel',exact:true}).locator('visible=true').click();
  await expect(run).toBeEnabled();
  await expect(page.locator('textarea[readonly]:visible')).toHaveValue('');
  console.log('manual cancellation until Run available (ms)',Date.now()-started);
});
test('shared binary gzip recipe hashes the decompressed file', async({page})=>{
  const fixtures=JSON.parse(await readFile('docs/workflow-fixtures.json','utf8'));
  const {input,expectedSha256}=fixtures.find(f=>f.task.startsWith('Hash a Base64'));
  const recipe={schemaVersion:1,name:'Hash decompressed file',operations:[
    {toolId:'gzip-decompress',inputs:{outputMode:'bytes'}},{toolId:'sha256'}]};
  await page.goto('/recipes#r='+Buffer.from(JSON.stringify(recipe)).toString('base64url'));
  const toggle=page.getByRole('switch',{name:'Automatically run recipe'}).locator('visible=true');
  if(await toggle.getAttribute('aria-checked')==='false')await toggle.click();
  await page.getByPlaceholder(/Enter your input/).locator('visible=true').fill(input);
  await expect(page.locator('textarea[readonly]:visible')).toHaveValue(expectedSha256);
});
test('large text preview is bounded while download remains complete',async({page})=>{
  const original='raw output row\n'.repeat(7000);
  await open(page,'base64-decode');
  await page.locator('textarea').first().fill(Buffer.from(original).toString('base64'));
  await expect(page.getByText(/Showing the first 100,000 characters/)).toBeVisible();
  expect((await page.locator('pre').last().textContent()).length).toBe(100000);
  const download=page.waitForEvent('download');
  await page.getByRole('button',{name:'Download',exact:true}).click();
  expect(await readFile(await (await download).path(),'utf8')).toBe(original);
});
const workflowSteps = [
  ['base64-decode'],
  ['hex-to-bytes','bytes-to-hex'],
  ['gzip-decompress','sha256'],
  ['hex-to-bytes','bytes-to-utf8'],
  ['hex-to-bytes','bytes-to-utf8','sha256'],
];
for(const [index,steps] of workflowSteps.entries()) {
  test('workflow fixture '+(index+1)+' reopens and produces its known answer',async({page})=>{
    const fixture=JSON.parse(await readFile('docs/workflow-fixtures.json','utf8'))[index];
    const recipe={schemaVersion:1,name:fixture.task,operations:steps.map(toolId=>({
      toolId,inputs:toolId==='gzip-decompress'?{outputMode:'bytes'}:{},
    }))};
    const start=Date.now();
    await page.goto('/recipes#r='+Buffer.from(JSON.stringify(recipe)).toString('base64url'));
    const toggle=page.getByRole('switch',{name:'Automatically run recipe'}).locator('visible=true');
    if(await toggle.getAttribute('aria-checked')==='false') await toggle.click();
    const input=page.getByPlaceholder(/Enter your input/).locator('visible=true');
    const output=page.locator('textarea[readonly]:visible');
    await input.fill(fixture.input);
    if(fixture.correctedInput) {
      await expect(page.getByText(/encoded data was not valid|invalid UTF-8/i).filter({visible:true}).first()).toBeVisible();
      await expect(output).toHaveValue('');
      await input.fill(fixture.correctedInput);
    }
    await expect(output).toHaveValue(fixture.expectedAfterCorrection??fixture.expectedSha256??fixture.expectedFileHex??fixture.expected);
    console.log('workflow task',index+1,'navigation to checked answer (ms)',Date.now()-start);
  });
}
test('Base64 rejects invalid characters and decodes wrapped Unicode', async ({page}) => {
  await open(page, 'base64-decode');
  const source = page.getByPlaceholder('Enter Base64 to decode...');
  await source.fill('SGVs!bG8=');
  await expect(page.getByText('Invalid Base64 input', {exact:true})).toBeVisible();
  await source.fill('z\nqnwn5mC');
  await expect(page.locator('pre').last()).toHaveText('Ω🙂');
});

test('legacy LZW output reopens without the extra NUL', async ({page}) => {
  await open(page, 'lz-decompress');
  await page.locator('textarea').first().fill('AAAAQQBCAQEBAw==');
  await expect(page.locator('pre').last()).toHaveText('ABABABA');
});
test('a shared TOON recipe passes the artifact without headings or separators', async ({page}) => {
  const recipe={schemaVersion:1,name:'TOON round trip',operations:[{toolId:'json-to-toon'},{toolId:'toon-to-json'}]};
  await page.goto('/recipes#r='+Buffer.from(JSON.stringify(recipe)).toString('base64url'));
  const toggle=page.getByRole('switch',{name:'Automatically run recipe'}).locator('visible=true');
  if(await toggle.getAttribute('aria-checked')==='false') await toggle.click();
  await page.getByPlaceholder(/Enter your input/).locator('visible=true').fill('{"name":"Alice"}');
  await expect(page.locator('textarea[readonly]:visible')).toHaveValue(JSON.stringify({name:'Alice'},null,2));
});

test('export, import and edit a gzip recipe in a fresh browser context', async ({page,browser,baseURL}) => {
  const {input,expectedSha256}=JSON.parse(await readFile('docs/workflow-fixtures.json','utf8'))[2];
  const recipe={schemaVersion:1,name:'Independent gzip recipe',operations:[
    {toolId:'gzip-decompress',inputs:{outputMode:'bytes'}},{toolId:'sha256'},
  ]};
  await page.goto('/recipes#r='+Buffer.from(JSON.stringify(recipe)).toString('base64url'));
  const pending=page.waitForEvent('download');
  await page.getByRole('button',{name:'Export recipe',exact:true}).click();
  const downloaded=await readFile(await (await pending).path());
  const fresh=await browser.newContext({baseURL});
  try {
    const imported=await fresh.newPage();
    await imported.goto('/recipes');
    await imported.getByRole('heading',{name:/recipes/i}).first().waitFor();
    const chooser=imported.waitForEvent('filechooser');
    await imported.getByRole('button',{name:'Import',exact:true}).click();
    await (await chooser).setFiles({name:'test-recipe.json',mimeType:'application/json',buffer:downloaded});
    await imported.getByText(recipe.name,{exact:true}).first().click();
    const toggle=imported.getByRole('switch',{name:'Automatically run recipe'}).locator('visible=true');
    if(await toggle.getAttribute('aria-checked')==='true') await toggle.click();
    await imported.getByPlaceholder(/Enter your input/).locator('visible=true').fill(input);
    const run=imported.getByRole('button',{name:'Run',exact:true}).locator('visible=true');
    const result=imported.locator('textarea[readonly]:visible');
    await run.click();
    await expect(result).toHaveValue(expectedSha256);
    await imported.getByRole('button',{name:'Raw bytes',exact:true}).click();
    await imported.getByText('UTF-8 text',{exact:true}).click();
    await toggle.click();
    await expect(imported.getByRole('alert').filter({hasText:/gzip decompress/i})).toBeVisible();
    await expect(result).toHaveValue('');
  } finally { await fresh.close(); }
});
test('TOON preview shows statistics and downloads only the artifact', async ({page}) => {
  await open(page,'json-to-toon');
  await page.locator('textarea').first().fill('{"name":"Alice"}');
  await expect(page.getByText('JSON tokens (estimate)',{exact:true})).toBeVisible();
  const pending=page.waitForEvent('download');
  await page.getByRole('button',{name:'Download',exact:true}).click();
  expect(await readFile(await (await pending).path(),'utf8')).toBe('name: Alice');
});
test('QR Reader preserves multiline content and clears an earlier scan', async ({page}) => {
  await open(page, 'qr-reader');
  const payload = 'first\n\n---\nC:\\fixture\nΩ';
  const file = page.locator('input[type=file]');
  await file.setInputFiles({name:'multiline.png',mimeType:'image/png',buffer:await QRCode.toBuffer(payload)});
  await expect.poll(() => page.locator('pre').textContent()).toBe(payload);
  await file.setInputFiles(image);
  await expect(page.getByRole('heading',{name:'No QR code found'})).toBeVisible();
  await expect(page.locator('pre')).toHaveCount(0);
});
test('extracts camera, capture time and signed GPS from JPEG, PNG and WebP', async ({page}) => {
  await open(page, 'exif-extractor');
  for (const [extension, fileType] of [['jpg','JPEG'],['png','PNG'],['webp','WebP']]) {
    await page.locator('input[type=file]').setInputFiles('tests/fixtures/exif/camera.'+extension);
    await expect(page.locator('dl')).toContainText(fileType);
    await expect(page.getByRole('button',{name:/^(visual|plain text)$/i})).toHaveCount(0);
    await expect(page.locator('dl')).toContainText('Synthetic Camera');
    await expect(page.locator('dl')).toContainText('2020:01:02 03:04:05');
    await expect(page.locator('dl')).toContainText('12.5, -45.25');
  }
  const pending = page.waitForEvent('download');
  await page.getByRole('button', {name:'Download',exact:true}).click();
  expect(JSON.parse(await readFile(await (await pending).path(), 'utf8'))).toMatchObject({
    fileType:'WebP', gps:{Latitude:12.5,Longitude:-45.25},
  });
  await page.locator('input[type=file]').setInputFiles('tests/fixtures/exif/clean.jpg');
  await expect(page.locator('dl')).toContainText('EXIF tags0');
  await expect(page.locator('dl')).not.toContainText('Synthetic Camera');
});
test('CIDR expansion keeps the range summary out of the address list', async ({page}) => {
  await open(page, 'cidr-expander');
  await page.getByPlaceholder('192.168.1.0/24').fill('203.0.113.8/0');
  await page.locator('input[type=number]').fill('3');
  await expect(page.locator('pre').last()).toHaveText('0.0.0.0\n0.0.0.1\n0.0.0.2');
  await expect(page.locator('dl')).toContainText('4294967293');
});
test('tool Auto waits for typing to pause and manual mode runs once on request', async ({page}) => {
  await open(page, 'sha256');
  const workers = [];
  page.on('worker', worker => workers.push(worker));
  const input = page.locator('textarea').first();
  const auto = page.getByRole('switch', {name:'Automatically run tool',exact:true}).locator('visible=true');
  const run = page.getByRole('button', {name:'Run',exact:true}).locator('visible=true');
  const digest = text => createHash('sha256').update(text).digest('hex');
  await expect(auto).toBeChecked();
  await expect(auto).toHaveText('AutoOn');
  await expect(run).toHaveCount(0);
  await input.pressSequentially('typing', {delay:45});
  expect(workers).toHaveLength(0);
  await expect(page.locator('pre')).toHaveText(digest('typing'));
  expect(workers).toHaveLength(1);
  await auto.focus();
  await auto.press('Space');
  await expect(auto).toHaveText('AutoOff');
  const output = page.locator('pre');
  const beforeEdit = await output.boundingBox();
  await input.fill('manual');
  await expect(page.getByText('Previous result', {exact:true})).toHaveCount(0);
  expect(await output.boundingBox()).toEqual(beforeEdit);
  await expect(page.locator('pre')).toHaveText(digest('typing'));
  await run.click();
  await expect(page.locator('pre')).toHaveText(digest('manual'));
  expect(workers).toHaveLength(2);
});

test('RSA requires Run and exposes two independently usable PEM files', async ({page}) => {
  await open(page, 'rsa-keygen');
  await expect(page.getByRole('switch', {name:'Automatically run tool',exact:true}).locator('visible=true')).not.toBeChecked();
  await expect(page.getByText('No result yet.')).toBeVisible();
  await page.getByRole('button', {name:'Run',exact:true}).locator('visible=true').click();
  const { createPrivateKey, createPublicKey } = await import('node:crypto');
  const values = [];
  for (const label of ['public key', 'private key']) {
    const pending = page.waitForEvent('download');
    await page.getByRole('button', {name:'Download '+label,exact:true}).click();
    const saved = await pending;
    expect(saved.suggestedFilename()).toBe(label.replace(' ', '-')+'.pem');
    values.push(await readFile(await saved.path(),'utf8'));
  }
  const publicKey = createPublicKey(values[0]);
  const privateKey = createPrivateKey(values[1]);
  expect(publicKey.asymmetricKeyDetails.modulusLength).toBe(2048);
  expect(createPublicKey(privateKey).export({type:'spki',format:'pem'})).toBe(publicKey.export({type:'spki',format:'pem'}));
});
test('Auto On/Off keeps its state and Run accessible on a phone-width tool page', async ({page}) => {
  await page.setViewportSize({width:390,height:844});
  await open(page, 'sha256');
  const toggle = page.getByRole('switch', {name:'Automatically run tool',exact:true}).locator('visible=true');
  const run = page.getByRole('button', {name:'Run',exact:true}).locator('visible=true');
  await expect(toggle).toHaveText('AutoOn');
  await expect(run).toHaveCount(0);
  await toggle.click();
  await expect(toggle).toHaveText('AutoOff');
  await expect(run).toBeInViewport();
  await page.locator('textarea').first().fill('mobile');
  await run.click();
  await expect(page.locator('pre').last()).toHaveText(createHash('sha256').update('mobile').digest('hex'));
});
const hashAnswers = JSON.parse(await readFile('tests/fixtures/hash-answers.json','utf8'));
for (const [id, {inputs, output}] of Object.entries(hashAnswers)) {
  test('Hash review: '+id+' accepts input and downloads the expected result', async ({page})=>{
    await open(page,id);
    await page.getByRole('textbox',{name:/^(Input Text|Message|Hash)$/}).first().count().then(async count => {
      if (count) await page.getByRole('textbox',{name:/^(Input Text|Message|Hash)$/}).first().fill(inputs.text);
      else await page.getByLabel('Password',{exact:true}).fill(inputs.text);
    });
    if ('key' in inputs) await page.getByLabel('Secret Key',{exact:true}).fill(inputs.key);
    if ('bits' in inputs) await page.getByRole('spinbutton',{name:/Output bits/}).fill(String(inputs.bits));
    if ('hash' in inputs) await page.getByLabel('Expected Hash',{exact:true}).fill(inputs.hash);
    if (id==='ntlm-hash') await page.getByRole('button',{name:'Run',exact:true}).click();
    if (id==='hash-identifier') await expect(page.getByRole('heading',{name:'Possible hash formats'})).toBeVisible();
    else await expect(page.locator('pre').last()).toHaveText(output);
    const pending=page.waitForEvent('download');
    await page.getByRole('button',{name:'Download',exact:true}).click();
    expect(await readFile(await (await pending).path(),'utf8')).toBe(output);
  });
}

test('RSA parameters and both key panels stay reachable in a short, narrow workspace', async ({page})=>{
  await page.setViewportSize({width:815,height:580});
  await open(page,'rsa-keygen');
  const size=page.getByRole('button',{name:/2048 bits/});
  const run=page.getByRole('button',{name:'Run',exact:true}).locator('visible=true');
  await expect(size).toBeInViewport();
  await size.click();
  await expect(page.getByRole('option',{name:/4096 bits/})).toBeVisible();
  await page.keyboard.press('Escape');
  await run.click();
  await expect(page.getByRole('heading',{name:'Public key',exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Download private key'}).scrollIntoViewIfNeeded();
  await expect(page.getByRole('button',{name:'Download private key'})).toBeInViewport();
  await size.scrollIntoViewIfNeeded();
  await expect(size).toBeInViewport();
  expect(await page.locator('.resizable-split-root').evaluate(el=>el.scrollWidth <= el.clientWidth)).toBe(true);
});
test('Hash Verify distinguishes a mismatch from a malformed digest', async ({page})=>{
  await open(page,'hash-verify');
  await page.getByLabel('Input Text',{exact:true}).fill('abc');
  const expected=page.getByLabel('Expected Hash',{exact:true});
  await expected.fill('0'.repeat(64));
  await expect(page.getByRole('heading',{name:'Hash does not match'})).toBeVisible();
  await expected.fill('not a digest');
  await expect(page.getByText(/64-character hexadecimal digest/)).toBeVisible();
  await expect(page.getByRole('heading',{name:'Hash does not match'})).toHaveCount(0);
});

test('SHAKE length increments stay valid and HMAC JSON excludes the secret', async ({page})=>{
  await open(page,'shake128');
  await page.getByLabel('Input Text',{exact:true}).fill('abc');
  const bits=page.getByRole('spinbutton',{name:/Output bits/});
  await page.getByTitle('Increase',{exact:true}).click();
  await expect(bits).toHaveValue('264');
  await expect(page.locator('pre')).toHaveText(createHash('shake128',{outputLength:33}).update('abc').digest('hex'));
  await open(page,'hmac-sha256');
  await page.getByLabel('Message',{exact:true}).fill('fixture');
  const key=page.getByLabel('Secret Key',{exact:true});
  await expect(key).toHaveAttribute('type','password');
  await key.fill('browser-only-key');
  await expect(page.locator('pre')).toBeVisible();
  await page.getByRole('button',{name:'Export',exact:true}).click();
  const pending=page.waitForEvent('download');
  await page.getByRole('button',{name:'JSON',exact:true}).click();
  const raw=await readFile(await (await pending).path(),'utf8');
  expect(raw).not.toContain('browser-only-key');
  expect(JSON.parse(raw).inputs).toEqual({});
});
const encodingAnswers = JSON.parse(await readFile('tests/fixtures/encoding-answers.json','utf8'));
for (const [id, fixture] of Object.entries(encodingAnswers)) {
  test('Encoding review: '+id+' previews and downloads its reference result', async ({page})=>{
    await open(page,id);
    if (fixture.file) await page.locator('input[type=file]').setInputFiles(fixture.file);
    else await page.getByRole('textbox').last().fill(Object.values(fixture.inputs)[0]);
    if (fixture.image) {
      const image=page.getByAltText('Decoded image');
      await expect(image).toBeVisible();
      expect(await image.evaluate(async img=>{ await img.decode(); return [img.naturalWidth,img.naturalHeight]; })).toEqual([48,48]);
    } else {
      const text=Array.isArray(fixture.output)?Buffer.from(fixture.output).toString('base64'):fixture.output;
      await expect.poll(()=>page.locator('pre').last().textContent()).toBe(text);
    }
    const pending=page.waitForEvent('download');
    await page.getByRole('button',{name:'Download',exact:true}).click();
    const actual=await readFile(await (await pending).path());
    const expected=fixture.image ? await readFile(fixture.image) : Buffer.from(fixture.output);
    expect(actual).toEqual(expected);
  });
}

test('MD5 keeps the same output position while editing in Auto mode',async({page})=>{
  await open(page,'md5');
  const input=page.getByLabel('Input Text',{exact:true});
  await input.fill('before');
  const result=page.locator('pre');
  await expect(result).toHaveText(createHash('md5').update('before').digest('hex'));
  // Wait for the loading route's initial fade before taking the baseline.
  await result.evaluate(async node => {
    const animations = [];
    for (let parent = node; parent; parent = parent.parentElement) {
      animations.push(...parent.getAnimations().filter(animation => Number.isFinite(animation.effect.getComputedTiming().endTime)));
    }
    await Promise.allSettled(animations.map(animation => animation.finished));
  });
  const position=await result.boundingBox();
  await input.pressSequentially('after',{delay:25});
  await expect(page.getByText('Previous result',{exact:true})).toHaveCount(0);
  expect(await result.boundingBox()).toEqual(position);
  await expect(result).toHaveText(createHash('md5').update('beforeafter').digest('hex'));
  expect(await result.boundingBox()).toEqual(position);
});

const cipherAnswers = JSON.parse(await readFile('tests/fixtures/cipher-answers.json', 'utf8'));
const manualCipherIds = new Set(['aes-encrypt', 'des-encrypt', 'rc4-encrypt']);
for (const [id, fixture] of Object.entries(cipherAnswers)) {
  test('Cipher review: '+id+' previews and downloads its reference result', async ({page})=>{
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await open(page, id);
    const {text, key, iv, matrix, keyFormat, showTop} = fixture.inputs;
    if (keyFormat === 'hex') {
      await page.getByRole('button', {name:'Legacy passphrase', exact:true}).click();
      await page.getByRole('option', {name:'Raw hex key', exact:true}).click();
    }
    if (key) await page.getByLabel('Key', {exact:true}).fill(key);
    if (iv) await page.getByLabel(/^IV(?: \(leave empty for auto\))?$/).fill(iv);
    if (showTop) await page.getByLabel('Show Top Results', {exact:true}).fill(String(showTop));
    await page.locator('textarea').first().fill(text);
    if (matrix) await page.getByLabel('Key Matrix', {exact:true}).fill(matrix);
    const preview = page.locator('pre').last();
    if (manualCipherIds.has(id)) {
      await expect(preview).toHaveCount(0);
      await page.getByRole('button', {name:'Run', exact:true}).click();
    }
    await expect.poll(()=>preview.textContent()).toBe(fixture.output);
    const pending = page.waitForEvent('download');
    await page.getByRole('button', {name:'Download', exact:true}).click();
    expect(await readFile(await (await pending).path())).toEqual(Buffer.from(fixture.output));
    expect(errors).toEqual([]);
  });
}

test('Cipher review: Playfair preserves X and keeps actions reachable on mobile', async ({page,context})=>{
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.setViewportSize({width:390, height:700});
  await open(page, 'playfair-decrypt');
  await page.getByLabel('Key', {exact:true}).fill('A');
  const input = page.getByLabel('Encrypted Text', {exact:true});
  await input.fill('c v');
  const preview = page.locator('pre').last();
  await expect(preview).toHaveText('AX');
  await page.getByRole('button', {name:'Copy', exact:true}).last().click();
  await expect.poll(()=>page.evaluate(()=>navigator.clipboard.readText())).toBe('AX');
  await page.getByRole('button', {name:'Reset inputs', exact:true}).click();
  await expect(input).toHaveValue('');
  await expect(preview).toHaveCount(0);
});

test('Cipher review: A1Z26 no-delimiter option decodes two digits per letter', async ({page})=>{
  await open(page, 'a1z26-decode');
  await page.getByRole('button', {name:'Space', exact:true}).click();
  await page.getByRole('option', {name:'None', exact:true}).click();
  await page.getByLabel('A1Z26 Encoded', {exact:true}).fill('0126!');
  await expect(page.locator('pre').last()).toHaveText('AZ!');
});

test('Share reopens public Unicode input and recomputes the result in a fresh browser context', async ({page, context, browser}) => {
  await context.grantPermissions(['clipboard-read','clipboard-write']);
  await open(page, 'md5');
  const source = 'Public café 🙂\n---\nfixture';
  await page.getByLabel('Input Text', {exact:true}).fill(source);
  const digest = createHash('md5').update(source).digest('hex');
  await expect(page.locator('pre')).toHaveText(digest);
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button',{name:'Share',exact:true}).click();
  await expect(page.getByText('Link copied',{exact:true})).toBeVisible();
  const link = await page.evaluate(() => navigator.clipboard.readText());
  const fresh = await browser.newContext();
  try {
    const recipient = await fresh.newPage();
    await recipient.goto(link);
    await expect(recipient.getByLabel('Input Text',{exact:true})).toHaveValue(source);
    await expect(recipient.locator('pre')).toHaveText(digest);
  } finally {
    await fresh.close();
  }
});
