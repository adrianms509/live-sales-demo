# Quick Build Status Check Script
$ErrorActionPreference = "Continue"

$RESOURCE_GROUP = "hornbach-realtime-rg"
$APP_NAME = "hornbach-sales-dashboard"
$REGISTRY_NAME = "hornbachregistry"

Write-Host "🔍 Checking deployment status..." -ForegroundColor Cyan
Write-Host ""

# Check latest ACR build
Write-Host "1️⃣ Latest Container Registry Build:" -ForegroundColor Yellow
$latestBuild = az acr task list-runs --registry $REGISTRY_NAME --top 1 --output json | ConvertFrom-Json
if ($latestBuild) {
    $build = $latestBuild[0]
    Write-Host "   Status: $($build.status)" -ForegroundColor $(if ($build.status -eq "Succeeded") { "Green" } else { "Yellow" })
    Write-Host "   Started: $($build.startTime)"
    Write-Host "   Finished: $($build.finishTime)"
    Write-Host "   Run ID: $($build.runId)"
} else {
    Write-Host "   No builds found" -ForegroundColor Red
}

Write-Host ""

# Check latest revision
Write-Host "2️⃣ Latest Container App Revision:" -ForegroundColor Yellow
$revisions = az containerapp revision list --name $APP_NAME --resource-group $RESOURCE_GROUP --output json | ConvertFrom-Json
if ($revisions -and $revisions.Count -gt 0) {
    $latest = $revisions[0]
    Write-Host "   Name: $($latest.name)" -ForegroundColor Cyan
    Write-Host "   Created: $($latest.properties.createdTime)"
    Write-Host "   Active: $($latest.properties.active)"
    Write-Host "   Health: $($latest.properties.healthState)" -ForegroundColor $(if ($latest.properties.healthState -eq "Healthy") { "Green" } else { "Red" })
    Write-Host "   Replicas: $($latest.properties.replicas)"
} else {
    Write-Host "   No revisions found" -ForegroundColor Red
}

Write-Host ""

# Check app URL
Write-Host "3️⃣ Application URL:" -ForegroundColor Yellow
$appUrl = az containerapp show --name $APP_NAME --resource-group $RESOURCE_GROUP --query "properties.configuration.ingress.fqdn" -o tsv
if ($appUrl) {
    Write-Host "   https://$appUrl" -ForegroundColor Green
} else {
    Write-Host "   Not available" -ForegroundColor Red
}

Write-Host ""
Write-Host "Tip: If build is still running, wait 2-5 minutes for it to complete" -ForegroundColor Yellow
Write-Host ""
