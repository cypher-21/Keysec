import { encryptChaCha } from '@/toolkits/certificates/chacha';
import { generateKeyPairSync, sign, publicEncrypt, constants } from 'node:crypto';
import { rootCertificates } from 'node:tls';
import bcrypt from 'bcryptjs';
import CryptoJS from 'crypto-js';
import { Compress } from '@/toolkits/compression/utils';
import { fixtureInputs } from './catalog-fixtures';
import type { Tool } from '@/core/types';

const rsa = generateKeyPairSync('rsa', { modulusLength:2048, publicKeyEncoding:{type:'spki',format:'pem'}, privateKeyEncoding:{type:'pkcs8',format:'pem'} });
const ec = generateKeyPairSync('ec',{namedCurve:'prime256v1',publicKeyEncoding:{type:'spki',format:'pem'},privateKeyEncoding:{type:'pkcs8',format:'pem'}});
const ed = generateKeyPairSync('ed25519',{publicKeyEncoding:{type:'spki',format:'pem'},privateKeyEncoding:{type:'pkcs8',format:'pem'}});
const message='Hello world';
const jwt=(alg:string,key:string) => { const data=Buffer.from(JSON.stringify({alg,typ:'JWT'})).toString('base64url')+'.'+Buffer.from(JSON.stringify({sub:'fixture'})).toString('base64url'); return data+'.'+sign('sha256',Buffer.from(data),{key,dsaEncoding:'ieee-p1363'}).toString('base64url'); };
const pemBody=(pem:string)=>pem.split('\n').filter(l=>!l.startsWith('---')).join('');
const tinyPNG='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a7S8AAAAASUVORK5CYII=';
export function fullFixture(tool:Tool):Record<string,unknown> {
  const inputs=fixtureInputs(tool);
  for(const field of tool.inputs) if(field.type==='file') inputs[field.name]=new File([Buffer.from(tinyPNG,'base64')],'fixture.png',{type:'image/png'});
  const id=tool.id;
  if(id==='base64-image-viewer') inputs.text='data:image/png;base64,'+tinyPNG;
  if(id==='vigenere-analyzer') inputs.text='LXFOPVEFRNHRLXFOPVEFRNHRLXFOPVEFRNHR';
  if(id==='rc4-decrypt') inputs.text=CryptoJS.RC4.encrypt(message,'KEY').toString();
  if(id==='lz-decompress') inputs.text=Compress.lzCompress(message);
  if(id==='bcrypt-verify') Object.assign(inputs,{password:message,hash:bcrypt.hashSync(message,4)});
  if(id==='wei-converter') inputs.value='1000000000';
  if(id==='url-builder') inputs.hostname='example.com';
  if(id==='x509-parser') inputs.certificate=rootCertificates[0];
  if(['rsa-encrypt','rsa-decrypt','rsa-sign','rsa-verify'].includes(id)) Object.assign(inputs,{message,plaintext:message,publicKey:rsa.publicKey,privateKey:rsa.privateKey,ciphertext:publicEncrypt({key:rsa.publicKey,padding:constants.RSA_PKCS1_OAEP_PADDING,oaepHash:'sha256'},Buffer.from(message)).toString('base64'),signature:sign('sha256',Buffer.from(message),{key:rsa.privateKey,padding:constants.RSA_PKCS1_PSS_PADDING,saltLength:32}).toString('base64')});
  if(['ecdsa-sign','ecdsa-verify','ecdh-derive'].includes(id)) Object.assign(inputs,{message,publicKey:ec.publicKey,privateKey:ec.privateKey,signature:sign('sha256',Buffer.from(message),{key:ec.privateKey,dsaEncoding:'ieee-p1363'}).toString('base64')});
  if(['ed25519-sign','ed25519-verify'].includes(id)) Object.assign(inputs,{message,publicKey:ed.publicKey,privateKey:ed.privateKey,signature:sign(null,Buffer.from(message),ed.privateKey).toString('base64')});
  if(id==='pem-to-jwk') inputs.pem=rsa.publicKey;
  if(id==='jwk-to-pem') { /* populated by the async fixture below */ }
  if(id==='jwt-rs256-verify') Object.assign(inputs,{jwt:jwt('RS256',rsa.privateKey),publicKey:rsa.publicKey});
  if(id==='jwt-es256-verify') Object.assign(inputs,{jwt:jwt('ES256',ec.privateKey),publicKey:ec.publicKey});
  if(id==='pe-parser') {const b=Buffer.alloc(512); b.write('MZ'); b.writeUInt32LE(128,60); b.write('PE\0\0',128,'binary'); b.writeUInt16LE(0x14c,132); b.writeUInt16LE(0x10b,152); inputs.file=new File([b],'fixture.exe');}
  if(id==='elf-parser') {const b=Buffer.alloc(128); b.set([0x7f,69,76,70,2,1,1]); b.writeUInt16LE(2,16); b.writeUInt16LE(62,18); b.writeUInt32LE(1,20); inputs.file=new File([b],'fixture.elf');}
  if(id==='macho-parser') {const b=Buffer.alloc(64); b.writeUInt32LE(0xfeedfacf,0); b.writeUInt32LE(0x01000007,4); b.writeUInt32LE(2,12); inputs.file=new File([b],'fixture.macho');}
  return cipherFixture(tool.id, inputs);
}
export async function keyFixture(tool:Tool) {
  const inputs=fullFixture(tool);
  if(tool.id==='chacha20-decrypt') { inputs.key='ab'.repeat(32); inputs.ciphertext=await encryptChaCha(message, String(inputs.key)); }
  if(tool.id==='jwk-to-pem') { const key=await crypto.subtle.importKey('spki',Buffer.from(pemBody(rsa.publicKey),'base64'),{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},true,['verify']); inputs.jwk=JSON.stringify(await crypto.subtle.exportKey('jwk',key)); }
  return inputs;
}

import { ModernCiphers, type EncryptionOptions } from '@/toolkits/cipher/modern-ciphers';
export function cipherFixture(id:string, inputs:Record<string,unknown>) {
 if(!/^(aes|des)-(encrypt|decrypt)$/.test(id))return inputs;
 const aes=id.startsWith('aes'); const raw=aes?'0123456789abcdef':'12345678';
 const key=inputs.keyFormat==='hex'?Buffer.from(raw).toString('hex'):raw;
 const iv=inputs.ivFormat==='utf8'?raw:'00'.repeat(aes?16:8);
 const config:Record<string,unknown>={...inputs,key,iv};
 const options={mode:config.mode,padding:config.padding,iv,keyFormat:config.keyFormat,ivFormat:config.ivFormat,outputFormat:config.inputFormat==='base64'?'base64':'hex'} as EncryptionOptions;
 return {...config,text:id.endsWith('decrypt')?(aes?ModernCiphers.aesEncrypt(raw,key,options):ModernCiphers.desEncrypt(raw,key,options)):raw};
}
export function optionFixture(id:string, inputs:Record<string,unknown>):Record<string,unknown> {
 const result=cipherFixture(id,inputs);
 if(id==='xor-cipher') result.key=result.keyFormat==='decimal'?'75 69 89':result.keyFormat==='binary'?'01001011 01000101 01011001':result.keyFormat==='hex'?'4b 45 59':'KEY';
 if(id==='rc4-decrypt' && result.keyFormat==='hex') result.key='4b 45 59';
 if(id==='barcode-generator' && ['ean13','upca','itf14'].includes(String(result.symbology))) result.data=result.symbology==='ean13'?'400638133393':result.symbology==='upca'?'03600029145':'1234567890123';
 if(['ecdsa-sign','ecdsa-verify','ecdh-derive'].includes(id)) {
  const curve=String(result.curve);const keys=generateKeyPairSync('ec',{namedCurve:curve==='P-384'?'secp384r1':curve==='P-521'?'secp521r1':'prime256v1',publicKeyEncoding:{type:'spki',format:'pem'},privateKeyEncoding:{type:'pkcs8',format:'pem'}});
  Object.assign(result,keys,{signature:sign(curve==='P-384'?'sha384':curve==='P-521'?'sha512':'sha256',Buffer.from(String(result.message)),{key:keys.privateKey,dsaEncoding:'ieee-p1363'}).toString('base64')});
 }
 if(id==='markdown-table'&&result.format==='json') result.data='[{"name":"Alice","age":30}]';
 if(id==='unix-timestamp'&&result.mode==='toTimestamp') result.input='2024-01-01T00:00:00Z';
 if(id==='number-base-converter'&&Number(result.fromBase)===2)result.text='11111111';
 if(id==='roman-numeral-converter'&&result.mode==='to-decimal')result.value='MMXXIV';
 return result;
}

