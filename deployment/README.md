# 🚀 Deployment

This directory contains all deployment-related configuration, scripts, and documentation for the Hornbach Real-Time Sales Dashboard.

## 📁 Structure

```
deployment/
├── docker/                    # Container configuration
│   ├── Dockerfile            # Multi-stage production build
│   └── .dockerignore         # Files excluded from Docker build
├── scripts/                   # Deployment automation
│   ├── deploy-azure.ps1      # Initial Azure deployment (Windows)
│   ├── deploy-azure.sh       # Initial Azure deployment (Linux/Mac)
│   ├── update-container-app.ps1  # Update deployed app (Windows)
│   └── update-container-app.sh   # Update deployed app (Linux/Mac)
└── docs/                      # Deployment documentation
    └── DEPLOYMENT.md          # Complete deployment guide

```

## 🎯 Quick Start

### Initial Deployment to Azure

**Windows (PowerShell):**
```powershell
.\scripts\deploy-azure.ps1
```

**Linux/Mac (Bash):**
```bash
chmod +x scripts/deploy-azure.sh
./scripts/deploy-azure.sh
```

### Update Existing Deployment

**Windows (PowerShell):**
```powershell
.\scripts\update-container-app.ps1
```

**Linux/Mac (Bash):**
```bash
chmod +x scripts/update-container-app.sh
./scripts/update-container-app.sh
```

## 📖 Documentation

For detailed deployment instructions, configuration options, and troubleshooting, see:

**[Complete Deployment Guide](docs/DEPLOYMENT.md)**

## 🐳 Docker Configuration

### Dockerfile
The `docker/Dockerfile` uses a multi-stage build:

1. **Stage 1 (frontend-builder)**: Builds the React frontend with Vite
2. **Stage 2 (production)**: Creates the production image with Node.js server and built frontend

### .dockerignore
Excludes unnecessary files from the Docker build context to improve build speed and reduce image size.

## 🔐 Environment Variables

The deployment scripts will prompt for required environment variables:

- **Azure AD**: `AZURE_TENANT_ID`, `AZURE_CLIENT_ID`, `AZURE_CLIENT_SECRET`
- **Microsoft Fabric**: `VITE_FABRIC_ENDPOINT`, `VITE_FABRIC_DATABASE`
- **Azure OpenAI**: `AZURE_OPENAI_ENDPOINT`, `AZURE_OPENAI_API_KEY`, `AZURE_OPENAI_DEPLOYMENT_NAME`

Alternatively, create a `.env` file in the project root based on `.env.example`.

## 🏗️ Infrastructure

The deployment creates the following Azure resources:

- **Resource Group**: `hornbach-realtime-rg`
- **Container Registry**: `hornbachregistry`
- **Container Apps Environment**: `hornbach-env`
- **Container App**: `hornbach-sales-dashboard`

All resources are deployed to the `eastus` region by default (configurable in scripts).

## 🔍 Monitoring

After deployment, monitor your application:

```bash
# View logs
az containerapp logs show \
  --name hornbach-sales-dashboard \
  --resource-group hornbach-realtime-rg \
  --follow

# Check app status
az containerapp show \
  --name hornbach-sales-dashboard \
  --resource-group hornbach-realtime-rg
```

## 🛠️ Customization

To customize deployment settings, edit the configuration variables at the top of the deployment scripts:

- `RESOURCE_GROUP`: Azure resource group name
- `LOCATION`: Azure region
- `APP_NAME`: Container app name
- `REGISTRY_NAME`: Container registry name (must be globally unique)

## 📝 Notes

- All deployment scripts are designed to be run from the **project root** directory
- Scripts automatically detect the project root and reference files accordingly
- The Dockerfile path is automatically resolved relative to the project root
- Initial deployment creates all resources; update scripts only rebuild and redeploy the container

---

**Need help?** Check [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for troubleshooting and detailed instructions.
