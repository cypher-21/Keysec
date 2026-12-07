import {expect,test} from '@playwright/test';

const topics=[
  ['xss-payload-generator','OWASP XSS prevention'],
  ['sqli-cheatsheet','OWASP SQL injection prevention'],
  ['reverse-shell-generator','MITRE command and scripting interpreter mitigations'],
  ['ssrf-url-generator','OWASP SSRF prevention'],
  ['unicode-confusables','Unicode security mechanisms'],
  ['command-injection-cheatsheet','OWASP command injection defense'],
  ['lfi-path-traversal','OWASP path traversal prevention'],
  ['xxe-payload-generator','OWASP XML external entity prevention'],
  ['ssti-payload-generator','MITRE template injection mitigations'],
  ['open-redirect-cheatsheet','OWASP redirect validation'],
  ['crlf-injection-cheatsheet','MITRE HTTP header validation mitigations'],
  ['idor-cheatsheet','OWASP object authorization'],
];

for (const [id,source] of topics) {
  test('Defensive guidance: '+id,async ({page})=>{
    test.info().annotations.push({type:'defensive-guidance',description:id});
    await page.setViewportSize({width:390,height:760});
    await page.goto('/tools/'+id);
    const auto=page.getByRole('switch',{name:'Automatically run tool'}).filter({visible:true});
    await expect(auto).toHaveAttribute('aria-checked','false');
    await expect(page.getByText('No result yet.',{exact:true})).toBeVisible();
    await page.getByText('Defensive guidance',{exact:true}).click();
    await expect(page.getByRole('link',{name:source,exact:true})).toBeVisible();
    await expect(page.getByRole('link',{name:source,exact:true})).toHaveAttribute('href',/^https:/);
    await expect(page.getByText('No result yet.',{exact:true})).toBeVisible();
  });
}
