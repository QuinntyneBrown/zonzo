import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ManifestSecurityAuditor } from '../tools/manifest-audit.mjs';

const manifest = JSON.parse(readFileSync('dist/manifest.json', 'utf8'));
const auditor = new ManifestSecurityAuditor();

test('built extension passes the manifest audit', () => {
  assert.deepEqual(auditor.audit(manifest), { passed: true, violations: [] });
});

test('audit rejects extra privileges, injection and insecure CSP', () => {
  for (const patch of [
    { manifest_version: 2 }, { permissions: [...manifest.permissions, 'tabs'] },
    { host_permissions: ['<all_urls>'] }, { optional_host_permissions: ['https://*/*'] },
    { content_scripts: [{ matches: ['<all_urls>'] }] }, { content_security_policy: undefined },
    ...["'unsafe-eval'", 'https://example.org', "'unsafe-inline'"].map(source => ({
      content_security_policy: {
        extension_pages: manifest.content_security_policy.extension_pages.replace('script-src', 'script-src ' + source)
      }
    }))
  ]) assert.equal(auditor.audit({ ...manifest, ...patch }).passed, false);
});
