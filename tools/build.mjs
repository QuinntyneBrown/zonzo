import { execFileSync } from 'node:child_process';
import { cpSync, readFileSync } from 'node:fs';
import { ManifestSecurityAuditor } from './manifest-audit.mjs';

const manifest = JSON.parse(readFileSync('extension/manifest.json', 'utf8'));
const report = new ManifestSecurityAuditor().audit(manifest);
if (!report.passed) throw Error(report.violations.join(', '));

execFileSync(process.execPath, ['node_modules/typescript/bin/tsc'], { stdio: 'inherit' });
cpSync('extension', 'dist', { recursive: true });
console.log('Zonzo built and manifest audited. Load dist/ in Chrome.');
