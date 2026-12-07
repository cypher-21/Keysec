import { test,expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';

async function upload(page,{width=3,height=2,paint=true,name='sample'}={}) {
  const png=await page.evaluate(({width,height,paint})=>{
    const canvas=document.createElement('canvas');
    canvas.width=width;
    canvas.height=height;
    const ctx=canvas.getContext('2d');
    if (paint) {
      ctx.fillStyle='#31597f';
      ctx.fillRect(0,0,1,1);
      ctx.fillStyle='#ff0000';
      ctx.fillRect(1,0,1,1);
    }
    return canvas.toDataURL('image/png').split(',')[1];
  },{width,height,paint});
  await page.locator('input[type=file]').setInputFiles({name,mimeType:'image/png',buffer:Buffer.from(png,'base64')});
}

async function choose(page,old,next) {
  await page.getByRole('button',{name:old,exact:true}).click();
  await page.getByRole('option',{name:next,exact:true}).click();
}

async function download(page) {
  const pending=page.waitForEvent('download');
  await page.getByRole('button',{name:'Download',exact:true}).click();
  const file=await pending;
  return {name:file.suggestedFilename(),bytes:await readFile(await file.path())};
}

async function decode(page,bytes,mime='image/png') {
  return page.evaluate(async ({base64,mime})=>{
    const img=new Image();
    img.src='data:'+mime+';base64,'+base64;
    await img.decode();
    const canvas=document.createElement('canvas');
    canvas.width=img.naturalWidth;
    canvas.height=img.naturalHeight;
    const ctx=canvas.getContext('2d');
    ctx.drawImage(img,0,0);
    return {width:canvas.width,height:canvas.height,pixels:Array.from(ctx.getImageData(0,0,canvas.width,canvas.height).data)};
  },{base64:bytes.toString('base64'),mime});
}

const ids=['image-format-converter','image-resizer','image-compressor','image-transform','image-grayscale','image-invert','image-color-extractor','image-info'];
for (const id of ids) {
  test('Image review: '+id,async ({page,context})=>{
    test.info().annotations.push({type:'catalog-tool',description:id});
    await context.grantPermissions(['clipboard-read','clipboard-write']);
    await page.setViewportSize({width:390,height:760});
    await page.goto('/tools/'+id);
    await page.waitForFunction(()=>document.documentElement.matches('.dark,.light'));

    if (id==='image-format-converter') {
      await choose(page,'PNG','WebP');
      await upload(page);
      const file=await download(page);
      expect(file.name).toBe('sample.webp');
      expect(file.bytes.toString('ascii',8,12)).toBe('WEBP');
      await expect(page.getByText(file.bytes.length+' Bytes',{exact:true})).toBeVisible();
      expect(await decode(page,file.bytes,'image/webp')).toMatchObject({width:3,height:2});
      await page.locator('input[type=file]').setInputFiles({name:'bad.png',mimeType:'image/png',buffer:Buffer.from('invalid image')});
      await expect(page.getByText(/Unable to decode this image/).first()).toBeVisible();
      await expect(page.getByAltText('Processed image')).toHaveCount(0);
    } else if (id==='image-resizer') {
      await page.getByLabel('Width (px)',{exact:true}).fill('5');
      await page.getByLabel('Height (px)',{exact:true}).fill('3');
      await upload(page);
      const fitted=await download(page);
      expect(fitted.name).toBe('sample_resized.png');
      expect(await decode(page,fitted.bytes)).toMatchObject({width:5,height:3});
      await page.getByRole('checkbox',{name:'Maintain Aspect Ratio'}).click();
      await page.getByLabel('Width (px)',{exact:true}).fill('1');
      await expect(page.getByText('1 × 3',{exact:true})).toBeVisible();
      expect(await decode(page,(await download(page)).bytes)).toMatchObject({width:1,height:3});
      await page.getByLabel('Width (px)',{exact:true}).fill('1.5');
      await expect(page.getByText(/positive whole pixels/).first()).toBeVisible();
    } else if (id==='image-compressor') {
      await page.getByLabel('Max Width (optional)',{exact:true}).fill('1');
      await upload(page,{width:300,height:1});
      const file=await download(page);
      expect(file.name).toBe('sample_compressed.jpg');
      expect(file.bytes.subarray(0,3).toString('hex')).toBe('ffd8ff');
      expect(await decode(page,file.bytes,'image/jpeg')).toMatchObject({width:1,height:1});
      await expect(page.getByText(/% larger|% smaller|No byte change/).first()).toBeVisible();
    } else if (id==='image-transform') {
      await upload(page);
      const {width,height,pixels}=await decode(page,(await download(page)).bytes);
      expect([width,height]).toEqual([2,3]);
      expect(pixels.slice(4,8)).toEqual([49,89,127,255]);
      expect(pixels.slice(12,16)).toEqual([255,0,0,255]);
    } else if (id==='image-grayscale' || id==='image-invert') {
      await upload(page);
      const {pixels}=await decode(page,(await download(page)).bytes);
      expect(pixels.slice(4,8)).toEqual(id==='image-grayscale'?[76,76,76,255]:[0,255,255,255]);
      expect(pixels[23]).toBe(0);
      if (id==='image-grayscale') {
        await choose(page,'PNG','JPEG');
        await expect(page.getByAltText('Processed image')).toHaveAttribute('src',/^data:image\/jpeg/);
        const jpeg=await decode(page,(await download(page)).bytes,'image/jpeg');
        expect(jpeg.pixels.slice(-4).every(channel=>channel>=245)).toBe(true);
      }
    } else if (id==='image-color-extractor') {
      await upload(page);
      await expect(page.getByText('#31597F · rgb(49, 89, 127)',{exact:true})).toBeVisible();
      const palette=(await download(page)).bytes.toString().split('\n').sort();
      expect(palette).toEqual(['#31597F','#FF0000']);
      await upload(page,{paint:false});
      await expect(page.getByText(/no sufficiently opaque pixels/).first()).toBeVisible();
    } else {
      await upload(page);
      await expect(page.getByText('3 × 2 pixels',{exact:true})).toBeVisible();
      await expect(page.getByRole('button',{name:/^(visual|plain text)$/i})).toHaveCount(0);
      const report=(await download(page)).bytes.toString();
      expect(report).toContain('Aspect ratio: 3:2');
      await page.getByRole('button',{name:'Copy',exact:true}).click();
      await expect.poll(async ()=>(await page.evaluate(()=>navigator.clipboard.readText())).replace(/\r\n/g,'\n')).toBe(report);
    }
  });
}
