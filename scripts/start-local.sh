#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
COMPOSE_FILE="${SCRIPT_DIR}/../docker-compose.yml"

echo "[SoroCrew] Checking Docker installation..."

if ! command -v docker &> /dev/null; then
    echo "Error: 'docker' command was not found in your PATH."
    echo ""
    echo "Note: Docker is required to run a local Soroban Standalone node."
    echo "   - Install Docker: https://docs.docker.com/get-docker/"
    echo "   - Or use SoroCrew Studio directly with Stellar Testnet / Futurenet (no Docker required)."
    exit 1
fi

echo "[SoroCrew] Starting Local Standalone Soroban Docker Container..."
docker compose -f "${COMPOSE_FILE}" up -d

echo "Waiting for local Horizon & Soroban RPC healthcheck at http://localhost:8000 ..."
MAX_ATTEMPTS=60
ATTEMPT=0
until curl -sf http://localhost:8000/health > /dev/null; do
  ATTEMPT=$((ATTEMPT + 1))
  if [ "${ATTEMPT}" -ge "${MAX_ATTEMPTS}" ]; then
    echo ""
    echo "Error: Timed out waiting for http://localhost:8000/health after ${MAX_ATTEMPTS} attempts."
    exit 1
  fi
  sleep 2
  echo -n "."
done

echo ""
echo "Local Soroban Standalone Network is READY."
echo "--------------------------------------------------------"
echo "  Horizon REST Endpoint: http://localhost:8000"
echo "  Soroban RPC Endpoint:  http://localhost:8000/soroban/rpc"
echo "  Friendbot Faucet:      http://localhost:8000/friendbot"
echo "  Network Passphrase:    'Standalone Network ; February 2017'"
echo "--------------------------------------------------------"
