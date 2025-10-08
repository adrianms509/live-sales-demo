# 🚀 Azure Container Apps Deployment Guide

This guide walks you through deploying the Hornbach Real-Time Sales Dashboard to Azure Container Apps.

## 📋 Prerequisites

Before you begin, ensure you have:

1. **Azure CLI** installed and configured
   - Install: https://docs.microsoft.com/en-us/cli/azure/install-azure-cli
   - Verify: Run `az --version`

2. **Azure Subscription** with appropriate permissions
   - Resource creation permissions
   - Container Registry access

3. **Docker** (optional - Azure Container Registry can build for you)
   - Only needed for local testing

4. **Your environment configuration** ready:
   - Azure Tenant ID
   - Azure Client ID and Secret (for Fabric access)
   - Microsoft Fabric endpoint and database
   - Azure OpenAI endpoint, API key, and deployment name

## 🎯 Deployment Steps

### Option 1: Automated Deployment (Recommended)

#### For Windows (PowerShell):

```powershell
# Make sure you're in the project directory
cd hornbach-real-time-s

# Login to Azure
az login

# Run the deployment script
.\deploy-azure.ps1
```

#### For Linux/Mac (Bash):

```bash
# Make sure you're in the project directory
cd hornbach-real-time-s

# Make the script executable
chmod +x deploy-azure.sh

# Login to Azure
az login

# Run the deployment script
./deploy-azure.sh
```

The script will:
1. ✅ Create a resource group
2. ✅ Create an Azure Container Registry
3. ✅ Build and push your Docker image
4. ✅ Create a Container Apps environment
5. ✅ Deploy your application
6. ✅ Configure environment variables
7. ✅ Provide you with the application URL

### Option 2: Manual Deployment

If you prefer manual control, follow these steps:

#### 1. Set Variables

```bash
RESOURCE_GROUP="hornbach-realtime-rg"
LOCATION="eastus"
ENVIRONMENT_NAME="hornbach-env"
APP_NAME="hornbach-sales-dashboard"
REGISTRY_NAME="hornbachregistry"
```

#### 2. Create Resource Group

```bash
az group create \
    --name $RESOURCE_GROUP \
    --location $LOCATION
```

#### 3. Create Container Registry

```bash
az acr create \
    --resource-group $RESOURCE_GROUP \
    --name $REGISTRY_NAME \
    --sku Basic \
    --admin-enabled true
```

#### 4. Build and Push Image

```bash
# Build using Azure Container Registry
az acr build \
    --registry $REGISTRY_NAME \
    --image hornbach-sales:latest \
    --file Dockerfile \
    .
```

#### 5. Create Container Apps Environment

```bash
az containerapp env create \
    --name $ENVIRONMENT_NAME \
    --resource-group $RESOURCE_GROUP \
    --location $LOCATION
```

#### 6. Deploy the Application

```bash
# Get ACR credentials
ACR_LOGIN_SERVER=$(az acr show --name $REGISTRY_NAME --query loginServer -o tsv)
ACR_USERNAME=$(az acr credential show --name $REGISTRY_NAME --query username -o tsv)
ACR_PASSWORD=$(az acr credential show --name $REGISTRY_NAME --query passwords[0].value -o tsv)

# Deploy container app
az containerapp create \
    --name $APP_NAME \
    --resource-group $RESOURCE_GROUP \
    --environment $ENVIRONMENT_NAME \
    --image $ACR_LOGIN_SERVER/hornbach-sales:latest \
    --registry-server $ACR_LOGIN_SERVER \
    --registry-username $ACR_USERNAME \
    --registry-password $ACR_PASSWORD \
    --target-port 3001 \
    --ingress external \
    --min-replicas 1 \
    --max-replicas 3 \
    --cpu 1.0 \
    --memory 2.0Gi \
    --env-vars \
        AZURE_TENANT_ID="your-tenant-id" \
        AZURE_CLIENT_ID="your-client-id" \
        AZURE_CLIENT_SECRET="your-client-secret" \
        VITE_FABRIC_ENDPOINT="your-fabric-endpoint" \
        VITE_FABRIC_DATABASE="HornbachPOS" \
        PROXY_PORT="3001" \
        AZURE_OPENAI_ENDPOINT="your-openai-endpoint" \
        AZURE_OPENAI_API_KEY="your-openai-key" \
        AZURE_OPENAI_DEPLOYMENT_NAME="gpt-4o" \
        AZURE_OPENAI_API_VERSION="2024-12-01-preview" \
        NODE_ENV="production"
```

#### 7. Get Application URL

```bash
az containerapp show \
    --name $APP_NAME \
    --resource-group $RESOURCE_GROUP \
    --query properties.configuration.ingress.fqdn -o tsv
```

## 🔄 Updating the Application

After making changes to your code, update the deployment:

### Windows (PowerShell):
```powershell
.\update-container-app.ps1
```

### Linux/Mac (Bash):
```bash
./update-container-app.sh
```

This will:
1. Build a new Docker image
2. Push it to Azure Container Registry
3. Update your Container App with the new image

## 🔍 Monitoring and Troubleshooting

### View Application Logs

```bash
az containerapp logs show \
    --name hornbach-sales-dashboard \
    --resource-group hornbach-realtime-rg \
    --follow
```

### View Application Metrics

```bash
az containerapp show \
    --name hornbach-sales-dashboard \
    --resource-group hornbach-realtime-rg \
    --query properties.configuration
```

### Check Application Health

```bash
# Get the app URL
APP_URL=$(az containerapp show \
    --name hornbach-sales-dashboard \
    --resource-group hornbach-realtime-rg \
    --query properties.configuration.ingress.fqdn -o tsv)

# Test health endpoint
curl https://$APP_URL/health
```

### Common Issues and Solutions

#### 1. Container App Won't Start

**Symptom**: App shows as "Provisioning" or "Failed"

**Solutions**:
- Check logs: `az containerapp logs show --name hornbach-sales-dashboard --resource-group hornbach-realtime-rg --follow`
- Verify environment variables are set correctly
- Ensure the container port (3001) matches the target-port configuration

#### 2. Authentication Errors

**Symptom**: 401 Unauthorized errors when accessing Fabric or OpenAI

**Solutions**:
- Verify `AZURE_CLIENT_SECRET` is set correctly
- Check that `AZURE_TENANT_ID` and `AZURE_CLIENT_ID` are correct
- Ensure the service principal has access to Microsoft Fabric
- Verify `AZURE_OPENAI_API_KEY` is valid

#### 3. CORS Errors

**Symptom**: Browser console shows CORS policy errors

**Solutions**:
- Check that `FRONTEND_URL` environment variable is set to the Container App URL
- Verify the server CORS configuration allows your domain

#### 4. Image Build Fails

**Symptom**: `az acr build` command fails

**Solutions**:
- Ensure Dockerfile is in the root directory
- Check that all required files are present (not in .dockerignore)
- Verify you have sufficient Azure Container Registry quota

## 🔐 Security Best Practices

1. **Secrets Management**: Consider using Azure Key Vault for sensitive values
2. **Managed Identity**: Use Azure Managed Identity instead of service principal credentials
3. **Network Security**: Configure VNET integration for private networking
4. **HTTPS Only**: Container Apps provides free SSL certificates automatically
5. **Least Privilege**: Grant minimal permissions to the service principal

## 💰 Cost Optimization

- **Scaling**: Adjust `--min-replicas` and `--max-replicas` based on traffic
- **Resource Allocation**: Start with smaller CPU/memory and scale up if needed
- **Container Registry**: Consider using Standard or Premium SKU for production

## 🔧 Advanced Configuration

### Using Azure Key Vault for Secrets

```bash
# Create Key Vault
az keyvault create \
    --name hornbach-keyvault \
    --resource-group $RESOURCE_GROUP \
    --location $LOCATION

# Store secrets
az keyvault secret set --vault-name hornbach-keyvault --name openai-key --value "your-key"

# Enable managed identity for Container App
az containerapp identity assign \
    --name $APP_NAME \
    --resource-group $RESOURCE_GROUP \
    --system-assigned

# Grant Container App access to Key Vault
IDENTITY_ID=$(az containerapp show --name $APP_NAME --resource-group $RESOURCE_GROUP --query identity.principalId -o tsv)

az keyvault set-policy \
    --name hornbach-keyvault \
    --object-id $IDENTITY_ID \
    --secret-permissions get list
```

### Custom Domain

```bash
# Add custom domain
az containerapp hostname add \
    --name $APP_NAME \
    --resource-group $RESOURCE_GROUP \
    --hostname sales.yourdomain.com

# Bind certificate (if you have one)
az containerapp ssl upload \
    --name $APP_NAME \
    --resource-group $RESOURCE_GROUP \
    --certificate-file ./cert.pfx \
    --hostname sales.yourdomain.com
```

### Enable Application Insights

```bash
# Create Application Insights
az monitor app-insights component create \
    --app hornbach-insights \
    --location $LOCATION \
    --resource-group $RESOURCE_GROUP

# Get instrumentation key
INSTRUMENTATION_KEY=$(az monitor app-insights component show \
    --app hornbach-insights \
    --resource-group $RESOURCE_GROUP \
    --query instrumentationKey -o tsv)

# Update Container App
az containerapp update \
    --name $APP_NAME \
    --resource-group $RESOURCE_GROUP \
    --set-env-vars APPLICATIONINSIGHTS_CONNECTION_STRING="InstrumentationKey=$INSTRUMENTATION_KEY"
```

## 🧹 Cleanup

To remove all resources:

```bash
az group delete --name hornbach-realtime-rg --yes --no-wait
```

## 📚 Additional Resources

- [Azure Container Apps Documentation](https://docs.microsoft.com/en-us/azure/container-apps/)
- [Azure Container Registry Documentation](https://docs.microsoft.com/en-us/azure/container-registry/)
- [Microsoft Fabric Documentation](https://learn.microsoft.com/en-us/fabric/)
- [Azure OpenAI Service Documentation](https://learn.microsoft.com/en-us/azure/ai-services/openai/)

## 🆘 Support

For issues specific to this deployment:
1. Check the logs using the monitoring commands above
2. Review the troubleshooting section
3. Open an issue in the repository with:
   - Error messages
   - Deployment logs
   - Configuration (without secrets)

---

**Happy Deploying! 🎉**
