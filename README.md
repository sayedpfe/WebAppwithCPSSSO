# Azure Entra ID Web App

A Node.js Express web application with Azure Entra ID authentication, ready for deployment to Azure App Service.

## Features

- 🔐 Azure Entra ID authentication using MSAL Node
- 🚀 Express.js web server with Handlebars templating
- 📱 Bootstrap UI with responsive design
- ☁️ Azure App Service ready deployment
- 🏗️ Infrastructure as Code with Bicep
- 🔄 GitHub Actions CI/CD pipeline
- 🤖 Copilot Studio agent integration (SSO PoC)

## Prerequisites

- Node.js 18+ 
- Azure subscription
- Azure Entra ID tenant with app registration permissions

## Quick Start

### 1. Clone and Setup

```bash
git clone <your-repo-url>
cd WebAppwithAzureEntra
npm install
cp .env.example .env
```

### 2. Azure Entra ID App Registration

1. Go to [Azure Portal](https://portal.azure.com) → Azure Active Directory → App registrations
2. Click "New registration"
3. Fill in:
   - **Name**: `Azure Entra Web App`
   - **Supported account types**: Accounts in this organizational directory only
   - **Redirect URI**: `http://localhost:3000/auth/callback` (for development)
4. After creation, note down:
   - **Application (client) ID**
   - **Directory (tenant) ID**
5. Go to "Certificates & secrets" → New client secret → Copy the secret value
6. Go to "Authentication" → Add platform → Web → Add redirect URIs:
   - `http://localhost:3000/auth/callback` (development)
   - `https://your-webapp-name.azurewebsites.net/auth/callback` (production)

### 3. Configure Environment

Edit `.env` file with your values:

```env
CLIENT_ID=your_application_client_id
CLIENT_SECRET=your_client_secret
TENANT_ID=your_directory_tenant_id
REDIRECT_URI=http://localhost:3000/auth/callback
POST_LOGOUT_REDIRECT_URI=http://localhost:3000
SESSION_SECRET=your_random_session_secret
NODE_ENV=development
PORT=3000
```

### 4. Run Locally

```bash
# Development with auto-restart
npm run dev

# Production mode
npm start

# Run with diagnostics and launcher
npm run launch

# Validate configuration
npm run validate
```

Visit `http://localhost:3000`

## Project Structure

```
├── app.js                 # Main Express application
├── package.json           # Node.js dependencies and scripts
├── validate-config.js     # Configuration validator
├── setup.js              # Initial setup helper
├── views/                 # Handlebars templates
├── public/               # Static assets
├── scripts/              # Diagnostic & utility scripts
├── infra/               # Infrastructure as Code (Bicep)
├── .github/             # GitHub Actions workflow
└── README.md
```

## Authentication Flow

1. User visits the application
2. Clicks "Sign In with Microsoft"
3. Redirected to Azure Entra ID login page
4. After successful authentication, redirected back with authorization code
5. Application exchanges code for access token
6. User information stored in session
7. Protected routes now accessible

## Copilot Studio Integration (Optional)

This project includes optional Copilot Studio integration at `/copilot-studio`:

1. **Enable the Integration:**
   - In Copilot Studio, add **Custom website** channel (get Direct Line secret)
   - Add to your `.env`:
     ```env
     COPILOT_STUDIO_DIRECT_LINE_SECRET=your_direct_line_secret
     COPILOT_STUDIO_BOT_ID=optional_agent_id
     ```

2. **Security Features:**
   - Direct Line secret stays server-side
   - Hashed user IDs protect PII
   - Token exchange endpoint for SSO extension

3. **Production Hardening:**
   - Move secrets to Azure Key Vault
   - Implement On-Behalf-Of flows
   - Add conversation state persistence

## Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `CLIENT_ID` | Azure AD Application ID | ✅ |
| `CLIENT_SECRET` | Azure AD Application Secret | ✅ |
| `TENANT_ID` | Azure AD Directory ID | ✅ |
| `REDIRECT_URI` | OAuth callback URL | ✅ |
| `POST_LOGOUT_REDIRECT_URI` | Post-logout redirect | ✅ |
| `SESSION_SECRET` | Express session secret | ✅ |
| `NODE_ENV` | Environment mode | Optional |
| `PORT` | Server port | Optional |
| `COPILOT_STUDIO_DIRECT_LINE_SECRET` | Direct Line secret | Optional |
| `COPILOT_STUDIO_BOT_ID` | Bot ID for correlation | Optional |
| `BOT_CLIENT_ID` | Bot App Registration Client ID | Optional |
| `BOT_CLIENT_SECRET` | Bot App Registration Secret | Optional |

## Diagnostic Tools

The project includes comprehensive diagnostic tools:

```bash
npm run launch          # Interactive launcher with diagnostics
npm run validate        # Validate environment configuration
npm run diagnose:directline  # Test Copilot Studio connectivity
npm run diagnose:sso    # Test Azure SSO token exchange
```

## Troubleshooting

### Common Authentication Issues

1. **AADSTS50011: Reply URL mismatch**
   - Ensure redirect URIs match in Azure AD app registration

2. **AADSTS70002: Error validating credentials**
   - Check CLIENT_SECRET is correct and not expired

3. **Session not persisting**
   - Check SESSION_SECRET is set
   - Verify session middleware configuration

4. **502 Bad Gateway with Copilot Studio**
   - Use `/copilot-studio-enhanced` for better error handling
   - Run `npm run diagnose:directline` to test connectivity
   - Verify bot is published and channel enabled

### Development Tips

- Use the diagnostic tools to isolate issues
- Check browser developer tools for errors
- Verify all environment variables are loaded
- Use enhanced chat page for better error visibility

## Deployment

### Azure App Service (Recommended)

1. **Deploy Infrastructure:**
   ```bash
   az group create --name rg-azure-entra-webapp --location eastus
   az deployment group create \
     --resource-group rg-azure-entra-webapp \
     --template-file infra/main.bicep \
     --parameters @infra/main.parameters.json
   ```

2. **Deploy Application:**
   ```bash
   zip -r app.zip . -x "node_modules/*" ".git/*" ".env*"
   az webapp deployment source config-zip \
     --resource-group rg-azure-entra-webapp \
     --name your-webapp-name \
     --src app.zip
   ```

### GitHub Actions CI/CD

1. Set up `AZURE_WEBAPP_PUBLISH_PROFILE` secret
2. Update workflow file with your app name
3. Push to main branch for automatic deployment

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test locally with diagnostic tools
5. Submit a pull request

## License

This project is licensed under the MIT License.

## Resources

- [Azure Entra ID Documentation](https://docs.microsoft.com/en-us/azure/active-directory/)
- [MSAL Node Documentation](https://docs.microsoft.com/en-us/azure/active-directory/develop/msal-node)
- [Azure App Service Documentation](https://docs.microsoft.com/en-us/azure/app-service/)
- [Copilot Studio Documentation](https://docs.microsoft.com/en-us/power-virtual-agents/)
