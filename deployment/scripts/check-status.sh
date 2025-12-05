#!/bin/bash
# Quick status check for Container App

RESOURCE_GROUP="hornbach-realtime-rg"
APP_NAME="hornbach-sales-dashboard"

echo "🔍 Container App Status Check"
echo "================================"
echo ""

# Check app URL
echo "1️⃣ Getting App URL..."
APP_URL=$(az containerapp show --name $APP_NAME --resource-group $RESOURCE_GROUP --query "properties.configuration.ingress.fqdn" -o tsv 2>/dev/null)
if [ -n "$APP_URL" ]; then
    echo "   ✅ URL: https://$APP_URL"
else
    echo "   ❌ No URL found - app may not exist"
    exit 1
fi

echo ""
echo "2️⃣ Checking Health..."
HEALTH=$(az containerapp revision list --name $APP_NAME --resource-group $RESOURCE_GROUP --query "[0].properties.healthState" -o tsv 2>/dev/null)
if [ "$HEALTH" = "Healthy" ]; then
    echo "   ✅ Health: $HEALTH"
else
    echo "   ❌ Health: $HEALTH"
fi

echo ""
echo "3️⃣ Checking Replicas..."
REPLICAS=$(az containerapp revision list --name $APP_NAME --resource-group $RESOURCE_GROUP --query "[0].properties.replicas" -o tsv 2>/dev/null)
echo "   Replicas: $REPLICAS"

echo ""
echo "4️⃣ Testing Health Endpoint..."
HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" "https://$APP_URL/health" 2>/dev/null)
if [ "$HTTP_CODE" = "200" ]; then
    echo "   ✅ Health endpoint responding: $HTTP_CODE"
else
    echo "   ❌ Health endpoint not responding: $HTTP_CODE"
fi

echo ""
echo "5️⃣ Recent Logs (last 15 lines)..."
echo "   ================================"
az containerapp logs show --name $APP_NAME --resource-group $RESOURCE_GROUP --tail 15 --type console 2>/dev/null || echo "   No logs available"
echo "   ================================"

echo ""
echo "💡 To view live logs, run:"
echo "   az containerapp logs show --name $APP_NAME --resource-group $RESOURCE_GROUP --follow"
echo ""
