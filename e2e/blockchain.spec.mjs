import { expect, test } from '@playwright/test';
import { entropyToMnemonic, mnemonicToEntropy } from '@scure/bip39';
import { wordlist } from '@scure/bip39/wordlists/english.js';
import { bech32, bech32m } from '@scure/base';
import { readFile } from 'node:fs/promises';

const btc = '1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa';
const eth = '0x5aAeb6053F3E94C9b9A09f33669435E7Ef1BeAed';
const phrase = entropyToMnemonic(new Uint8Array(28), wordlist);
const program = [1, ...bech32m.toWords(new Uint8Array(32).fill(1))];

const fixtures = [
  {id:'bitcoin-validator', label:'Address', value:btc, expected:'Valid Bitcoin address',
    more:[[btc.slice(0,-1)+'b','Invalid Bitcoin address'],
      [bech32m.encode('bc',program).toUpperCase(),'Taproot'],
      [bech32.encode('bc',program),'Invalid Bitcoin address']]},
  {id:'ethereum-validator', label:'Address', value:eth.replace('0x','0X'), expected:'Valid EIP-55',
    more:[[eth.replace('5aA','5AA'),'Invalid Ethereum address']]},
  {id:'solana-validator', label:'Address', value:'1'.repeat(32), expected:/Valid Solana address format/,
    more:[['1'.repeat(33),/expected Base58 encoding of exactly 32 bytes/]]},
  {id:'wei-converter', label:'Value', value:'9007199254740993.000000001', expected:'9007199254740993000000001',
    more:[['0.0000000001',/fraction of one wei/],['1..2',/Enter a non-negative decimal amount/]]},
  {id:'hd-wallet-derivation', label:'Derivation Path', value:"m/84'/0'/0'/0/0", expected:'BIP84 path convention',
    more:[['m/2147483648',/Invalid child index/],['m/7/1', '7 (non-hardened)']]},
  {id:'mnemonic-validator', label:'Mnemonic Phrase', value:phrase, expected:'Valid BIP39 mnemonic',
    more:[[Array(21).fill('abandon').join(' '),'Invalid mnemonic']]},
  {id:'eth-checksum', label:'Ethereum Address', value:eth.slice(2).toLowerCase(), expected:eth},
];

for (const fixture of fixtures) {
  test('Blockchain review: '+fixture.id, async ({page}) => {
    test.info().annotations.push({type:'catalog-tool',description:fixture.id});
    await page.setViewportSize({width:390,height:760});
    await page.goto('/tools/'+fixture.id);
    await page.waitForFunction(()=>document.documentElement.matches('.dark,.light'));
    const input=page.getByLabel(fixture.label,{exact:true});
    if (fixture.id==='mnemonic-validator') await expect(input).toHaveAttribute('type','password');
    await input.fill(fixture.value);
    await expect(page.getByText(fixture.expected,{exact:true}).first()).toBeVisible();
    const pending=page.waitForEvent('download');
    await page.getByRole('button',{name:'Download',exact:true}).first().click();
    const output=await readFile(await (await pending).path(),'utf8');
    if (fixture.expected instanceof RegExp) expect(output).toMatch(fixture.expected);
    else expect(output).toContain(fixture.expected);
    if (fixture.id==='mnemonic-validator') {
      expect(output).not.toContain(phrase);
      expect(output).not.toMatch(/seed preview/i);
    }
    for (const [value,expected] of fixture.more ?? []) {
      await input.fill(value);
      await expect(page.getByText(expected,{exact:true}).first()).toBeVisible();
    }
  });
}

test('Blockchain review: BIP39 generates a valid 21-word recovery phrase on demand', async ({page})=>{
  test.info().annotations.push({type:'catalog-tool',description:'bip39-generator'});
  await page.goto('/tools/bip39-generator');
  await page.getByRole('button',{name:'12 words',exact:true}).click();
  await page.getByRole('option',{name:'21 words',exact:true}).click();
  const download=page.getByRole('button',{name:'Download',exact:true}).first();
  await expect(download).toHaveCount(0);
  await page.getByRole('button',{name:'Run',exact:true}).click();
  const pending=page.waitForEvent('download');
  await download.click();
  const output=await readFile(await (await pending).path(),'utf8');
  expect(output.split(' ')).toHaveLength(21);
  expect(mnemonicToEntropy(output,wordlist)).toHaveLength(28);
});
