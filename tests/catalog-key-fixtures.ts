import { encryptChaCha } from '@/toolkits/certificates/chacha';
import { createHash, generateKeyPairSync, sign, publicEncrypt, constants, pbkdf2Sync, scryptSync, argon2Sync, createPublicKey } from 'node:crypto';
import { rootCertificates } from 'node:tls';
import bcrypt from 'bcryptjs';
import CryptoJS from 'crypto-js';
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
  if(id==='totp-generator') inputs.secret='JBSWY3DPEHPK3PXP';
  if(id==='bcrypt-verify') Object.assign(inputs,{password:message,hash:bcrypt.hashSync(message,4)});
  if(id==='triple-des-encrypt') inputs.key='123456789012345678901234';
  if(id==='triple-des-decrypt') { inputs.key='123456789012345678901234'; inputs.iv='0102030405060708'; inputs.text=ModernCiphers.tripleDesEncrypt(message,String(inputs.key),{mode:'CBC',iv:String(inputs.iv),outputFormat:'hex'}); }
  if(id==='rabbit-encrypt') inputs.key='0123456789abcdef';
  if(id==='rabbit-decrypt') { inputs.key='0123456789abcdef'; inputs.iv='0102030405060708'; inputs.text=ModernCiphers.rabbitEncrypt(message,String(inputs.key),{iv:String(inputs.iv),outputFormat:'base64'}); }
  if(id==='openssl-encrypt') inputs.key='fixture-passphrase';
  if(id==='openssl-decrypt') { inputs.key='fixture-passphrase'; inputs.text=CryptoJS.AES.encrypt(message,'fixture-passphrase').toString(); }
  if(id==='jwks-verify') { const jwk={...createPublicKey(rsa.publicKey).export({format:'jwk'})}; inputs.jwt=jwt('RS256',rsa.privateKey); inputs.jwks=JSON.stringify({keys:[jwk]}); }
  if(id==='jwt-secret-dictionary') { const data=Buffer.from(JSON.stringify({alg:'HS256',typ:'JWT'})).toString('base64url')+'.'+Buffer.from(JSON.stringify({sub:'fixture'})).toString('base64url'); inputs.jwt=data+'.'+CryptoJS.HmacSHA256(data,'fixture-secret').toString(CryptoJS.enc.Base64).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''); inputs.wordlist='password\nfixture-secret\nadmin'; }
  const phcB64=(v:Buffer|string)=>Buffer.from(v).toString('base64').replace(/=+$/,'');
  if(id==='pbkdf2-verify') Object.assign(inputs,{password:message,hash:`$pbkdf2-sha256$i=1000,l=32$${phcB64('fixture-salt')}$${phcB64(pbkdf2Sync(message,'fixture-salt',1000,32,'sha256'))}`});
  if(id==='scrypt-verify') Object.assign(inputs,{password:message,hash:`$scrypt$ln=10,r=8,p=1$${phcB64('fixture-salt')}$${phcB64(scryptSync(message,'fixture-salt',32,{N:1024,r:8,p:1}))}`});
  if(id==='argon2-verify') { const salt=Buffer.from('fixture-salt'); Object.assign(inputs,{password:message,hash:`$argon2id$v=19$m=4096,t=1,p=1$${phcB64(salt)}$${phcB64(argon2Sync('argon2id',{message:Buffer.from(message),nonce:salt,parallelism:1,tagLength:32,memory:4096,passes:1}))}`}); }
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
  if(id==='elf-parser') {const b=Buffer.alloc(128); b.set([0x7f,69,76,70,2,1,1]); b.writeUInt16LE(2,16); b.writeUInt16LE(62,18); b.writeUInt32LE(1,20); b.writeUInt16LE(64,52); inputs.file=new File([b],'fixture.elf');}
  if(id==='macho-parser') {const b=Buffer.alloc(64); b.writeUInt32LE(0xfeedfacf,0); b.writeUInt32LE(0x01000007,4); b.writeUInt32LE(2,12); inputs.file=new File([b],'fixture.macho');}
  return cipherFixture(tool.id, inputs);
}
export async function keyFixture(tool:Tool) {
  const inputs=fullFixture(tool);
  if(tool.id==='chacha20-decrypt') { inputs.key='ab'.repeat(32); inputs.ciphertext=await encryptChaCha(message, String(inputs.key)); }
   if(tool.id==='file-signature-lookup') inputs.hexInput='89 50 4E 47 0D 0A 1A 0A';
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
export function optionFixture(id:string, inputs:Record<string,unknown>, _changedField?:string):Record<string,unknown> {
 const result=cipherFixture(id,inputs);
 if (id==='dns-record-parser') {
  const records:Record<string,string> = {
   A:'192.0.2.1', AAAA:'2001:db8::1', CNAME:'www.example.com', MX:'10 mail.example.com',
   TXT:'hello', NS:'ns.example.com', SOA:'ns.example.com admin.example.com 1 3600 600 604800 86400',
   SRV:'10 5 443 service.example.com', PTR:'host.example.com',
  };
  result.value=records[String(result.type)];
 }
 if (['code-minifier', 'code-beautifier'].includes(id)) {
  if (result.language === 'json') result.code = '{"name":"Alice"}';
  if (result.language === 'css') result.code = 'p { color: red; }';
  if (result.language === 'html') result.code = '<p>Hello</p><!-- Note -->';
 }
 if (id === 'hash-verify') result.hash=createHash(String(result.algorithm)).update(String(result.text)).digest('hex');
  if(['protobuf-decode','cbor-decode','msgpack-decode','asn1-decode'].includes(id)) { const bytes=Buffer.from(String(result.text).replace(/\s/g,''),'hex'); result.text=result.inputFormat==='base64'?bytes.toString('base64'):bytes.toString('hex'); }
  if(id==='triple-des-encrypt') result.key=result.keyFormat==='hex'?'ab'.repeat(24):'123456789012345678901234';
  if(id==='triple-des-decrypt') { result.key=result.keyFormat==='hex'?'ab'.repeat(24):'123456789012345678901234'; result.iv='0102030405060708'; result.text=ModernCiphers.tripleDesEncrypt(message,String(result.key),{mode:String(result.mode),keyFormat:result.keyFormat==='hex'?'hex':'utf8',iv:String(result.iv),outputFormat:result.inputFormat==='base64'?'base64':'hex'}); }
  if(id==='rabbit-encrypt') result.key=result.keyFormat==='hex'?'ab'.repeat(16):'0123456789abcdef';
  if(id==='rabbit-decrypt') { result.key=result.keyFormat==='hex'?'ab'.repeat(16):'0123456789abcdef'; result.iv='0102030405060708'; result.text=ModernCiphers.rabbitEncrypt(message,String(result.key),{keyFormat:result.keyFormat==='hex'?'hex':'utf8',iv:String(result.iv),outputFormat:result.inputFormat==='hex'?'hex':'base64'}); }
  if(id==='hmac') result.key=result.keyFormat==='hex'?'736563726574':'secret';
 const codeTokens:Record<string,string[]>={'hex-decode':['48','69'],'binary-decode':['01001000','01101001'],'ascii-decode':['72','105'],'decimal-decode':['72','105'],'octal-decode':['110','151']};
 if(codeTokens[id]) {
   const delimiter=String(result.delimiter ?? ' ').replace('\\n','\n').replace('\\r','\r');
   result.text=delimiter ? codeTokens[id].join(delimiter) : codeTokens[id].map(token => ['hex-decode','binary-decode'].includes(id) ? token : token.padStart(3,'0')).join('');
 }
 if(id==='a1z26-decode') {
   const delimiter=String(result.delimiter ?? ' ');
   result.text=delimiter ? ['8','9'].join(delimiter) : '0809';
 }
 if(id==='xor-cipher' && result.direction==='decode') result.text='080015';
 if(id==='xor-cipher') result.key=result.keyFormat==='decimal'?'75 69 89':result.keyFormat==='binary'?'01001011 01000101 01011001':result.keyFormat==='hex'?'4b 45 59':result.keyFormat==='base64'?'S0VZ':'KEY';
 if(['rc4-encrypt','rc4-decrypt'].includes(id) && result.keyFormat==='hex') result.key='4b 45 59';
 if(id==='xor-cipher' && result.keyFormat==='decimal'){
   const separator=String(result.keyDelimiter || ' ').replace('\\n','\n').replace('\\r','\r');
   result.key=['75','69','89'].join(separator);
 }
 if(['ecdsa-sign','ecdsa-verify','ecdh-derive'].includes(id)) {
  const curve=String(result.curve);const keys=generateKeyPairSync('ec',{namedCurve:curve==='P-384'?'secp384r1':curve==='P-521'?'secp521r1':'prime256v1',publicKeyEncoding:{type:'spki',format:'pem'},privateKeyEncoding:{type:'pkcs8',format:'pem'}});
  Object.assign(result,keys,{signature:sign(curve==='P-384'?'sha384':curve==='P-521'?'sha512':'sha256',Buffer.from(String(result.message)),{key:keys.privateKey,dsaEncoding:'ieee-p1363'}).toString('base64')});
 }
 if(id==='unix-timestamp'&&result.mode==='toTimestamp') result.input='2024-01-01T00:00:00Z';
 if(id==='number-base-converter'&&Number(result.fromBase)===2)result.text='11111111';
 return result;
}

