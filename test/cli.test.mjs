import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const cliPath = path.join(rootDir, 'bin', 'sorocrew-cli.js');
const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'));

test('help command prints all supported CLI commands', () => {
  const output = execFileSync(process.execPath, [cliPath, '--help'], { encoding: 'utf8' });
  assert.match(output, /sorocrew start/);
  assert.match(output, /sorocrew stop/);
  assert.match(output, /sorocrew status/);
  assert.match(output, /sorocrew fund/);
  assert.match(output, /sorocrew logs/);
});

test('--version matches package.json version', () => {
  const output = execFileSync(process.execPath, [cliPath, '--version'], { encoding: 'utf8' }).trim();
  assert.equal(output, `${pkg.name} v${pkg.version}`);
});

test('status command completes cleanly even when standalone node is offline', () => {
  const result = spawnSync(process.execPath, [cliPath, 'status'], {
    encoding: 'utf8',
    env: {
      ...process.env,
      SOROCREW_HEALTH_URL: 'http://127.0.0.1:1/health',
    },
  });
  assert.equal(result.status, 0);
  assert.match(result.stdout, /Local Standalone Docker Instance is OFF/);
});

test('fund command rejects missing or malformed Stellar public keys', () => {
  const missing = spawnSync(process.execPath, [cliPath, 'fund'], { encoding: 'utf8' });
  assert.equal(missing.status, 1);
  assert.match(missing.stderr, /provide a public key/i);

  const malformed = spawnSync(process.execPath, [cliPath, 'fund', 'NOT_A_KEY'], {
    encoding: 'utf8',
  });
  assert.equal(malformed.status, 1);
  assert.match(malformed.stderr, /not a valid Stellar public key/i);
});

test('unknown command exits with status 1', () => {
  const result = spawnSync(process.execPath, [cliPath, 'nonexistent'], { encoding: 'utf8' });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Unknown command/);
});

test('docker-compose.yml is present in package root for npx usage', () => {
  assert.equal(fs.existsSync(path.join(rootDir, 'docker-compose.yml')), true);
});
