import {test, expect} from '@playwright/test';
import {argon2Sync, pbkdf2Sync, scryptSync} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import bcrypt from 'bcryptjs';

const password = 'fixture password';
const salt = 'café-test-salt';
const vectors = {
  pbkdf2: () => pbkdf2Sync(password,salt,600000,32,'sha256').toString('hex'),
  argon2: () => argon2Sync('argon2id',{message:Buffer.from(password),nonce:Buffer.from(salt),parallelism:1,tagLength:32,memory:19456,passes:2}).toString('hex'),
  scrypt: () => scryptSync(password,salt,32).toString('hex'),
};
const phcB64 = (v) => Buffer.from(v).toString('base64').replace(/=+$/,'');
const phcFixtures = {
  'pbkdf2-verify': () => `$pbkdf2-sha256$i=1000,l=32$${phcB64('fixture-salt')}$${phcB64(pbkdf2Sync(password,'fixture-salt',1000,32,'sha256'))}`,
  'argon2-verify': () => { const s=Buffer.from('fixture-salt'); return `$argon2id$v=19$m=4096,t=1,p=1$${phcB64(s)}$${phcB64(argon2Sync('argon2id',{message:Buffer.from(password),nonce:s,parallelism:1,tagLength:32,memory:4096,passes:1}))}`; },
  'scrypt-verify': () => `$scrypt$ln=10,r=8,p=1$${phcB64('fixture-salt')}$${phcB64(scryptSync(password,'fixture-salt',32,{N:1024,r:8,p:1}))}`,
};

for (const id of ['bcrypt-hash','bcrypt-verify','pbkdf2','pbkdf2-verify','argon2','argon2-verify','scrypt','scrypt-verify']) {
  test('Password Hashing review: '+id, async ({page}) => {
    test.info().annotations.push({type:'catalog-tool',description:id});
    await page.setViewportSize({width:390,height:760});
    await page.goto('/tools/'+id);
    await page.waitForFunction(()=>document.documentElement.matches('.dark,.light'));
    const input = page.getByLabel('Password',{exact:true});
    await expect(input).toHaveAttribute('type','password');
    await input.fill(password);
    const run = page.getByRole('button',{name:'Run',exact:true});
    await expect(run).toBeVisible();
    if (id==='bcrypt-hash') await page.getByLabel('Cost Factor (rounds)',{exact:true}).fill('4');
    if (id==='bcrypt-verify') await page.getByLabel('bcrypt Hash',{exact:true}).fill(bcrypt.hashSync(password,4));
    if (phcFixtures[id]) await page.getByLabel('Stored Hash (PHC or JSON)',{exact:true}).fill(phcFixtures[id]());
    if (vectors[id]) await page.getByLabel('Salt',{exact:true}).fill(salt);
    const preview = page.locator('pre').last();
    await expect(preview).toHaveCount(0);
    await run.click();
    await expect(preview).toBeVisible();
    const download = page.waitForEvent('download');
    await page.getByRole('button',{name:'Download',exact:true}).first().click();
    const output = await readFile(await (await download).path(),'utf8');
    if (id.endsWith('-verify')) {
      expect(output).toBe('VALID');
      await input.fill('wrong password');
      await run.click();
      await expect(preview).toHaveText('INVALID');
    } else if (id==='bcrypt-hash') {
      expect(bcrypt.compareSync(password,output)).toBe(true);
      await input.fill('🙂'.repeat(19));
      await run.click();
      await expect(page.getByText(/must not exceed 72 UTF-8 bytes/).first()).toBeVisible();
    } else {
      expect(JSON.parse(output)).toMatchObject({derivedKey:vectors[id](),salt});
    }
  });
}
