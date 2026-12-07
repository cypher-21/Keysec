import {expect,test} from '@playwright/test';
import {createPrivateKey,createPublicKey,X509Certificate} from 'node:crypto';
import {rootCertificates} from 'node:tls';
import {readFile} from 'node:fs/promises';

for (const id of ['rsa-keygen','ecdsa-keygen','ecdh-keygen','ed25519-keygen','ssh-keygen']) {
  test('Certificates review: '+id+' downloads separate key files',async ({page})=>{
    test.info().annotations.push({type:'catalog-tool',description:id});
    await page.setViewportSize({width:390,height:760});
    await page.goto('/tools/'+id);
    const run=page.getByRole('button',{name:'Run',exact:true});
    await expect(run).toBeVisible();
    await expect(page.getByRole('button',{name:'Download private key',exact:true})).toHaveCount(0);
    await run.click();
    async function download(label,filename) {
      const pending=page.waitForEvent('download');
      await page.getByRole('button',{name:'Download '+label.toLowerCase(),exact:true}).click();
      const file=await pending;
      expect(file.suggestedFilename()).toBe(filename);
      return readFile(await file.path(),'utf8');
    }
    const publicKey=await download('Public key',id==='ssh-keygen'?'ssh-key.pub':'public-key.pem');
    const privateKey=createPrivateKey(await download('Private key','private-key.pem'));
    if (id==='ssh-keygen') expect(publicKey).toMatch(/^ssh-rsa /);
    else expect(createPublicKey(privateKey).export({type:'spki',format:'pem'}).trim()).toBe(publicKey.trim());
  });
}

test('Certificates review: X.509 displays the SHA-256 fingerprint',async ({page})=>{
  test.info().annotations.push({type:'catalog-tool',description:'x509-parser'});
  const certificate=rootCertificates[0];
  await page.goto('/tools/x509-parser');
  await page.getByLabel('Certificate (PEM)',{exact:true}).fill(certificate);
  await expect(page.getByText(new X509Certificate(certificate).fingerprint256,{exact:true})).toBeVisible();
});

