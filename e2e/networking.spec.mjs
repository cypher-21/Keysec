import {test,expect} from '@playwright/test';
import {readFile} from 'node:fs/promises';

const cases=[
  {id:'url-parser',fields:{URL:'https://example.com/a?tag=1&tag=2&__proto__=ok'},match:/"tag": \[\s+"1",\s+"2"\s+\]/},
  {id:'url-builder',fields:{Hostname:'[2001:db8::1]',Path:'/a?b','Query Params (JSON)':'{"tag":["a","b"]}'},match:'https://[2001:db8::1]/a%3Fb?tag=a&tag=b'},
  {id:'http-request-builder',fields:{URL:'https://example.com/api#fragment','Headers (one per line)':'X-Note: a:b','Request Body':'café'},select:[/^GET$/,/^POST$/],match:'POST /api HTTP/1.1\r\nHost: example.com\r\nX-Note: a:b\r\nContent-Length: 5\r\n\r\ncafé'},
  {id:'ipv6-validator',fields:{'IPv6 Address':'FE90:0:0:1:0:0:2:3'},visible:'fe90::1:0:0:2:3',match:/Type: Link-local/},
  {id:'cidr-calculator',fields:{CIDR:'192.0.2.11/31'},visible:'Point-to-point link',match:/First host: 192\.0\.2\.10\nLast host: 192\.0\.2\.11/},
  {id:'ip-to-binary',fields:{'IPv4 Address':'192.0.2.1'},match:'11000000.00000000.00000010.00000001'},
  {id:'ip-to-decimal',fields:{'IPv4 Address':'255.255.255.255'},match:'4294967295'},
  {id:'mac-lookup',fields:{'MAC Address':'02:00:00:00:00:01'},visible:'Locally assigned address',match:/Address type: Locally administered/},
  {id:'mac-converter',fields:{'MAC Address to Convert':'02:11:22:FF:FE:33:44:55'},visible:'00:11:22:33:44:55',match:/Possible source EUI-48: 00:11:22:33:44:55/},
  {id:'port-lookup',fields:{'Port Number':'465'},visible:'Submissions',match:/Mail submission over implicit TLS/},
  {id:'dns-record-parser',fields:{'Record Value':'192.0.2.1'},match:'example.com.\tIN\tA\t192.0.2.1'},
  {id:'email-validator',fields:{'Email Address':'a..b@example.com'},match:/Dots must separate nonempty parts/},
  {id:'domain-validator',fields:{'Domain Name':'example.com.'},match:'Valid domain name'},
  {id:'user-agent-parser',fields:{'User-Agent':'Mozilla/5.0 (Linux; Android 14) Chrome/120.0.0.0 Mobile Safari/537.36 EdgA/120.0.0.0'},visible:'Android',match:/Browser: Edge[\s\S]+Device: Mobile/},
  {id:'http-status-lookup',fields:{'Status Code':'422'},visible:'422 Unprocessable Content',match:/Category: Client Error/},
  {id:'content-type-lookup',fields:{'File Extension':'.JS'},match:'text/javascript'},
  {id:'private-ip-check',fields:{'IPv4 Address':'172.31.255.255'},match:'Private IPv4 address (RFC 1918)'},
  {id:'latency-calculator',fields:{'One-way signal path (km)':'1000','Network Hops':'1'},visible:'Latency estimate',match:/Round-trip time \(ms\): 13/},
  {id:'network-speed-converter',fields:{Value:'100'},visible:'Network speed',match:/Ideal 1 GB transfer \(seconds\): 80/},
  {id:'cidr-expander',fields:{'CIDR Notation':'192.0.2.11/31'},match:'192.0.2.10\n192.0.2.11'},
  {id:'tls-version-checker',fields:{},select:[/^TLS 1\.3$/,/^TLS 1\.1$/],visible:'DEPRECATED',match:/TLS 1\.1[\s\S]+Status: DEPRECATED/},
];

async function choose(page,old,next) {
  await page.getByRole('button',{name:old}).click();
  await page.getByRole('option',{name:next}).click();
}
async function exported(page) {
  const pending=page.waitForEvent('download');
  await page.getByRole('button',{name:'Download',exact:true}).first().click();
  return readFile(await (await pending).path(),'utf8');
}
for (const fixture of cases) {
  test('Networking review: '+fixture.id,async ({page,context})=>{
    test.info().annotations.push({type:'catalog-tool',description:fixture.id});
    await context.grantPermissions(['clipboard-read','clipboard-write']);
    await page.setViewportSize({width:390,height:760});
    await page.goto('/tools/'+fixture.id);
    await page.waitForFunction(()=>document.documentElement.matches('.dark,.light'));
    if (fixture.select) await choose(page,...fixture.select);
    for (const [label,value] of Object.entries(fixture.fields)) await page.getByLabel(label,{exact:true}).fill(value);
    if (fixture.visible) await expect(page.getByText(fixture.visible,{exact:true}).first()).toBeVisible();
    else await expect.poll(()=>page.locator('pre').last().textContent()).toMatch(fixture.match instanceof RegExp ? fixture.match : new RegExp(fixture.match.replaceAll(/[.*+?^$${}()|[\]\\]/g,'\\$&')));
    const output=await exported(page);
    if (fixture.match instanceof RegExp) expect(output).toMatch(fixture.match);
    else expect(output).toBe(fixture.match);
    await page.getByRole('button',{name:'Copy',exact:true}).first().click();
    const normalize=string=>string.replace(/\r\n/g,'\n');
    await expect.poll(async()=>normalize(await page.evaluate(()=>navigator.clipboard.readText()))).toBe(normalize(output));
    if (fixture.id==='http-request-builder') {
      await choose(page,/^Raw HTTP$/,/^cURL$/);
      await page.getByLabel('Request Body',{exact:true}).fill("it's café");
      await expect(page.locator('pre').last()).toContainText("--data-binary 'it'\"'\"'s café'");
      await choose(page,/^cURL$/,/^Fetch API$/);
      await expect(page.locator('pre').last()).toContainText('fetch("https://example.com/api"');
    }
    if (fixture.id==='dns-record-parser') {
      await page.getByLabel('Record Value',{exact:true}).fill('256.0.0.1');
      await expect(page.getByText(/Invalid value for a A record/).first()).toBeVisible();
    }
    if (fixture.id==='network-speed-converter') {
      await page.getByLabel('Value',{exact:true}).fill('0');
      await expect(page.getByText('No transfer at zero throughput',{exact:true})).toBeVisible();
    }
  });
}
