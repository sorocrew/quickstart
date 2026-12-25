# @sorocrew/quickstart

[![npm version](https://img.shields.io/npm/v/@sorocrew/quickstart.svg?color=2563EB)](https://www.npmjs.com/package/@sorocrew/quickstart)
[![License: MIT](https://img.shields.io/badge/License-MIT-black.svg)](https://opensource.org/licenses/MIT)

![SoroCrew Logo](./crew-logo-white.svg)

> **Local Soroban Standalone Docker Orchestrator & CLI Tooling** for SoroCrew Studio testing.

This repository provides automated Docker Compose orchestration and a cross-platform CLI to launch, inspect, fund accounts on, and stop a local standalone Stellar & Soroban network container (`stellar/quickstart:testing`) with Horizon REST and Soroban RPC endpoints on port 8000.

---

## Quick Start

### 1. Launch Local Docker Instance

```bash
npx @sorocrew/quickstart start
# or inside this repo:
npm start
```

### 2. Check Node Health

```bash
npx @sorocrew/quickstart status
```

### 3. Fund a Test Account via Friendbot

```bash
npx @sorocrew/quickstart fund GDGJJBHLYA4FRD5LHKYUTGKDHG6PG666ZP4YKMGB54XEAVWA3NGJWC5D
```

### 4. View Container Logs or Stop the Node

```bash
npx @sorocrew/quickstart logs --follow
npx @sorocrew/quickstart stop
```

---

## CLI Commands

| Command | Description |
| :--- | :--- |
| `sorocrew start [--no-wait]` | Starts the local `stellar/quickstart:testing` container and waits for `/health`. |
| `sorocrew stop` | Stops and removes the local standalone container. |
| `sorocrew status` | Checks Docker availability and local node health on port `8000`. |
| `sorocrew fund <publicKey>` | Validates the Stellar StrKey and funds it with 10,000 test XLM via local Friendbot. |
| `sorocrew logs [-f\|--follow]` | Prints or streams logs from the standalone Docker container. |
| `sorocrew --version` | Prints the installed CLI version. |

---

## Endpoints Overview

| Service | Local URL |
| :--- | :--- |
| **Horizon REST** | `http://localhost:8000` |
| **Soroban RPC** | `http://localhost:8000/soroban/rpc` |
| **Friendbot Faucet** | `http://localhost:8000/friendbot` |
| **Passphrase** | `Standalone Network ; February 2017` |

---

## Community & Support

* **Telegram Community:** [https://t.me/sorocrew](https://t.me/sorocrew)
* **GitHub Organization:** [https://github.com/sorocrew](https://github.com/sorocrew)

---

## Contributing

All pull requests should target the `dev` branch. See [CONTRIBUTING.md](./CONTRIBUTING.md) for full guidelines and [DEVELOPMENT.md](./DEVELOPMENT.md) for local setup.

---

## License

MIT © [SoroCrew](https://github.com/sorocrew)
