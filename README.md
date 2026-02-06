# Web Application with Copilot Studio SSO Integration

A Node.js Express web application demonstrating Single Sign-On (SSO) integration between Azure Entra ID and Microsoft Copilot Studio.

---

## Table of Contents

1. [Solution Overview](#solution-overview)
2. [Solution Architecture](#solution-architecture)
3. [Features](#features)
4. [Prerequisites](#prerequisites)
5. [Setup Guide](#setup-guide)
   - [Step 1: Azure App Registration](#step-1-azure-app-registration)
   - [Step 2: Copilot Studio Configuration](#step-2-copilot-studio-configuration)
   - [Step 3: Application Configuration](#step-3-application-configuration)
6. [Running the Application](#running-the-application)
7. [Deployment to Azure](#deployment-to-azure)
8. [Troubleshooting](#troubleshooting)

---

## Solution Overview

This solution provides a **secure web application** that integrates:

- **Azure Entra ID** for user authentication (Single Sign-On)
- **Microsoft Copilot Studio** for AI-powered conversational experiences
- **Direct Line API** for secure bot communication

### Use Cases

- Enterprise portals requiring authenticated AI assistants
- Customer service applications with identity-aware chatbots
- Internal tools with secure AI integration

---

## Solution Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              USER BROWSER                                    │
└─────────────────────────────────────────────────────────────────────────────┘
                                    │
                                    │ HTTPS
                                    ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                           WEB APPLICATION                                    │
│                         (Node.js + Express)                                  │
│  ┌──────────────────┐  ┌──────────────────┐  ┌──────────────────────────┐  │
│  │   Auth Routes    │  │   Web Pages      │  │   Copilot API Routes     │  │
│  │  /auth/signin    │  │   / (Home)       │  │  /api/copilot/           │  │
│  │  /auth/callback  │  │   /profile       │  │    directline-token      │  │
│  │  /auth/signout   │  │   /copilot-studio│  │                          │  │
│  └────────┬─────────┘  └──────────────────┘  └────────────┬─────────────┘  │
│           │                                                │                 │
└───────────┼────────────────────────────────────────────────┼─────────────────┘
            │                                                │
            │ OAuth 2.0 / OIDC                              │ Direct Line API
            ▼                                                ▼
┌───────────────────────┐                      ┌───────────────────────────────┐
│   AZURE ENTRA ID      │                      │     COPILOT STUDIO            │
│                       │                      │                               │
│  - User Auth          │                      │  - AI Agent                   │
│  - Token Issuance     │                      │  - Conversation Management    │
│  - App Registration   │                      │  - Direct Line Channel        │
│                       │                      │                               │
└───────────────────────┘                      └───────────────────────────────┘
```

### Authentication Flow

```
┌──────┐     ┌──────────┐     ┌─────────────┐     ┌──────────────┐
│ User │     │ Web App  │     │ Azure Entra │     │Copilot Studio│
└──┬───┘     └────┬─────┘     └──────┬──────┘     └──────┬───────┘
   │              │                   │                   │
   │  1. Visit    │                   │                   │
   │─────────────>│                   │                   │
   │              │                   │                   │
   │  2. Redirect │                   │                   │
   │<─────────────│                   │                   │
   │              │                   │                   │
   │  3. Login    │                   │                   │
   │─────────────────────────────────>│                   │
   │              │                   │                   │
   │  4. Auth Code│                   │                   │
   │<─────────────────────────────────│                   │
   │              │                   │                   │
   │  5. Callback │                   │                   │
   │─────────────>│                   │                   │
   │              │                   │                   │
   │              │  6. Exchange Code │                   │
   │              │──────────────────>│                   │
   │              │                   │                   │
   │              │  7. Access Token  │                   │
   │              │<──────────────────│                   │
   │              │                   │                   │
   │  8. Session  │                   │                   │
   │<─────────────│                   │                   │
   │              │                   │                   │
   │  9. Chat Page│                   │                   │
   │─────────────>│                   │                   │
   │              │                   │                   │
   │              │  10. DL Token     │                   │
   │              │───────────────────────────────────────>│
   │              │                   │                   │
   │              │  11. Token        │                   │
   │              │<───────────────────────────────────────│
   │              │                   │                   │
   │  12. Chat    │                   │                   │
   │<─────────────│                   │                   │
```

---

## Features

| Feature | Description |
|---------|-------------|
| **Azure Entra ID SSO** | OAuth 2.0 / OpenID Connect authentication |
| **Copilot Studio Integration** | Embedded AI chatbot with Web Chat |
| **Secure Token Management** | Server-side Direct Line secret protection |
| **Session Management** | Express sessions with token refresh |
| **Responsive UI** | Bootstrap 5 mobile-friendly design |
| **Azure Deployment Ready** | Bicep templates + GitHub Actions CI/CD |

---

## Prerequisites

| Requirement | Details |
|-------------|---------|
| **Node.js** | Version 18 or higher |
| **Azure Subscription** | For Entra ID and App Service |
| **Azure Entra ID** | Permission to create App Registrations |
| **Copilot Studio** | License with Direct Line channel access |

---

## Setup Guide

### Step 1: Azure App Registration

Create an App Registration in Azure Entra ID for the web application.

#### 1.1 Create the Registration

1. Go to [Azure Portal](https://portal.azure.com)
2. Navigate to **Azure Active Directory** > **App registrations**
3. Click **+ New registration**
4. Configure:
   - **Name**: `WebApp-CopilotStudio-SSO`
   - **Supported account types**: *Accounts in this organizational directory only*
   - **Redirect URI**:
     - Platform: `Web`
     - URI: `http://localhost:3000/auth/callback`
5. Click **Register**

#### 1.2 Note the Application IDs

After creation, copy these values from the **Overview** page:

| Field | Where to Find | Use |
|-------|---------------|-----|
| **Application (client) ID** | Overview page | `CLIENT_ID` in .env |
| **Directory (tenant) ID** | Overview page | `TENANT_ID` in .env |

#### 1.3 Create Client Secret

1. Go to **Certificates & secrets**
2. Click **+ New client secret**
3. Add description: `WebApp Secret`
4. Select expiry (e.g., 12 months)
5. Click **Add**
6. **IMPORTANT**: Copy the **Value** immediately (shown only once)

| Field | What to Copy | Use |
|-------|--------------|-----|
| **Value** | The secret string (NOT the Secret ID) | `CLIENT_SECRET` in .env |

#### 1.4 Configure API Permissions

1. Go to **API permissions**
2. Click **+ Add a permission**
3. Select **Microsoft Graph** > **Delegated permissions**
4. Add these permissions:
   - `openid`
   - `profile`
   - `User.Read`
   - `offline_access`
5. Click **Grant admin consent** (if required)

#### 1.5 Add Production Redirect URI (Optional)

For Azure deployment, add the production callback URL:

1. Go to **Authentication**
2. Under **Web** > **Redirect URIs**, add:
   - `https://your-app-name.azurewebsites.net/auth/callback`

---

### Step 2: Copilot Studio Configuration

Configure your Copilot Studio agent for Direct Line integration.

#### 2.1 Get Direct Line Secret

1. Open [Copilot Studio](https://copilotstudio.microsoft.com)
2. Select your agent
3. Go to **Settings** > **Channels**
4. Enable **Direct Line** channel
5. Copy the **Direct Line Secret**

#### 2.2 Get Bot ID

1. In Copilot Studio, go to **Settings** > **Agent details**
2. Copy the **Schema name** or **Bot ID** (GUID format)

Alternatively, find it in the URL when viewing your agent:
```
https://copilotstudio.microsoft.com/environments/.../bots/YOUR_BOT_ID/...
```

---

### Step 3: Application Configuration

#### 3.1 Install Dependencies

```bash
npm install
```

#### 3.2 Create Environment File

Copy the example environment file:

```bash
cp .env.example .env
```

#### 3.3 Configure Environment Variables

Edit `.env` with your values:

```env
# Azure Entra ID Configuration
CLIENT_ID=your-application-client-id
CLIENT_SECRET=your-client-secret-value
TENANT_ID=your-directory-tenant-id
REDIRECT_URI=http://localhost:3000/auth/callback
POST_LOGOUT_REDIRECT_URI=http://localhost:3000

# Session Secret (generate a random 32+ character string)
SESSION_SECRET=your-random-session-secret-minimum-32-characters

# Environment
NODE_ENV=development
PORT=3000

# Copilot Studio Configuration
COPILOT_STUDIO_DIRECT_LINE_SECRET=your-direct-line-secret
COPILOT_STUDIO_BOT_ID=your-bot-id-guid
```

#### Environment Variables Reference

| Variable | Required | Description |
|----------|----------|-------------|
| `CLIENT_ID` | Yes | Azure AD Application (client) ID |
| `CLIENT_SECRET` | Yes | Azure AD client secret **value** |
| `TENANT_ID` | Yes | Azure AD Directory (tenant) ID |
| `REDIRECT_URI` | Yes | OAuth callback URL |
| `POST_LOGOUT_REDIRECT_URI` | Yes | Redirect after sign-out |
| `SESSION_SECRET` | Yes | Random string for session encryption |
| `COPILOT_STUDIO_DIRECT_LINE_SECRET` | Yes | Direct Line channel secret |
| `COPILOT_STUDIO_BOT_ID` | Yes | Copilot Studio agent ID |

---

## Running the Application

### Development Mode

```bash
npm run dev
```

This starts the server with auto-reload on file changes.

### Production Mode

```bash
npm start
```

### Access the Application

Open your browser and navigate to:

| URL | Description |
|-----|-------------|
| `http://localhost:3000` | Home page |
| `http://localhost:3000/auth/signin` | Sign in with Microsoft |
| `http://localhost:3000/profile` | User profile (requires auth) |
| `http://localhost:3000/copilot-studio` | Copilot Studio chat |
| `http://localhost:3000/copilot-studio-enhanced` | Enhanced chat with error handling |

---

## Deployment to Azure

### Option 1: Azure CLI Deployment

#### Deploy Infrastructure

```bash
# Create resource group
az group create --name rg-webapp-copilot-sso --location eastus

# Deploy using Bicep template
az deployment group create \
  --resource-group rg-webapp-copilot-sso \
  --template-file infra/main.bicep \
  --parameters @infra/main.parameters.json
```

#### Deploy Application

```bash
# Create deployment package
zip -r app.zip . -x "node_modules/*" ".git/*" ".env"

# Deploy to App Service
az webapp deployment source config-zip \
  --resource-group rg-webapp-copilot-sso \
  --name your-webapp-name \
  --src app.zip
```

#### Configure App Settings

```bash
az webapp config appsettings set \
  --resource-group rg-webapp-copilot-sso \
  --name your-webapp-name \
  --settings \
    CLIENT_ID="your-client-id" \
    CLIENT_SECRET="your-client-secret" \
    TENANT_ID="your-tenant-id" \
    REDIRECT_URI="https://your-webapp-name.azurewebsites.net/auth/callback" \
    POST_LOGOUT_REDIRECT_URI="https://your-webapp-name.azurewebsites.net" \
    SESSION_SECRET="your-session-secret" \
    COPILOT_STUDIO_DIRECT_LINE_SECRET="your-dl-secret" \
    COPILOT_STUDIO_BOT_ID="your-bot-id"
```

### Option 2: GitHub Actions CI/CD

1. **Add Publish Profile Secret**:
   - In Azure Portal, download the App Service publish profile
   - In GitHub repo, go to Settings > Secrets > Actions
   - Add secret `AZURE_WEBAPP_PUBLISH_PROFILE` with the profile content

2. **Update Workflow**:
   - Edit `.github/workflows/deploy.yml`
   - Update the `AZURE_WEBAPP_NAME` variable

3. **Deploy**:
   - Push to `main` branch to trigger automatic deployment

---

## Troubleshooting

### Common Issues

| Error | Cause | Solution |
|-------|-------|----------|
| `invalid_client` | Wrong client secret | Use **Value** not **Secret ID** |
| `AADSTS50011` | Redirect URI mismatch | Check URI in App Registration |
| `AADSTS70002` | Expired secret | Create new client secret |
| Bot not responding | Direct Line issue | Verify Direct Line secret |
| 502 Bad Gateway | Connection timeout | Use enhanced chat page |

### Debug Endpoints

| URL | Purpose |
|-----|---------|
| `/auth/debug` | View session state |
| `/copilot-studio-enhanced` | Chat with detailed error messages |

---

## Project Structure

```
WebAppwithCPSSSO/
├── app.js                          # Main Express application
├── package.json                    # Dependencies and scripts
├── .env.example                    # Environment template
├── .gitignore                      # Git ignore rules
├── README.md                       # This documentation
├── views/
│   ├── layouts/main.handlebars    # Master page layout
│   ├── index.handlebars           # Home page
│   ├── profile.handlebars         # User profile
│   ├── copilot-studio.handlebars  # Bot chat interface
│   ├── copilot-studio-enhanced.handlebars  # Enhanced chat
│   ├── error.handlebars           # Error page
│   └── debug.handlebars           # Debug page
├── public/
│   └── css/style.css              # Custom styles
├── infra/
│   ├── main.bicep                 # Azure infrastructure
│   └── main.parameters.json       # Deployment parameters
└── .github/
    └── workflows/deploy.yml       # CI/CD pipeline
```

---

## Security Considerations

- **Never commit `.env`** - Contains secrets
- **Direct Line secret** - Kept server-side only
- **Session secret** - Use strong random value
- **HTTPS** - Always use in production
- **Token refresh** - Handled automatically

---

## Resources

- [Azure Entra ID Documentation](https://learn.microsoft.com/en-us/entra/identity/)
- [MSAL Node Documentation](https://learn.microsoft.com/en-us/entra/msal/node/)
- [Copilot Studio Documentation](https://learn.microsoft.com/en-us/microsoft-copilot-studio/)
- [Direct Line API](https://learn.microsoft.com/en-us/azure/bot-service/rest-api/bot-framework-rest-direct-line-3-0-concepts)

---

## License

MIT License
