#!/usr/bin/env bash
set -euo pipefail

if [ ! -f .env ]; then
  echo "ERROR: .env file not found. Copy .env.example to .env and configure production secrets first."
  exit 1
fi

echo "Validating production compose configuration..."
docker compose -f infra/docker-compose.prod.yml --env-file .env config -q

echo "Deploying SahayAI production stack..."
docker compose -f infra/docker-compose.prod.yml --env-file .env up -d --build

echo "Waiting for core-service health endpoint via Caddy/container..."
for i in $(seq 1 20); do
  if docker compose -f infra/docker-compose.prod.yml exec -T ai-service python -c "import urllib.request; urllib.request.urlopen('http://core-service:8080/api/health')" >/dev/null 2>&1; then
    echo "core-service is UP!"
    break
  fi
  sleep 3
done

docker compose -f infra/docker-compose.prod.yml ps
echo "Next step (if first deploy): docker compose -f infra/docker-compose.prod.yml exec -T ai-service python scripts/ingest_all.py"
echo "Deployment complete."
