# Container App Diagnostics Script
# Run this to diagnose why your container app isn't loading

$ErrorActionPreference = "Continue"

$RESOURCE_GROUP = "hornbach-realtime-rg"
$APP_NAME = "hornbach-sales-dashboard"

Write-Host "🔍 Diagnosing Container App: $APP_NAME" -ForegroundColor Cyan
Write-Host "=" * 60
Write-Host ""

# 1. Check if app exists
Write-Host "1️⃣ Checking if app exists..." -ForegroundColor Yellow
try {
    $appExists = az containerapp show --name $APP_NAME --resource-group $RESOURCE_GROUP --query "name" -o tsv 2>$null
    if ($appExists) {
        Write-Host "   ✅ App exists" -ForegroundColor Green
    } else {
        Write-Host "   ❌ App not found!" -ForegroundColor Red
        exit 1
    }
} catch {
    Write-Host "   ❌ Error checking app: $_" -ForegroundColor Red
    exit 1
}

# 2. Check provisioning state
Write-Host "2️⃣ Checking provisioning state..." -ForegroundColor Yellow
$provisioningState = az containerapp show --name $APP_NAME --resource-group $RESOURCE_GROUP --query "properties.provisioningState" -o tsv
Write-Host "   State: $provisioningState" -ForegroundColor $(if ($provisioningState -eq "Succeeded") { "Green" } else { "Red" })

# 3. Check running status
Write-Host "3️⃣ Checking running status..." -ForegroundColor Yellow
$runningStatus = az containerapp show --name $APP_NAME --resource-group $RESOURCE_GROUP --query "properties.runningStatus" -o tsv
Write-Host "   Status: $runningStatus" -ForegroundColor $(if ($runningStatus -eq "Running") { "Green" } else { "Red" })

# 4. Check revision health
Write-Host "4️⃣ Checking revision health..." -ForegroundColor Yellow
$revisionHealth = az containerapp revision list --name $APP_NAME --resource-group $RESOURCE_GROUP --query "[0].properties.healthState" -o tsv
Write-Host "   Health: $revisionHealth" -ForegroundColor $(if ($revisionHealth -eq "Healthy") { "Green" } else { "Red" })

# 5. Check replica count
Write-Host "5️⃣ Checking replica count..." -ForegroundColor Yellow
$replicas = az containerapp revision list --name $APP_NAME --resource-group $RESOURCE_GROUP --query "[0].properties.replicas" -o tsv
Write-Host "   Replicas: $replicas" -ForegroundColor $(if ([int]$replicas -gt 0) { "Green" } else { "Red" })

# 6. Get the app URL
Write-Host "6️⃣ Getting app URL..." -ForegroundColor Yellow
$appUrl = az containerapp show --name $APP_NAME --resource-group $RESOURCE_GROUP --query "properties.configuration.ingress.fqdn" -o tsv
if ($appUrl) {
    Write-Host "   URL: https://$appUrl" -ForegroundColor Green
    
    # Test if URL is accessible
    Write-Host "7️⃣ Testing URL accessibility..." -ForegroundColor Yellow
    try {
        $response = Invoke-WebRequest -Uri "https://$appUrl/health" -UseBasicParsing -TimeoutSec 10 -ErrorAction Stop
        Write-Host "   ✅ Health endpoint responding: $($response.StatusCode)" -ForegroundColor Green
    } catch {
        Write-Host "   ❌ Health endpoint not responding: $($_.Exception.Message)" -ForegroundColor Red
    }
} else {
    Write-Host "   ❌ No URL found!" -ForegroundColor Red
}

# 8. Check environment variables
Write-Host "8️⃣ Checking environment variables..." -ForegroundColor Yellow
$envVars = az containerapp show --name $APP_NAME --resource-group $RESOURCE_GROUP --query "properties.template.containers[0].env[].name" -o tsv
$requiredVars = @("AZURE_TENANT_ID", "AZURE_CLIENT_ID", "AZURE_CLIENT_SECRET", "VITE_FABRIC_ENDPOINT", "VITE_FABRIC_DATABASE", "PROXY_PORT", "AZURE_OPENAI_ENDPOINT", "AZURE_OPENAI_API_KEY", "AZURE_OPENAI_DEPLOYMENT_NAME")

foreach ($var in $requiredVars) {
    if ($envVars -contains $var) {
        Write-Host "   ✅ $var is set" -ForegroundColor Green
    } else {
        Write-Host "   ❌ $var is MISSING!" -ForegroundColor Red
    }
}

# 9. Check ingress configuration
Write-Host "9️⃣ Checking ingress configuration..." -ForegroundColor Yellow
$targetPort = az containerapp show --name $APP_NAME --resource-group $RESOURCE_GROUP --query "properties.configuration.ingress.targetPort" -o tsv
$external = az containerapp show --name $APP_NAME --resource-group $RESOURCE_GROUP --query "properties.configuration.ingress.external" -o tsv
Write-Host "   Target Port: $targetPort" -ForegroundColor $(if ($targetPort -eq "3001") { "Green" } else { "Red" })
Write-Host "   External: $external" -ForegroundColor $(if ($external -eq "True") { "Green" } else { "Red" })

# 10. Get recent logs
Write-Host "🔟 Fetching recent logs (last 20 lines)..." -ForegroundColor Yellow
Write-Host "   -------------------------------------------" -ForegroundColor Gray
az containerapp logs show --name $APP_NAME --resource-group $RESOURCE_GROUP --tail 20 --type console 2>$null
Write-Host "   -------------------------------------------" -ForegroundColor Gray

Write-Host ""
Write-Host "=" * 60
Write-Host "💡 Diagnosis complete!" -ForegroundColor Cyan
Write-Host ""
Write-Host "🔧 Common fixes:" -ForegroundColor Yellow
Write-Host "   1. If health is 'Unhealthy', check logs above for errors"
Write-Host "   2. If replicas = 0, container might be crashing - check environment variables"
Write-Host "   3. If URL not responding, check PROXY_PORT matches targetPort (should be 3001)"
Write-Host "   4. If authentication errors in logs, verify Azure credentials"
Write-Host "   5. If 'Configuration validation failed', check FABRIC_ENDPOINT and FABRIC_DATABASE"
Write-Host ""
Write-Host "📋 To view live logs, run:" -ForegroundColor Yellow
Write-Host "   az containerapp logs show --name $APP_NAME --resource-group $RESOURCE_GROUP --follow"
Write-Host ""
