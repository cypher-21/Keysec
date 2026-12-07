const owasp = 'https://cheatsheetseries.owasp.org/cheatsheets/';

export const defensiveGuidance: Record<string, { control: string; check: string; source: string; label: string }> = {
    'xss-payload-generator': {
        control: 'Render user text with framework escaping or textContent. Sanitize rich HTML with a maintained allowlist sanitizer.',
        check: 'Verify that ordinary user content renders as text and that approved rich-text markup renders only in the intended field.',
        source: owasp + 'Cross_Site_Scripting_Prevention_Cheat_Sheet.html',
        label: 'OWASP XSS prevention',
    },
    'sqli-cheatsheet': {
        control: 'Bind input values as query parameters. Map dynamic table or column choices to server-defined values.',
        check: 'Review data access for string-built queries and verify that each database account has only the permissions it needs.',
        source: owasp + 'SQL_Injection_Prevention_Cheat_Sheet.html',
        label: 'OWASP SQL injection prevention',
    },
    'reverse-shell-generator': {
        control: 'Restrict workload egress to approved destinations and correlate outbound connections with the process that opened them.',
        check: 'Use a benign connection from an instrumented test service to verify that blocked egress is logged and attributed correctly.',
        source: 'https://attack.mitre.org/techniques/T1059/',
        label: 'MITRE command and scripting interpreter mitigations',
    },
    'ssrf-url-generator': {
        control: 'Allowlist outbound destinations, restrict network egress, and apply the destination policy to each redirect.',
        check: 'Use a stub HTTP client to verify the rules for approved destinations, redirects, and denied addresses.',
        source: owasp + 'Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html',
        label: 'OWASP SSRF prevention',
    },
    'unicode-confusables': {
        control: 'Screen identifiers and domains for confusable collisions. Show the canonical identifier where identity matters.',
        check: 'Run the same collision policy at registration and rename. Keep intentional multilingual names in the test set.',
        source: 'https://www.unicode.org/reports/tr39/',
        label: 'Unicode security mechanisms',
    },
    'command-injection-cheatsheet': {
        control: 'Use a library API for the operation. If a process is required, fix the executable and pass validated arguments without invoking a shell.',
        check: 'Verify argument handling by inspecting the call to a stub process. Run the real service with least privilege.',
        source: owasp + 'OS_Command_Injection_Defense_Cheat_Sheet.html',
        label: 'OWASP command injection defense',
    },
    'lfi-path-traversal': {
        control: 'Map approved file IDs to server-owned paths and enforce containment within the intended directory after resolution.',
        check: 'Test the containment function with harmless fixtures inside and outside a temporary directory, including symlinks.',
        source: 'https://owasp.org/www-community/attacks/Path_Traversal',
        label: 'OWASP path traversal prevention',
    },
    'xxe-payload-generator': {
        control: 'Disable DTD processing, external entities, and external resource resolution in the XML parser configuration.',
        check: 'Verify that ordinary XML still parses and that the configured parser rejects documents declaring a DTD.',
        source: owasp + 'XML_External_Entity_Prevention_Cheat_Sheet.html',
        label: 'OWASP XML external entity prevention',
    },
    'ssti-payload-generator': {
        control: 'Render trusted templates with user values passed as data. Disable user-controlled template selection and compilation.',
        check: 'Review render call sites and use a fixed template and harmless input to verify that substitutions remain data.',
        source: 'https://cwe.mitre.org/data/definitions/1336.html',
        label: 'MITRE template injection mitigations',
    },
    'open-redirect-cheatsheet': {
        control: 'Prefer server-defined redirect destination IDs. If URLs are required, parse them and allowlist exact destinations.',
        check: 'Use test destinations to verify both allowed redirects and the safe fallback for unknown destinations.',
        source: owasp + 'Unvalidated_Redirects_and_Forwards_Cheat_Sheet.html',
        label: 'OWASP redirect validation',
    },
    'crlf-injection-cheatsheet': {
        control: 'Set response headers through the framework API and reject control characters in values before serialization.',
        check: 'Verify that the header validation function accepts normal values and rejects inputs containing line breaks.',
        source: 'https://cwe.mitre.org/data/definitions/113.html',
        label: 'MITRE HTTP header validation mitigations',
    },
    'idor-cheatsheet': {
        control: 'Enforce object-level authorization on each operation and scope resource lookups to the authenticated user or tenant.',
        check: 'Use two fixture accounts to verify access to their own objects and denial for objects assigned to the other account.',
        source: owasp + 'Insecure_Direct_Object_Reference_Prevention_Cheat_Sheet.html',
        label: 'OWASP object authorization',
    },
    'nosql-injection-cheatsheet': {
        control: 'Build queries with typed values, reject object-shaped input where a scalar is expected, and disable server-side JavaScript evaluation.',
        check: 'Verify that login and search endpoints reject object parameters such as $ne, $gt, and $where, and that database JavaScript is disabled.',
        source: owasp + 'Query_Parameterization_Cheat_Sheet.html',
        label: 'OWASP query parameterization',
    },
    'graphql-security-cheatsheet': {
        control: 'Disable introspection and GraphQL Playground in production, enforce field-level authorization, limit query depth and cost, and disable batching for sensitive mutations.',
        check: 'Verify that introspection is rejected, deep or aliased queries are limited, and a lower-privileged token cannot read or mutate protected fields.',
        source: 'https://cheatsheetseries.owasp.org/cheatsheets/GraphQL_Cheat_Sheet.html',
        label: 'OWASP GraphQL security',
    },
    'ldap-injection-cheatsheet': {
        control: 'Escape LDAP filter metacharacters before interpolation and use parameterized directory APIs with a least-privileged bind account.',
        check: 'Verify that usernames containing *, (, ), \\, and NUL are handled as literal text and cannot broaden the filter.',
        source: owasp + 'LDAP_Injection_Prevention_Cheat_Sheet.html',
        label: 'OWASP LDAP injection prevention',
    },
    'xpath-injection-cheatsheet': {
        control: 'Avoid string-built XPath. Use parameterized XPath APIs and validate or reject quotes and boolean operators in user input.',
        check: 'Verify that inputs containing single or double quotes are treated as data and cannot change which node is selected.',
        source: 'https://cwe.mitre.org/data/definitions/643.html',
        label: 'MITRE XPath injection mitigations',
    },
    'deserialization-cheatsheet': {
        control: 'Avoid native serialization for untrusted data, prefer signed and schema-validated formats, and restrict deserialization classes and endpoints.',
        check: 'Verify that tampered cookies, hidden fields, and queue messages are rejected and that deserialization libraries are patched and allowlisted.',
        source: owasp + 'Deserialization_Cheat_Sheet.html',
        label: 'OWASP deserialization prevention',
    },
    'prototype-pollution-cheatsheet': {
        control: 'Reject __proto__, constructor, and prototype keys during recursive merge, use null-prototype objects, and pin libraries with known fixes.',
        check: 'Verify that crafted JSON and query parameters cannot set properties on Object.prototype and that payloads reach no unsafe sink.',
        source: 'https://cheatsheetseries.owasp.org/cheatsheets/Prototype_Pollution_Prevention_Cheat_Sheet.html',
        label: 'OWASP prototype pollution prevention',
    },
};
