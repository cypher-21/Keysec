import { createHmac } from 'node:crypto';
import { expect } from 'vitest';
import { executeTool } from '@/core/execution';
import type { Tool } from '@/core/types';

export async function checkGenerator(tool: Tool) {
  const run = async (inputs: Record<string, unknown>) => {
    const result = await executeTool(tool, inputs);
    expect(result.success, result.error).toBe(true);
    return String(result.output);
  };
  switch (tool.id) {
    case 'password-generator': {
      const lines = (await run({length:23, count:3})).split('\n');
      expect(lines).toHaveLength(3);
      for (const line of lines) {
        expect(line).toHaveLength(23);
        for (const pattern of [/[a-z]/, /[A-Z]/, /\d/, /[^\da-z]/i]) expect(line).toMatch(pattern);
      }
      break;
    }
    case 'uuid-generator':
      expect(await run({version:'v5', name:'www.example.com'})).toBe('2ed6657d-e927-568b-95e1-2665a8aea6a2');
      break;
    case 'entropy-calculator':
      expect(JSON.parse(await run({text:'🙂a🙂a'}))).toMatchObject({length:4, uniqueChars:2, byteLength:10, shannonEntropy:1});
      break;
    case 'random-key-generator': {
      const result = await executeTool(tool, {length:24, format:'alphanumeric'});
      const data = result.metadata?.keyData as {formats:{hex:string}};
      expect(result.output).toMatch(/^[A-Za-z0-9]{24}$/);
      expect(Buffer.from(data.formats.hex, 'hex').toString()).toBe(result.output);
      break;
    }
    case 'password-strength':
      expect(JSON.parse(await run({password:'abc123'}))).toMatchObject({length:6, lowercaseCount:3, digitCount:3});
      break;
    case 'slug-generator':
      expect(await run({text:'中文 𐐀', casing:'preserve'})).toBe('中文-𐐀');
      expect(await run({text:'The Café Guide', removeStopwords:true, separator:'_', casing:'upper'})).toBe('CAFE_GUIDE');
      break;
    case 'lorem-ipsum':
      expect(await run({unit:'bytes', count:4})).toBe('Lore');
      break;
    case 'totp-generator': {
      const secret = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ';
      for (const algorithm of ['SHA-1','SHA-256','SHA-512']) {
        const result = await executeTool(tool, {secret, algorithm, digits:'8'});
        const data = result.metadata?.totpData as { timing:{currentStep:number}; otpauthUri:string };
        const step = Buffer.alloc(8);
        step.writeBigUInt64BE(BigInt(data.timing.currentStep));
        const digest = createHmac(algorithm.replace('-', ''), '12345678901234567890').update(step).digest();
        const number = digest.readUInt32BE(digest[digest.length-1] & 15) & 0x7fffffff;
        expect(result.output).toBe(String(number % 1e8).padStart(8,'0'));
        expect(new URL(data.otpauthUri).searchParams.get('algorithm')).toBe(algorithm.replace('-', ''));
      }
      expect((await executeTool(tool,{secret:'A'})).success).toBe(false);
      break;
    }
    case 'fake-data-generator': {
      const people = JSON.parse(await run({count:2}));
      expect(people).toHaveLength(2);
      expect(people[0].fullName).toBe(people[0].title+' '+people[0].firstName+' '+people[0].lastName);
      break;
    }
    case 'barcode-generator': {
      const svg = await run({symbology:'ean13',data:'400638133393'});
      expect(svg).toContain('>4006381333931</text>');
      expect((await executeTool(tool,{symbology:'ean13', data:'4006381333930'})).success).toBe(false);
      break;
    }
    case 'api-key-generator':
      for (const format of ['prefixed','checksummed','hex','base62','jwt_mock']) {
        const key = await run({format,length:32});
        expect(key).toHaveLength(32);
      }
      break;
    case 'cuid2-generator':
      expect(await run({length:24,count:2})).toMatch(/^[a-z][a-z0-9]{23}\n[a-z][a-z0-9]{23}$/);
      break;
    case 'snowflake-id-generator': {
      const ids = (await run({count:4, workerId:19, datacenterId:5})).split('\n');
      expect(new Set(ids).size).toBe(4);
      for (const id of ids) expect((BigInt(id) >> 12n) & 1023n).toBe(5n * 32n + 19n);
      break;
    }
    default: return false;
  }
  return true;
}
