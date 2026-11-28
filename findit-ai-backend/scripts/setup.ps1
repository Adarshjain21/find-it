# One-shot developer setup for Windows PowerShell. Idempotent.
param()

$ErrorActionPreference = 'Stop'
Set-Location "$PSScriptRoot\.."

Write-Host "==> Checking Node"
node --version

Write-Host "==> Ensuring .env files exist"
if (-not (Test-Path ".env")) { Copy-Item ".env.example" ".env" }
if (-not (Test-Path "ai-service\.env")) { Copy-Item "ai-service\.env.example" "ai-service\.env" }

Write-Host "==> Starting infrastructure"
docker compose up -d postgres redis

Write-Host "==> Waiting for Postgres"
$deadline = (Get-Date).AddMinutes(2)
do {
    Start-Sleep -Seconds 1
    $ready = $false
    try {
        docker compose exec -T postgres pg_isready -U findit 2>&1 | Out-Null
        if ($LASTEXITCODE -eq 0) { $ready = $true }
    } catch {}
} until ($ready -or (Get-Date) -gt $deadline)
if (-not $ready) { throw "Postgres did not become ready in time" }
Write-Host "Postgres is ready."

Write-Host "==> Installing Node dependencies"
if (Get-Command pnpm -ErrorAction SilentlyContinue) {
    pnpm install
} else {
    npm install
}

Write-Host "==> Generating Prisma client"
npx prisma generate

Write-Host "==> Applying migrations"
npx prisma migrate deploy

Write-Host "==> Seeding demo data"
npm run prisma:seed

Write-Host ""
Write-Host "Setup complete. Start the API with:  npm run start:dev"
Write-Host "Start the AI service (separate terminal):"
Write-Host "  cd ai-service"
Write-Host "  python -m venv .venv ; .\.venv\Scripts\Activate.ps1"
Write-Host "  pip install -r requirements.txt"
Write-Host "  uvicorn app.main:app --reload"
