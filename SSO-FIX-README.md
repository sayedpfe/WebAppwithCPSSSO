# 🛠️ Copilot Studio SSO Fix

This update fixes the issue with Single Sign-On (SSO) between your web app and Copilot Studio agent.

## 🔧 Changes Made

1. Enhanced the token exchange endpoint with proper On-Behalf-Of (OBO) flow
2. Improved sign-in card detection and automatic token exchange
3. Added better error handling and fallback mechanisms
4. Created diagnostic and configuration tools

## 🚀 How to Verify the Fix

### Step 1: Verify Azure Configuration

```bash
node verify-app-config.js
```

This will show you if any Azure Portal configuration is missing.

### Step 2: Configure Copilot Studio

```bash
node configure-copilot-studio.js
```

This will show you the exact values to set in Copilot Studio authentication settings.

### Step 3: Run the Application

```bash
node app.js
```

### Step 4: Test the SSO Flow

1. Sign in at http://localhost:3000
2. Navigate to http://localhost:3000/copilot-studio
3. Watch the browser console (F12) for token exchange messages
4. The bot should authenticate automatically without prompting you to sign in again

## 📄 Documentation

For more details, see:
- [Fixed SSO Summary](./FIXED-SSO-SUMMARY.md) - Detailed explanation of the changes
- [Bot SSO Setup Guide](./BOT-SSO-SETUP.md) - Complete setup instructions
- [Azure Config Fix](./AZURE-CONFIG-FIX.md) - Azure Portal configuration steps

## 🐛 Troubleshooting

If you still encounter issues:
1. Make sure you've completed all Azure configuration steps
2. Verify Copilot Studio is using the **bot app credentials**, not the web app credentials
3. Try signing out and signing back in to refresh tokens
4. Check browser console for any error messages
