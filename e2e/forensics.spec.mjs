import {test,expect} from '@playwright/test';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import QRCode from 'qrcode';

const png=await readFile('public/icons/icon-48.png');
const qr=await QRCode.toBuffer('KeySec forensic fixture');
const pe=Buffer.alloc(256);
pe.write('MZ'); pe.writeUInt32LE(64,60); pe.write('PE\0\0',64);
pe.writeUInt16LE(0x8664,68); pe.writeUInt16LE(112,84); pe.writeUInt16LE(2,86); pe.writeUInt16LE(0x20b,88);
const elf=Buffer.alloc(64);
elf.set([127,69,76,70,2,2,1]); elf.writeUInt16BE(183,18); elf.writeUInt32BE(1,20);
elf.writeBigUInt64BE(0x10000000000001n,24); elf.writeUInt16BE(64,52);
const mach=Buffer.alloc(32);
mach.writeUInt32LE(0xfeedfacf,0); mach.writeUInt32LE(0x0100000c,4); mach.writeUInt32LE(2,12);
const bytes=Buffer.from('abc');
const timestamp='1969-12-31T23:59:59.999Z';
const file=(name,buffer,mimeType='application/octet-stream')=>({name,mimeType,buffer});

const cases=[
  {id:'magic-bytes-detector',file:file('audio.bin',Buffer.from('RIFF0000WAVEfmt ')),preview:/"detectedType": "WAV"/,check:out=>expect(JSON.parse(out).detectedType).toBe('WAV')},
  {id:'strings-extractor',file:file('sample.bin',Buffer.from('one\u0000HELLO\u0000WORLD','utf16le')),select:['ASCII','UTF-16 little-endian (ASCII range)'],preview:/HELLO\nWORLD/,check:out=>expect(out).toBe('HELLO\nWORLD')},
  {id:'file-hash-calculator',file:file('sample.bin',bytes),preview:/"SHA-256"/,check:out=>{
    const hashes=JSON.parse(out).hashes;
    for(const name of ['MD5','SHA-1','SHA-256','SHA-512']) expect(hashes[name]).toBe(createHash(name.toLowerCase().replace('-','')).update(bytes).digest('hex'));
  }},
  {id:'entropy-visualizer',file:file('sample.bin',Buffer.from([0,255])),preview:/"wholeFileEntropy": 1/,check:out=>expect(JSON.parse(out).analysis.wholeFileEntropy).toBe(1)},
  {id:'pe-parser',file:file('header.exe',pe),preview:/"optionalHeaderType": "PE32\+"/,check:out=>expect(JSON.parse(out)).toMatchObject({machine:'x64',optionalHeaderType:'PE32+'})},
  {id:'elf-parser',file:file('header.elf',elf),preview:/"entryPoint": "0x10000000000001"/,check:out=>expect(JSON.parse(out)).toMatchObject({endianness:'Big-endian',machine:183,entryPoint:'0x10000000000001'})},
  {id:'macho-parser',file:file('header.macho',mach),preview:/"cpuType": "ARM64"/,check:out=>expect(JSON.parse(out)).toMatchObject({cpuType:'ARM64',fileType:'Executable'})},
  {id:'exif-extractor',file:file('icon.png',png,'image/png'),visible:'EXIF metadata',check:out=>expect(JSON.parse(out)).toHaveProperty('exif')},
  {id:'qr-reader',file:file('qr.png',qr,'image/png'),preview:/KeySec forensic fixture/,check:out=>expect(out).toBe('KeySec forensic fixture')},
  {id:'barcode-reader',file:file('qr.png',qr,'image/png'),preview:/KeySec forensic fixture/,check:out=>expect(out).toBe('KeySec forensic fixture')},
  {id:'image-to-ascii',file:file('icon.png',png,'image/png'),fields:{'ASCII width (chars)':'20'},visible:'20 × 10',check:out=>expect(out.split('\n').slice(0,-1)).toHaveLength(10)},
  {id:'file-signature-lookup',select:['Lookup by File Type','Identify from Hex'],fields:{'Hex Input (for Identify mode)':'89 50 4E 47 0D 0A 1A 0A'},preview:/"type": "PNG"/,check:out=>expect(JSON.parse(out).detected.type).toBe('PNG')},
  {id:'ioc-extractor',fields:{Input:'192.0.2.1\n192.0.2.1'},preview:/192\[\.\]0/,check:out=>expect(JSON.parse(out).indicators[0]).toMatchObject({type:'ipv4',value:'192[.]0[.]2[.]1',count:2,locations:[{line:1,offset:0},{line:2,offset:10}]})},
  {id:'indicator-defang',fields:{Input:'  hxxps://example[.]org/a'},preview:/hxxps:\/\/example\[\.\]org/,check:out=>expect(out).toBe('  hxxps://example[.]org/a')},
  {id:'guided-decode',fields:{Input:'SGVsbG8='},preview:/"output": "Hello"/,check:out=>expect(JSON.parse(out).candidates).toContainEqual({operations:['Base64 → UTF-8'],output:'Hello'})},
  {id:'forensic-timestamp',select:['unix-s','unix-ns'],fields:{Input:'-1'},preview:/1969-12-31T23:59:59.999Z/,check:out=>expect(JSON.parse(out)).toMatchObject({utc:timestamp,unixNanoseconds:'-1',epochs:{'unix-ms':{value:'-1',remainderNanoseconds:'999999'}}})},
  {id:'email-header-analyzer',fields:{Input:'From: alice@example.com\nSubject: A\n folded subject\n\nbody'},preview:/A folded subject/,check:out=>expect(JSON.parse(out).subject).toEqual(['A folded subject'])},
  {id:'har-inspector',fields:{Input:JSON.stringify({log:{entries:[{request:{url:'https://example.com/prvsecret?token=prvsecret',headers:[{name:'Authorization',value:'prvsecret'}]},response:{status:200}}]}})},preview:/https:\/\/example.com/,check:out=>{
    expect(out).not.toContain('prvsecret');
    expect(JSON.parse(out).requests[0]).toMatchObject({origin:'https://example.com',hasAuthorization:true,queryCount:1});
  }},
  {id:'sigma-structure-check',fields:{Input:'title: Fixture\nlogsource:\n  product: windows\ndetection:\n  selection:\n    EventID: 1\n  condition: ""'},preview:/condition must be a non-empty/,check:out=>expect(JSON.parse(out).structuralChecksPassed).toBe(false)},
  {id:'file-triage',file:file('sample.bin',bytes),preview:/"sha256"/,check:out=>expect(JSON.parse(out).sha256).toBe(createHash('sha256').update(bytes).digest('hex'))},
];

async function exportFile(page,name='Download') {
  const pending=page.waitForEvent('download');
  await page.getByRole('button',{name,exact:true}).first().click();
  const file=await pending;
  return {name:file.suggestedFilename(),bytes:await readFile(await file.path())};
}
async function open(page,id) {
  test.info().annotations.push({type:'catalog-tool',description:id});
  await page.setViewportSize({width:390,height:760});
  await page.goto('/tools/'+id);
  await page.waitForFunction(()=>document.documentElement.matches('.dark,.light'));
}
for (const fixture of cases) {
  test('Forensics review: '+fixture.id,async ({page,context})=>{
    await context.grantPermissions(['clipboard-read','clipboard-write']);
    await open(page,fixture.id);
    if(fixture.select){
      await page.getByRole('button',{name:fixture.select[0],exact:true}).click();
      await page.getByRole('option',{name:fixture.select[1],exact:true}).click();
    }
    for(const [label,value] of Object.entries(fixture.fields ?? {})) await page.getByLabel(label,{exact:true}).fill(value);
    if(fixture.file) await page.locator('input[type=file]').setInputFiles(fixture.file);
    if(fixture.visible) await expect(page.getByText(fixture.visible,{exact:true}).first()).toBeVisible();
    else await expect(page.locator('pre').last()).toHaveText(fixture.preview);
    const result=(await exportFile(page)).bytes.toString();
    fixture.check(result);
    await page.getByRole('button',{name:'Copy',exact:true}).first().click();
    await expect.poll(async()=>(await page.evaluate(()=>navigator.clipboard.readText())).replace(/\r\n/g,'\n')).toBe(result);
    if(fixture.id==='elf-parser'){
      await page.locator('input[type=file]').setInputFiles(file('short.elf',elf.subarray(0,16)));
      await expect(page.getByText(/Truncated ELF header/).first()).toBeVisible();
    }
  });
}

test('Forensics review: EXIF Remover exports a decodable PNG',async ({page})=>{
  await open(page,'exif-remover');
  await page.locator('input[type=file]').setInputFiles(file('image',png,'image/png'));
  await expect(page.getByAltText('Processed image')).toBeVisible();
  const result=await exportFile(page);
  expect(result.name).toBe('image_no-metadata.png');
  expect(result.bytes.subarray(0,8).toString('hex')).toBe('89504e470d0a1a0a');
  expect(result.bytes.readUInt32BE(16)).toBe(48);
  expect(result.bytes.includes(Buffer.from('eXIf'))).toBe(false);
});

test('Forensics review: Hex Editor rejects partial offsets and exports exact bytes',async ({page})=>{
  await open(page,'hex-editor');
  const original=Buffer.from([0,127,128,255]);
  await page.locator('input[type=file]').setInputFiles(file('fixture.bin',original));
  await expect(page.getByText('fixture.bin',{exact:true})).toBeVisible();
  await page.getByPlaceholder('Jump to 0x...').fill('1oops');
  await page.getByRole('button',{name:'Jump',exact:true}).click();
  await expect(page.getByText('Enter a byte offset within this file',{exact:true})).toBeVisible();
  expect((await exportFile(page,'Export Binary')).bytes).toEqual(original);
});
