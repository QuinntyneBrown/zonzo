import { execFileSync } from 'node:child_process';
import { cpSync, readFileSync } from 'node:fs';
import { build } from 'esbuild';
import { ManifestSecurityAuditor } from './manifest-audit.mjs';

const manifest = JSON.parse(readFileSync('extension/manifest.json', 'utf8'));
const report = new ManifestSecurityAuditor().audit(manifest);
if (!report.passed) throw Error(report.violations.join(', '));

execFileSync(process.execPath, ['node_modules/typescript/bin/tsc'], { stdio: 'inherit' });
// Keep the checked modules available for unit tests. Load one local file per
// entry point in Chrome so opening a view never waits on a chain of imports.
await build({
  entryPoints: ['build/main.js', 'build/worker.js'],
  bundle: true, outdir: 'dist', format: 'esm', target: 'chrome116',
});
cpSync('extension', 'dist', { recursive: true });
console.log('Zonzo built and manifest audited. Load dist/ in Chrome.');
