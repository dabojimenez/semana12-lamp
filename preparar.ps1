# preparar.ps1 - Inicializacion automatizada (Etapa 1)
# Requisitos: Docker Desktop con Compose v2

$ErrorActionPreference = 'Stop'

Write-Host "==> Verificando Docker..." -ForegroundColor Cyan
docker --version
docker compose version

if (-not (Test-Path ".env")) {
  if (Test-Path ".env.example") {
    Copy-Item ".env.example" ".env"
    Write-Host "==> .env creado desde .env.example" -ForegroundColor Yellow
  }
}

if (-not (Test-Path "backend/.env")) {
  if (Test-Path "backend/.env.example") {
    Copy-Item "backend/.env.example" "backend/.env"
    Write-Host "==> backend/.env creado desde backend/.env.example" -ForegroundColor Yellow
  }
}

Write-Host "==> Levantando contenedores..." -ForegroundColor Cyan
docker compose up -d --build

Write-Host "==> Generando APP_KEY (si falta)..." -ForegroundColor Cyan
docker compose exec -T backend php artisan key:generate --force --no-interaction

Write-Host "==> Ejecutando migraciones y seeders..." -ForegroundColor Cyan
docker compose exec -T backend php artisan migrate --force --seed

Write-Host ""
Write-Host "Listo." -ForegroundColor Green
Write-Host "  API:      http://localhost:8000" -ForegroundColor Green
Write-Host "  Frontend: http://localhost:5173" -ForegroundColor Green
Write-Host "  Health:   http://localhost:8000/api/health" -ForegroundColor Green
