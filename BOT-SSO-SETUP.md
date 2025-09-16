# 🔐 Two App Registration Setup for Copilot Studio SSO

This guide explains how to properly configure two Azure app registrations for seamless SSO between your web app and Copilot Studio agent.

## Why Two App Registrations?

**Problem**: Using the same app registration for both web app and bot causes token scope conflicts, leading to repeated login prompts.

**Solution**: Separate app registrations with On-Behalf-Of (OBO) token flow:
- **Web App Registration**: Handles user login to your website
- **Bot App Registration**: Dedicated for Copilot Studio authentication

## 📋 Step-by-Step Setup

### Step 1: Keep Your Existing Web App Registration
Your current app registration (`36fb7ab3-d881-4907-a1c9-8ebda5671716`) will continue to handle web app authentication.

**No changes needed** - this stays as is.

### Step 2: Create New Bot App Registration

1. **Go to Azure Portal** → **App registrations** → **New registration**

2. **Fill in details**:
   ```
   Name: Azure Entra Web App - Bot
   Supported account types: Accounts in this organizational directory only
   Redirect URI: (leave blank for now)
   ```

3. **Click Register**

4. **Note the values**:
   - **Application (client) ID**: `[NEW_BOT_CLIENT_ID]`
   - **Directory (tenant) ID**: `[SAME_AS_BEFORE]`

5. **Create client secret**:
   - **Certificates & secrets** → **New client secret**
   - **Description**: `Bot Authentication Secret`
   - **Copy the VALUE**: `[NEW_BOT_CLIENT_SECRET]`

### Step 3: Configure Bot App Registration

1. **Authentication**:
   - **Add platform** → **Web**
   - **Redirect URIs**:
     - `https://token.botframework.com/.auth/web/redirect`
     - `http://localhost:3000/api/copilot/token-exchange` (optional)
   - **Implicit grant**: ✅ **ID tokens**

2. **API permissions**:
   - **Add a permission** → **Microsoft Graph** → **Delegated permissions**
   - **Select**: `User.Read`, `openid`, `profile`
   - **Grant admin consent** (if you have permissions)

3. **Expose an API** (for OBO flow):
   - **Expose an API** → **Add a scope**
   - **Scope name**: `access_as_user`
   - **Display name**: `Access as user`
   - **Description**: `Allow the application to access the bot on behalf of the signed-in user`
   - **State**: **Enabled**

### Step 4: Configure Web App to Trust Bot App

1. **Go to your web app registration** (`36fb7ab3-d881-4907-a1c9-8ebda5671716`)

2. **API permissions** → **Add a permission** → **My APIs**

3. **Select your bot app** → **Delegated permissions** → `access_as_user`

4. **Grant admin consent**

### Step 5: Update Your Environment Variables

Replace the bot configuration in your `.env` file:

```env
# Bot App Registration (replace with your new values)
BOT_CLIENT_ID=[NEW_BOT_CLIENT_ID_FROM_STEP_2]
BOT_CLIENT_SECRET=[NEW_BOT_CLIENT_SECRET_FROM_STEP_2]
```

### Step 6: Configure Copilot Studio

1. **Copilot Studio** → **Settings** → **Security** → **Authentication**

2. **Choose**: **Authentication manually**

3. **Service provider**: **Microsoft Entra ID v2**

4. **Configuration**:
   - **Client ID**: `[NEW_BOT_CLIENT_ID]` (from Step 2)
   - **Client secret**: `[NEW_BOT_CLIENT_SECRET]` (from Step 2)
   - **Token exchange URL**: `http://localhost:3000/api/copilot/token-exchange`
   - **Scopes**: `openid profile User.Read`

## 🔄 How It Works

```mermaid
graph LR
    A[User] --> B[Web App Login]
    B --> C[Web App Token]
    C --> D[Visit /copilot-studio]
    D --> E[Token Exchange API]
    E --> F[On-Behalf-Of Flow]
    F --> G[Bot Token]
    G --> H[Copilot Studio]
    H --> I[No Login Required!]
```

1. **User logs into web app** using web app registration
2. **User visits /copilot-studio** page
3. **Token exchange endpoint** receives web app token
4. **On-Behalf-Of flow** exchanges web app token for bot token
5. **Bot token** sent to Copilot Studio
6. **No additional login required** in bot

## ✅ Expected Results

After completing this setup:
- ✅ **Web app login**: Works as before
- ✅ **Copilot Studio page**: Loads without login prompts
- ✅ **Bot knows user**: Automatically authenticated
- ✅ **No token conflicts**: Separate scopes for web vs bot

## 🐛 Troubleshooting

| Issue | Solution |
|-------|----------|
| "Login required" in bot | Check bot app registration Client ID/Secret in Copilot Studio |
| "Token exchange failed" | Verify API permissions and admin consent |
| "OBO flow error" | Check that web app trusts bot app (Step 4) |
| "Redirect URI mismatch" | Ensure `https://token.botframework.com/.auth/web/redirect` is added |

## 📝 Template Values

**For your convenience, here are the template values to update:**

```env
BOT_CLIENT_ID=your_new_bot_app_client_id_here
BOT_CLIENT_SECRET=your_new_bot_app_client_secret_here
```

**In Copilot Studio:**
- **Client ID**: Use `BOT_CLIENT_ID` value
- **Client Secret**: Use `BOT_CLIENT_SECRET` value
- **Token exchange URL**: `http://localhost:3000/api/copilot/token-exchange`
