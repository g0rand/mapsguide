#!/usr/bin/env pwsh

Write-Host "🚀 Starting MapsGuide Development Environment..." -ForegroundColor Cyan

$projectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path

# Start PostgreSQL with Docker Compose
Write-Host "`n📦 Starting PostgreSQL..." -ForegroundColor Yellow
docker-compose -f "$projectRoot/docker-compose.yml" up -d

# Wait for PostgreSQL to be ready
Write-Host "⏳ Waiting for PostgreSQL to be ready..." -ForegroundColor Yellow
Start-Sleep -Seconds 3

# Setup backend
Write-Host "`n🦀 Setting up Rust backend..." -ForegroundColor Yellow
$backendPath = "$projectRoot/backend"
cd $backendPath

# Run migrations
Write-Host "🔄 Running migrations..." -ForegroundColor Yellow
cargo sqlx database create 2>$null
cargo sqlx migrate run

# Start backend server in background
Write-Host "▶️  Starting backend server on port 3001..." -ForegroundColor Green
$backendProcess = Start-Process -FilePath "cargo" -ArgumentList "run" -WorkingDirectory $backendPath -NoNewWindow -PassThru

# Setup frontend
Write-Host "`n⚛️  Setting up React frontend..." -ForegroundColor Yellow
$frontendPath = "$projectRoot/frontend"
cd $frontendPath

# Check if node_modules exists
if (-not (Test-Path "$frontendPath/node_modules")) {
    Write-Host "📥 Installing npm dependencies..." -ForegroundColor Yellow
    npm install
}

# Start frontend dev server
Write-Host "▶️  Starting frontend dev server on port 3000..." -ForegroundColor Green
$frontendProcess = Start-Process -FilePath "npm" -ArgumentList "run", "dev" -WorkingDirectory $frontendPath -NoNewWindow -PassThru

Write-Host "`n✅ MapsGuide is running!" -ForegroundColor Green
Write-Host "🌐 Frontend: http://localhost:3000" -ForegroundColor Cyan
Write-Host "⚙️  Backend:  http://localhost:3001" -ForegroundColor Cyan
Write-Host "💾 Database: localhost:5432" -ForegroundColor Cyan
Write-Host "`n📝 Press Ctrl+C to stop all services" -ForegroundColor Yellow

# Wait for processes
$backendProcess.WaitForExit()
$frontendProcess.WaitForExit()

# Cleanup on exit
Write-Host "`n🛑 Shutting down..." -ForegroundColor Yellow
docker-compose -f "$projectRoot/docker-compose.yml" down
