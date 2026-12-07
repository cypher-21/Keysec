import { expect, test } from 'vitest';
import { constants, createDecipheriv, createHash, createPrivateKey, createPublicKey, diffieHellman, privateDecrypt, verify, X509Certificate } from 'node:crypto';
import { certificatesTools } from '@/toolkits/certificates/tools';
import { keyFixture } from './catalog-key-fixtures';

for (const tool of certificatesTools) {
  test(tool.id + ' returns a usable cryptographic result', async () => {
    const inputs = await keyFixture(tool);
    const result = await tool.execute(inputs);
    expect(result.success, result.error).toBe(true);
    const output = String(result.output);
    const id = tool.id;
    const message = Buffer.from(String(inputs.message ?? inputs.plaintext));
    if (id.endsWith('-keygen')) {
      const pair = result.metadata?.keyPair as { publicKey: string; privateKey: string; title: string };
      const privateKey = createPrivateKey(pair.privateKey);
      if (id === 'ssh-keygen') {
        const [type, blob] = pair.publicKey.split(' ');
        expect(type).toBe('ssh-rsa');
        const bytes = Buffer.from(blob, 'base64');
        expect(pair.title).toContain(createHash('sha256').update(bytes).digest('base64').replace(/=+$/, ''));
        const modulus = createPublicKey(privateKey).export({format:'jwk'}).n!;
        expect(bytes.subarray(-Buffer.from(modulus,'base64url').length)).toEqual(Buffer.from(modulus,'base64url'));
        const ec = await tool.execute({keyType:'ecdsa'});
        const ecPair = ec.metadata?.keyPair as typeof pair;
        expect(ecPair.publicKey).toMatch(/^ecdsa-sha2-nistp256 /);
        expect(createPrivateKey(ecPair.privateKey).asymmetricKeyType).toBe('ec');
      } else {
        expect(createPublicKey(privateKey).export({type:'spki',format:'pem'}).trim()).toBe(pair.publicKey.trim());
        expect(output).toBe(pair.publicKey.trimEnd()+'\n\n'+pair.privateKey.trimEnd()+'\n');
      }
    } else if (id === 'x509-parser') {
      const certificate = new X509Certificate(String(inputs.certificate));
      expect(output).toContain(certificate.fingerprint256);
      expect((await tool.execute({certificate:'bad pem'})).success).toBe(false);
    } else if (id === 'ecdh-derive') {
      expect(output).toBe(diffieHellman({privateKey:createPrivateKey(String(inputs.privateKey)),publicKey:createPublicKey(String(inputs.publicKey))}).toString('hex'));
    } else if (id === 'rsa-encrypt') {
      expect(privateDecrypt({key:String(inputs.privateKey),padding:constants.RSA_PKCS1_OAEP_PADDING,oaepHash:'sha256'},Buffer.from(output,'base64'))).toEqual(message);
    } else if (id.endsWith('-verify')) {
      expect(output).toBe('VALID');
      expect((await tool.execute({...inputs,message:'modified'})).output).toBe('INVALID');
    } else if (id.endsWith('-sign')) {
      const key = String(inputs.publicKey);
      const options = id==='rsa-sign' ? {key,padding:constants.RSA_PKCS1_PSS_PADDING,saltLength:32} : {key,dsaEncoding:'ieee-p1363' as const};
      expect(verify(id==='ed25519-sign'?null:'sha256',message,options,Buffer.from(output,'base64'))).toBe(true);
    } else if (id === 'chacha20-encrypt') {
      const key = 'ab'.repeat(32);
      const encrypted = await tool.execute({plaintext:'café',key});
      const record = JSON.parse(String(encrypted.output));
      const payload = Buffer.from(record.ciphertext,'hex');
      const decipher = createDecipheriv('chacha20-poly1305',Buffer.from(key,'hex'),Buffer.from(record.nonce,'hex'),{authTagLength:16});
      decipher.setAuthTag(payload.subarray(-16));
      expect(Buffer.concat([decipher.update(payload.subarray(0,-16)),decipher.final()]).toString()).toBe('café');
    } else {
      expect(output).toBe('Hello world');
      if (id === 'chacha20-decrypt') expect((await tool.execute({...inputs,key:'ff'.repeat(32)})).success).toBe(false);
    }
  });
}

