#!/usr/bin/env pwsh

Write-Host "Starting MapsGuide Development Environment..." -ForegroundColor Cyan

$projectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path

# Setup backend
Write-Host "`nSetting up Node.js backend..." -ForegroundColor Yellow
$backendPath = "$projectRoot/backend"
cd $backendPath

# Install dependencies
if (-not (Test-Path "$backendPath/node_modules")) {
    Write-Host "Installing backend dependencies..." -ForegroundColor Yellow
    npm install
}

# Start backend server
Write-Host "Starting backend server on port 3001..." -ForegroundColor Green
$backendProcess = Start-Process -FilePath "node" -ArgumentList "server.js" -WorkingDirectory $backendPath -PassThru

# Wait for backend to start
Start-Sleep -Seconds 2

# Setup frontend
Write-Host "`nSetting up React frontend..." -ForegroundColor Yellow
$frontendPath = "$projectRoot/frontend"
cd $frontendPath

# Check if node_modules exists
if (-not (Test-Path "$frontendPath/node_modules")) {
    Write-Host "Installing frontend dependencies..." -ForegroundColor Yellow
    npm install
}

# Start frontend dev server
Write-Host "Starting frontend dev server on port 3000..." -ForegroundColor Green
$frontendProcess = Start-Process -FilePath "npm" -ArgumentList "run", "dev" -WorkingDirectory $frontendPath -PassThru

Write-Host "`nMapsGuide is running!" -ForegroundColor Green
Write-Host "Frontend: http://localhost:3000" -ForegroundColor Cyan
Write-Host "Backend:  http://localhost:3001" -ForegroundColor Cyan
Write-Host "`nPress Ctrl+C to stop all services" -ForegroundColor Yellow

# Wait for backend
$backendProcess.WaitForExit()

# Cleanup on exit
Write-Host "`nShutting down..." -ForegroundColor Yellow
if ($frontendProcess) {
    $frontendProcess | Stop-Process -Force -ErrorAction SilentlyContinue
}
