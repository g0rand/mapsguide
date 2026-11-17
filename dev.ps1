#!/usr/bin/env pwsh

Write-Host "Starting MapsGuide Development Environment..." -ForegroundColor Cyan

$projectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path

# Setup environment
$env:PATH = "$env:USERPROFILE\.cargo\bin;$env:USERPROFILE\.rustup\toolchains\stable-x86_64-pc-windows-gnu\lib\rustlib\x86_64-pc-windows-gnu\bin\self-contained;C:\Program Files\Docker\Docker\resources\bin;$env:PATH"
$env:DATABASE_URL = "postgresql://postgres:postgres@localhost:5432/mapsguide"

# Start Docker containers
Write-Host "`nStarting Docker containers..." -ForegroundColor Yellow
docker-compose -f "$projectRoot/docker-compose.yml" up -d

if ($LASTEXITCODE -ne 0) {
    Write-Host "Failed to start Docker containers" -ForegroundColor Red
    exit 1
}

# Wait for PostgreSQL to be ready
Write-Host "Waiting for PostgreSQL to be ready..." -ForegroundColor Yellow
$maxRetries = 30
$retries = 0
while ($retries -lt $maxRetries) {
    $result = docker-compose -f "$projectRoot/docker-compose.yml" ps mapsguide-db 2>&1
    if ($result -match "healthy|running") {
        Write-Host "PostgreSQL is ready!" -ForegroundColor Green
        break
    }
    Start-Sleep -Seconds 1
    $retries++
    Write-Host "." -NoNewline
}

# Setup backend
Write-Host "`n`nSetting up Rust backend..." -ForegroundColor Yellow
$backendPath = "$projectRoot/backend"
cd $backendPath

# Run migrations
Write-Host "Running migrations..." -ForegroundColor Yellow
& cargo sqlx database create 2>$null
& cargo sqlx migrate run

# Start backend server
Write-Host "Starting backend server on port 3001..." -ForegroundColor Green
$backendProcess = Start-Process -FilePath "cargo" -ArgumentList "run" -WorkingDirectory $backendPath -PassThru

# Small delay to let backend start
Start-Sleep -Seconds 3

# Setup frontend
Write-Host "`nSetting up React frontend..." -ForegroundColor Yellow
$frontendPath = "$projectRoot/frontend"
cd $frontendPath

# Check if node_modules exists
if (-not (Test-Path "$frontendPath/node_modules")) {
    Write-Host "Installing npm dependencies..." -ForegroundColor Yellow
    npm install
}

# Start frontend dev server
Write-Host "Starting frontend dev server on port 3000..." -ForegroundColor Green
$frontendProcess = Start-Process -FilePath "npm" -ArgumentList "run", "dev" -WorkingDirectory $frontendPath -PassThru

Write-Host "`nMapsGuide is running!" -ForegroundColor Green
Write-Host "Frontend: http://localhost:3000" -ForegroundColor Cyan
Write-Host "Backend:  http://localhost:3001" -ForegroundColor Cyan
Write-Host "Database: localhost:5432" -ForegroundColor Cyan
Write-Host "`nPress Ctrl+C to stop all services" -ForegroundColor Yellow

# Wait for backend
$backendProcess.WaitForExit()

# Cleanup on exit
Write-Host "`nShutting down..." -ForegroundColor Yellow
if ($frontendProcess) {
    $frontendProcess | Stop-Process -Force -ErrorAction SilentlyContinue
}
docker-compose -f "$projectRoot/docker-compose.yml" down
