#!/usr/bin/env bash
set -euo pipefail

echo "Deploying SahayAI production stack..."
docker compose -f infra/docker-compose.prod.yml --env-file .env up -d --build
echo "Waiting for core-service health..."
sleep 10
docker compose -f infra/docker-compose.prod.yml ps
echo "Deployment complete."
