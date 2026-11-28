#!/usr/bin/env bash
# One-shot developer setup. Idempotent.
set -euo pipefail

cd "$(dirname "$0")/.."

echo "==> Checking Node"
node --version

echo "==> Ensuring .env files exist"
[ -f .env ] || cp .env.example .env
[ -f ai-service/.env ] || cp ai-service/.env.example ai-service/.env

echo "==> Starting infrastructure"
docker compose up -d postgres redis

echo "==> Waiting for Postgres"
until docker compose exec -T postgres pg_isready -U "${POSTGRES_USER:-findit}" >/dev/null 2>&1; do
  sleep 1
done
echo "Postgres is ready."

echo "==> Installing Node dependencies"
if command -v pnpm >/dev/null 2>&1; then
  pnpm install
else
  npm install
fi

echo "==> Generating Prisma client"
npx prisma generate

echo "==> Applying migrations"
npx prisma migrate deploy

echo "==> Seeding demo data"
npm run prisma:seed

echo
echo "Setup complete. Start the API with:  npm run start:dev"
echo "Start the AI service (separately):"
echo "  cd ai-service && python -m venv .venv && source .venv/bin/activate && pip install -r requirements.txt && uvicorn app.main:app --reload"
