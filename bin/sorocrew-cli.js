#!/usr/bin/env node

const { execSync, spawn, spawnSync } = require('child_process');
const fs = require('fs');
const http = require('http');
const path = require('path');

const pkg = require(path.resolve(__dirname, '..', 'package.json'));
const COMPOSE_FILE = path.resolve(__dirname, '..', 'docker-compose.yml');
const DEFAULT_HEALTH_URL = process.env.SOROCREW_HEALTH_URL || 'http://localhost:8000/health';
const DEFAULT_FRIENDBOT_URL =
  process.env.SOROCREW_FRIENDBOT_URL || 'http://localhost:8000/friendbot';
const STELLAR_PUBKEY_REGEX = /^G[A-Z2-7]{55}$/;

const args = process.argv.slice(2);
const command = args[0] || 'help';

function isDockerAvailable() {
  try {
    execSync('docker --version', { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

function getComposeCommand() {
  const v2 = spawnSync('docker', ['compose', 'version'], { stdio: 'ignore' });
  if (v2.status === 0) {
    return { bin: 'docker', prefix: ['compose', '-f', COMPOSE_FILE] };
  }
  const v1 = spawnSync('docker-compose', ['--version'], { stdio: 'ignore' });
  if (v1.status === 0) {
    return { bin: 'docker-compose', prefix: ['-f', COMPOSE_FILE] };
  }
  return null;
}

function printDockerMissingNotice() {
  console.log('Error: Docker is not installed or not available in your PATH.');
  console.log('Install Docker from https://docs.docker.com/get-docker/ to run a local standalone node.');
  console.log('Note: SoroCrew Studio can also connect directly to Testnet & Futurenet without Docker.\n');
}

function printEndpoints() {
  console.log('\nLocal Soroban Standalone Network is READY.');
  console.log('--------------------------------------------------------');
  console.log('  Horizon REST Endpoint: http://localhost:8000');
  console.log('  Soroban RPC Endpoint:  http://localhost:8000/soroban/rpc');
  console.log('  Friendbot Faucet:      http://localhost:8000/friendbot');
  console.log("  Network Passphrase:    'Standalone Network ; February 2017'");
  console.log('--------------------------------------------------------');
}

function printHelp() {
  console.log(`[SoroCrew CLI v${pkg.version}] — Local Soroban Orchestrator\n`);
  console.log('Usage:');
  console.log('  sorocrew start [--no-wait]   Start local standalone Stellar/Soroban Docker container');
  console.log('  sorocrew stop                Stop and remove the local standalone Docker container');
  console.log('  sorocrew status              Check local standalone node health');
  console.log('  sorocrew fund <publicKey>    Fund a test account on local network via Friendbot');
  console.log('  sorocrew logs [-f|--follow]  View Docker logs for the local standalone node');
  console.log('  sorocrew help                Show this help message');
  console.log('  sorocrew --version           Print CLI version');
}

function httpGet(url, timeoutMs = 4000) {
  return new Promise((resolve, reject) => {
    const req = http.get(url, { timeout: timeoutMs }, (res) => {
      let body = '';
      res.setEncoding('utf8');
      res.on('data', (chunk) => {
        body += chunk;
      });
      res.on('end', () => {
        resolve({ statusCode: res.statusCode || 0, body });
      });
    });

    req.on('timeout', () => {
      req.destroy(new Error(`Request timed out after ${timeoutMs}ms`));
    });
    req.on('error', reject);
  });
}

async function waitForHealth(maxAttempts = 60, intervalMs = 2000) {
  process.stdout.write(`Waiting for local Horizon & Soroban RPC healthcheck at ${DEFAULT_HEALTH_URL} `);
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const res = await httpGet(DEFAULT_HEALTH_URL, 2000);
      if (res.statusCode === 200) {
        process.stdout.write('\n');
        return true;
      }
    } catch {
      // Container still booting
    }
    process.stdout.write('.');
    await new Promise((resolve) => setTimeout(resolve, intervalMs));
  }
  process.stdout.write('\n');
  return false;
}

function ensureDockerAndCompose() {
  if (!isDockerAvailable()) {
    printDockerMissingNotice();
    process.exit(1);
  }
  if (!fs.existsSync(COMPOSE_FILE)) {
    console.error(`Error: docker-compose.yml not found at ${COMPOSE_FILE}`);
    process.exit(1);
  }
  const compose = getComposeCommand();
  if (!compose) {
    console.error('Error: Docker Compose was not found. Install Docker Compose v2 (`docker compose`).');
    process.exit(1);
  }
  return compose;
}

async function handleStart() {
  console.log(`[SoroCrew CLI v${pkg.version}] — Local Soroban Orchestrator\n`);
  const compose = ensureDockerAndCompose();
  const noWait = args.includes('--no-wait');

  console.log('[SoroCrew] Starting Local Standalone Soroban Docker Container...');
  const result = spawnSync(compose.bin, [...compose.prefix, 'up', '-d'], {
    stdio: 'inherit',
  });
  if (result.status !== 0) {
    process.exit(result.status || 1);
  }

  if (noWait) {
    console.log('Container started (--no-wait enabled). Run "sorocrew status" to verify health.');
    return;
  }

  const healthy = await waitForHealth();
  if (!healthy) {
    console.error(
      'Timed out waiting for local Soroban node healthcheck. Run "sorocrew logs" to inspect container output.'
    );
    process.exit(1);
  }
  printEndpoints();
}

function handleStop() {
  console.log(`[SoroCrew CLI v${pkg.version}] — Local Soroban Orchestrator\n`);
  const compose = ensureDockerAndCompose();

  console.log('[SoroCrew] Stopping Local Standalone Soroban Docker Container...');
  const result = spawnSync(compose.bin, [...compose.prefix, 'down'], {
    stdio: 'inherit',
  });
  process.exit(result.status || 0);
}

function handleLogs() {
  const compose = ensureDockerAndCompose();
  const follow = args.includes('-f') || args.includes('--follow');
  const logArgs = [...compose.prefix, 'logs', '--tail=100'];
  if (follow) logArgs.push('-f');

  const child = spawn(compose.bin, logArgs, { stdio: 'inherit' });
  child.on('exit', (code) => process.exit(code || 0));
}

async function handleStatus() {
  console.log(`[SoroCrew CLI v${pkg.version}] — Local Soroban Orchestrator\n`);
  if (!isDockerAvailable()) {
    printDockerMissingNotice();
  }

  try {
    const res = await httpGet(DEFAULT_HEALTH_URL, 3000);
    if (res.statusCode === 200) {
      console.log('Local Standalone Docker Instance is RUNNING on port 8000.');
      console.log('Horizon:   http://localhost:8000');
      console.log('RPC:       http://localhost:8000/soroban/rpc');
      console.log('Friendbot: http://localhost:8000/friendbot');
    } else {
      console.log(`Docker Instance returned HTTP status ${res.statusCode}.`);
    }
  } catch {
    console.log(
      'Local Standalone Docker Instance is OFF. Run "npx @sorocrew/quickstart start" (or "npm start") to launch when Docker is installed.'
    );
  }
}

async function handleFund() {
  console.log(`[SoroCrew CLI v${pkg.version}] — Local Soroban Orchestrator\n`);
  const pubKey = args[1];
  if (!pubKey) {
    console.error('Error: Please provide a public key. Example: sorocrew fund GAAA...');
    process.exit(1);
  }
  if (!STELLAR_PUBKEY_REGEX.test(pubKey)) {
    console.error(
      `Error: "${pubKey}" is not a valid Stellar public key (expected 56-character StrKey starting with "G").`
    );
    process.exit(1);
  }

  console.log(`Funding ${pubKey} via Friendbot...`);
  try {
    const res = await httpGet(
      `${DEFAULT_FRIENDBOT_URL}?addr=${encodeURIComponent(pubKey)}`,
      15000
    );
    if (res.statusCode === 200) {
      console.log('Successfully funded test account with 10,000 test XLM.');
    } else {
      console.error(`Friendbot error (HTTP ${res.statusCode}): ${res.body || 'Unknown error'}`);
      process.exit(1);
    }
  } catch (err) {
    console.error(
      `Failed to connect to local Friendbot at ${DEFAULT_FRIENDBOT_URL}: ${err.message}`
    );
    console.error('Ensure the local standalone node is running via "sorocrew start".');
    process.exit(1);
  }
}

async function main() {
  switch (command) {
    case 'start':
      await handleStart();
      break;
    case 'stop':
      handleStop();
      break;
    case 'status':
      await handleStatus();
      break;
    case 'fund':
      await handleFund();
      break;
    case 'logs':
      handleLogs();
      break;
    case 'help':
    case '-h':
    case '--help':
      printHelp();
      break;
    case '-v':
    case '--version':
      console.log(`${pkg.name} v${pkg.version}`);
      break;
    default:
      console.error(`Unknown command: "${command}"\n`);
      printHelp();
      process.exit(1);
  }
}

main().catch((err) => {
  console.error(`Unexpected CLI error: ${err.message || err}`);
  process.exit(1);
});
