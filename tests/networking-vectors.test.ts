import { expect, it } from 'vitest';
import { executeTool } from '@/core/execution';
import { getToolById } from '@/core/registry';

async function run(id: string, text: string) {
  return executeTool(getToolById(id)!, { text });
}

it('compresses the leftmost of equal IPv6 zero runs and handles the full link-local range', async () => {
  expect((await run('ipv6-validator', 'FE90:0:0:1:0:0:2:3')).output)
    .toContain('Compressed: fe90::1:0:0:2:3\nType: Link-local');
  expect((await run('ipv6-validator', '::')).output).toContain('Compressed: ::\nType: Unspecified');
  expect((await run('ipv6-validator', '::ffff:192.0.2.256')).success).toBe(false);
});

it('checks both high-bit private ranges and distinguishes loopback', async () => {
  for (const ip of ['10.0.0.1','172.16.0.0','172.31.255.255','192.168.1.1']) {
    expect((await run('private-ip-check', ip)).output).toBe('Private IPv4 address (RFC 1918)');
  }
  for (const ip of ['172.15.255.255','172.32.0.0','192.169.0.0']) {
    expect((await run('private-ip-check', ip)).output).toBe('Outside the RFC 1918 private ranges');
  }
  expect((await run('private-ip-check', '127.0.0.1')).output).toBe('Loopback IPv4 address');
});
