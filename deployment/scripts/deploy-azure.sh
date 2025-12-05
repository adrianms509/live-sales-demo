#!/bin/bash

# Azure Container Apps Deployment Script for Hornbach Real-Time Sales Dashboard
# This script deploys the application to Azure Container Apps

set -e

echo "Starting deployment to Azure Container Apps..."

# Configuration - Update these values
RESOURCE_GROUP="hornbach-realtime-rg"
LOCATION="eastus"
ENVIRONMENT_NAME="hornbach-env"
APP_NAME="hornbach-sales-dashboard"
REGISTRY_NAME="hornbachregistry"
IMAGE_NAME="hornbach-sales"
IMAGE_TAG="latest"

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Function to print colored output
print_step() {
    echo -e "${BLUE}==>${NC} ${GREEN}$1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

# Check if Azure CLI is installed
if ! command -v az &> /dev/null; then
    echo "❌ Azure CLI is not installed. Please install it first:"
    echo "   https://docs.microsoft.com/en-us/cli/azure/install-azure-cli"
    exit 1
fi

# Check if user is logged in
print_step "Checking Azure login status..."
if ! az account show &> /dev/null; then
    echo "❌ You are not logged into Azure. Please run: az login"
    exit 1
fi

SUBSCRIPTION_ID=$(az account show --query id -o tsv)
print_step "Using subscription: $SUBSCRIPTION_ID"

# Create resource group
print_step "Creating resource group..."
az group create \
    --name $RESOURCE_GROUP \
    --location $LOCATION \
    --output none

# Create Azure Container Registry
print_step "Creating Azure Container Registry..."
az acr create \
    --resource-group $RESOURCE_GROUP \
    --name $REGISTRY_NAME \
    --sku Basic \
    --admin-enabled true \
    --output none

# Get ACR login server
ACR_LOGIN_SERVER=$(az acr show --name $REGISTRY_NAME --query loginServer -o tsv)
print_step "ACR Login Server: $ACR_LOGIN_SERVER"

# Get project root (two levels up from this script)
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
PROJECT_ROOT="$( cd "$SCRIPT_DIR/../.." && pwd )"

print_step "Project root: $PROJECT_ROOT"

# Build and push Docker image
print_step "Building Docker image..."
pushd "$PROJECT_ROOT" >/dev/null
az acr build \
    --registry $REGISTRY_NAME \
    --image $IMAGE_NAME:$IMAGE_TAG \
    --file deployment/docker/Dockerfile \
    --build-arg VITE_FABRIC_ENDPOINT="$VITE_FABRIC_ENDPOINT" \
    --build-arg VITE_FABRIC_DATABASE="$VITE_FABRIC_DATABASE" \
    --build-arg VITE_APP_NAME="Hornbach Real-Time Sales Dashboard" \
    --build-arg VITE_APP_VERSION="1.0.0" \
    .
popd >/dev/null

# Create Container Apps Environment
print_step "Creating Container Apps Environment..."
az containerapp env create \
    --name $ENVIRONMENT_NAME \
    --resource-group $RESOURCE_GROUP \
    --location $LOCATION \
    --output none

print_warning "Please ensure you have set up your .env file with the required secrets."
print_warning "The deployment script will prompt you to enter them securely."

# Read environment variables
echo ""
echo "📋 Please provide the following configuration values:"
echo ""

read -p "Azure Tenant ID: " AZURE_TENANT_ID
read -p "Azure Client ID: " AZURE_CLIENT_ID
read -sp "Azure Client Secret: " AZURE_CLIENT_SECRET
echo ""
read -p "Fabric Endpoint: " VITE_FABRIC_ENDPOINT
read -p "Fabric Database: " VITE_FABRIC_DATABASE
read -p "Azure OpenAI Endpoint: " AZURE_OPENAI_ENDPOINT
read -sp "Azure OpenAI API Key: " AZURE_OPENAI_API_KEY
echo ""
read -p "Azure OpenAI Deployment Name: " AZURE_OPENAI_DEPLOYMENT_NAME
read -p "Azure OpenAI API Version (default: 2024-12-01-preview): " AZURE_OPENAI_API_VERSION
AZURE_OPENAI_API_VERSION=${AZURE_OPENAI_API_VERSION:-2024-12-01-preview}

# Get ACR credentials
ACR_USERNAME=$(az acr credential show --name $REGISTRY_NAME --query username -o tsv)
ACR_PASSWORD=$(az acr credential show --name $REGISTRY_NAME --query passwords[0].value -o tsv)

# Deploy Container App
print_step "Deploying Container App..."
az containerapp create \
    --name $APP_NAME \
    --resource-group $RESOURCE_GROUP \
    --environment $ENVIRONMENT_NAME \
    --image $ACR_LOGIN_SERVER/$IMAGE_NAME:$IMAGE_TAG \
    --registry-server $ACR_LOGIN_SERVER \
    --registry-username $ACR_USERNAME \
    --registry-password $ACR_PASSWORD \
    --target-port 8080 \
    --ingress external \
    --min-replicas 1 \
    --max-replicas 3 \
    --cpu 1.0 \
    --memory 2.0Gi \
    --env-vars \
        AZURE_TENANT_ID="$AZURE_TENANT_ID" \
        AZURE_CLIENT_ID="$AZURE_CLIENT_ID" \
        AZURE_CLIENT_SECRET="$AZURE_CLIENT_SECRET" \
        VITE_FABRIC_ENDPOINT="$VITE_FABRIC_ENDPOINT" \
        VITE_FABRIC_DATABASE="$VITE_FABRIC_DATABASE" \
        PORT="8080" \
        AZURE_OPENAI_ENDPOINT="$AZURE_OPENAI_ENDPOINT" \
        AZURE_OPENAI_API_KEY="$AZURE_OPENAI_API_KEY" \
        AZURE_OPENAI_DEPLOYMENT_NAME="$AZURE_OPENAI_DEPLOYMENT_NAME" \
        AZURE_OPENAI_API_VERSION="$AZURE_OPENAI_API_VERSION" \
        NODE_ENV="production"

# Get the application URL
APP_URL=$(az containerapp show \
    --name $APP_NAME \
    --resource-group $RESOURCE_GROUP \
    --query properties.configuration.ingress.fqdn -o tsv)

# Update CORS configuration
print_step "Updating CORS configuration..."
az containerapp update \
    --name $APP_NAME \
    --resource-group $RESOURCE_GROUP \
    --set-env-vars FRONTEND_URL="https://$APP_URL" \
    --output none

echo ""
echo "✅ Deployment completed successfully!"
echo ""
echo "📍 Application URL: https://$APP_URL"
echo "📦 Resource Group: $RESOURCE_GROUP"
echo "🐳 Container Registry: $ACR_LOGIN_SERVER"
echo ""
echo "🔍 To view logs, run:"
echo "   az containerapp logs show --name $APP_NAME --resource-group $RESOURCE_GROUP --follow"
echo ""
echo "🔄 To update the app, run:"
echo "   ./scripts/update-container-app.sh"
echo ""
