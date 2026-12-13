import { isDeepStrictEqual } from 'node:util';

export class ManifestSecurityAuditor {
  audit(manifest) {
    const violations = [];
    if (manifest.manifest_version !== 3) violations.push('Manifest V3 required');
    const expected = ['activeTab', 'scripting', 'sidePanel', 'storage'];
    if (!Array.isArray(manifest.permissions) ||
        !isDeepStrictEqual([...manifest.permissions].sort(), expected)) {
      violations.push('Unexpected permission set');
    }
    for (const key of ['host_permissions', 'optional_host_permissions', 'optional_permissions',
                       'content_scripts', 'externally_connectable']) {
      if (manifest[key] !== undefined) violations.push(`Unexpected ${key}`);
    }
    const policy = manifest.content_security_policy?.extension_pages;
    const directives = typeof policy === 'string' ? policy.split(';').map(d => d.trim()).filter(Boolean) : [];
    const allowed = ["default-src 'none'", "script-src 'self'", "style-src 'self'", "img-src 'self'", "font-src 'self'",
                     "connect-src 'none'", "object-src 'none'", "base-uri 'none'", "form-action 'none'"];
    if (!isDeepStrictEqual(directives.sort(), allowed.sort())) violations.push('Unexpected extension CSP');
    return { passed: violations.length === 0, violations };
  }
}
