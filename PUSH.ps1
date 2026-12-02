#!/usr/bin/env pwsh
<#
.SYNOPSIS
Push all changes to GitHub and trigger deployment
#>

Write-Host "╔═══════════════════════════════════════════╗" -ForegroundColor Cyan
Write-Host "║  📤 Pushing to GitHub & Deploying...    ║" -ForegroundColor Cyan
Write-Host "╚═══════════════════════════════════════════╝" -ForegroundColor Cyan

# Stage all changes
Write-Host "`n📦 Staging files..." -ForegroundColor Yellow
git add -A

# Show what will be committed
Write-Host "`n📋 Files to commit:" -ForegroundColor Cyan
git diff --cached --name-only | ForEach-Object { Write-Host "   + $_" -ForegroundColor Green }

# Commit
Write-Host "`n💾 Creating commit..." -ForegroundColor Yellow
git commit -m "deploy: prepare for production deployment

- Production frontend build included
- Render.yaml configuration ready
- GitHub Actions workflow configured
- Ready for Render.com deployment"

# Push to g0rand/main
Write-Host "`n🚀 Pushing to GitHub..." -ForegroundColor Green
git push g0rand main

Write-Host "`n✅ Success! Code is on GitHub" -ForegroundColor Green
Write-Host "`n📍 Repository: https://github.com/g0rand/mapsguide" -ForegroundColor Cyan
Write-Host "🌐 Deploy button is in README" -ForegroundColor Cyan

Write-Host "`n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor Green
Write-Host "NEXT STEPS:" -ForegroundColor Green
Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor Green
Write-Host ""
Write-Host "1. Open: https://github.com/g0rand/mapsguide" -ForegroundColor Yellow
Write-Host "2. Find 'Deploy to Render' button in README" -ForegroundColor Yellow
Write-Host "3. Click the button!" -ForegroundColor Yellow
Write-Host ""
Write-Host "✨ Your app will be live in 2-3 minutes!" -ForegroundColor Green
