#!/usr/bin/env pwsh
<#
.SYNOPSIS
MapsGuide Development Environment Launcher
.DESCRIPTION
Запускает backend и frontend серверы для локальной разработки
#>

Write-Host "╔════════════════════════════════════════════╗" -ForegroundColor Cyan
Write-Host "║   🗺️  MapsGuide Development Launcher       ║" -ForegroundColor Cyan
Write-Host "╚════════════════════════════════════════════╝" -ForegroundColor Cyan

$projectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path

# Проверка Node.js
Write-Host "`n📋 Проверка Node.js..." -ForegroundColor Yellow
$nodeVersion = node --version 2>$null
if ($null -eq $nodeVersion) {
    Write-Host "❌ Node.js не установлен!" -ForegroundColor Red
    Write-Host "📥 Скачайте Node.js с https://nodejs.org/" -ForegroundColor Yellow
    exit 1
}
Write-Host "✅ Node.js $nodeVersion найден" -ForegroundColor Green

# Setup backend
Write-Host "`n🔧 Настройка backend..." -ForegroundColor Yellow
$backendPath = "$projectRoot/backend"

if (-not (Test-Path "$backendPath/node_modules")) {
    Write-Host "📦 Установка зависимостей backend..." -ForegroundColor Cyan
    Set-Location $backendPath
    npm install
    if ($LASTEXITCODE -ne 0) {
        Write-Host "❌ Ошибка при установке backend зависимостей" -ForegroundColor Red
        exit 1
    }
}

Write-Host "✅ Backend готов" -ForegroundColor Green

# Setup frontend
Write-Host "`n🎨 Настройка frontend..." -ForegroundColor Yellow
$frontendPath = "$projectRoot/frontend"

if (-not (Test-Path "$frontendPath/node_modules")) {
    Write-Host "📦 Установка зависимостей frontend..." -ForegroundColor Cyan
    Set-Location $frontendPath
    npm install
    if ($LASTEXITCODE -ne 0) {
        Write-Host "❌ Ошибка при установке frontend зависимостей" -ForegroundColor Red
        exit 1
    }
}

Write-Host "✅ Frontend готов" -ForegroundColor Green

# Start services
Write-Host "`n🚀 Запуск сервисов..." -ForegroundColor Yellow

# Backend
Set-Location $backendPath
Write-Host "   ▶️  Backend на http://localhost:3001" -ForegroundColor Cyan
$backendProcess = Start-Process -FilePath "node" -ArgumentList "server.js" -WorkingDirectory $backendPath -PassThru

$backendReady = $false
for ($attempt = 0; $attempt -lt 20; $attempt++) {
    Start-Sleep -Milliseconds 250
    try {
        $health = Invoke-WebRequest -Uri "http://localhost:3001/health" -UseBasicParsing -TimeoutSec 2
        if ($health.StatusCode -eq 200) { $backendReady = $true; break }
    } catch { }
}
if (-not $backendReady) {
    Write-Host "❌ Backend не запустился. Проверьте порт 3001 и Node.js." -ForegroundColor Red
    if ($backendProcess) { Stop-Process -Id $backendProcess.Id -Force -ErrorAction SilentlyContinue }
    exit 1
}

# Frontend
Set-Location $frontendPath
Write-Host "   ▶️  Frontend на http://localhost:3000" -ForegroundColor Cyan
$frontendProcess = Start-Process -FilePath "npm.cmd" -ArgumentList "run", "dev" -WorkingDirectory $frontendPath -PassThru

Write-Host "`n╔════════════════════════════════════════════╗" -ForegroundColor Green
Write-Host "║  ✅ MapsGuide запущен и готов!            ║" -ForegroundColor Green
Write-Host "╚════════════════════════════════════════════╝" -ForegroundColor Green

Write-Host "`n🌐 Открой в браузере: http://localhost:3000/" -ForegroundColor Green
Write-Host "⏹️  Нажми Ctrl+C чтобы остановить сервисы" -ForegroundColor Yellow
Write-Host ""

# Wait for Ctrl+C
try {
    while ($true) {
        Start-Sleep -Seconds 1
    }
}
finally {
    Write-Host "`n🛑 Остановка сервисов..." -ForegroundColor Yellow
    if ($backendProcess) { Stop-Process -Id $backendProcess.Id -Force -ErrorAction SilentlyContinue }
    if ($frontendProcess) { Stop-Process -Id $frontendProcess.Id -Force -ErrorAction SilentlyContinue }
    Write-Host "✅ Сервисы остановлены" -ForegroundColor Green
}

