# 🚀 Quick Setup Guide for Azure Entra ID App Registration

This guide will walk you through setting up Azure Entra ID authentication for your web app.

## Prerequisites Checklist
- [ ] Azure subscription access
- [ ] Permissions to register applications in Azure Entra ID
- [ ] Node.js 18+ installed locally

## Step-by-Step Setup

### 1. Azure Entra ID App Registration (5 minutes)

**Go to Azure Portal:**
1. Navigate to [portal.azure.com](https://portal.azure.com)
2. Search for "Azure Active Directory" or "Microsoft Entra ID"
3. Click on **App registrations** in the left sidebar

**Create New App Registration:**
1. Click **"+ New registration"**
2. Fill in the registration form:
   ```
   Name: Azure Entra ID Web App
   Supported account types: 
   ○ Accounts in this organizational directory only (Single tenant)
   ● Accounts in any organizational directory (Multi-tenant) [recommended]
   ○ Accounts in any organizational directory and personal Microsoft accounts
   
   Redirect URI (optional):
   Platform: Web ▼
   URL: http://localhost:3000/auth/callback
   ```
3. Click **"Register"**

**📝 Save These Values (you'll need them next):**
After registration, you'll see the Overview page. Copy these values:
- **Application (client) ID**: `xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx`
- **Directory (tenant) ID**: `xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx`

### 2. Create Client Secret

1. In your app registration, click **"Certificates & secrets"** in the left sidebar
2. Click **"+ New client secret"**
3. Fill in:
   ```
   Description: Web App Client Secret
   Expires: 6 months (recommended for development)
   ```
4. Click **"Add"**
5. **⚠️ CRITICAL**: Copy the **Value** immediately (not the Secret ID)
   - This value will never be shown again!
   - Save it as your `CLIENT_SECRET`

### 3. Configure Authentication Settings

1. Click **"Authentication"** in the left sidebar
2. Under **"Platform configurations"**, find your Web platform
3. Add these redirect URIs (click **"Add URI"**):
   - Development: `http://localhost:3000/auth/callback` ✅
   - Production: `https://your-webapp-name.azurewebsites.net/auth/callback` (update with your actual app name)

4. **Front-channel logout URL**: Add these URLs:
   - Development: `http://localhost:3000`
   - Production: `https://your-webapp-name.azurewebsites.net`

5. Under **"Implicit grant and hybrid flows"**:
   - ✅ Check **"ID tokens (used for implicit and hybrid flows)"**

6. Click **"Save"**

### 4. Configure Your Application

**Create your `.env` file:**
```bash
# Copy the template
cp .env.example .env
```

**Edit `.env` with your values:**
```env
# Replace these with your actual values from Azure Portal
CLIENT_ID=your_application_client_id_from_step_1
CLIENT_SECRET=your_client_secret_from_step_2  
TENANT_ID=your_directory_tenant_id_from_step_1
REDIRECT_URI=http://localhost:3000/auth/callback
POST_LOGOUT_REDIRECT_URI=http://localhost:3000

# Generate a random session secret (run the command below)
SESSION_SECRET=your_random_session_secret_here

NODE_ENV=development
PORT=3000
```

**Generate a secure session secret:**
```bash
# Run this command and copy the output to SESSION_SECRET
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 5. Test Your Setup

**Start the application:**
```bash
npm install
npm run dev
```

**Test authentication:**
1. Open http://localhost:3000
2. Click **"Sign In with Microsoft"**
3. Sign in with your Microsoft account
4. You should be redirected back to the app as an authenticated user
5. Visit http://localhost:3000/profile to see your user info

## 🔧 Common Issues & Solutions

### "AADSTS50011: Reply URL mismatch"
**Solution**: Double-check that the redirect URI in your app registration exactly matches `http://localhost:3000/auth/callback`

### "AADSTS70002: Error validating credentials"
**Solution**: 
- Verify your CLIENT_SECRET is correct
- Check if the client secret has expired
- Make sure you copied the secret VALUE, not the Secret ID

### "AADSTS90014: The required field 'scope' is missing"
**Solution**: This usually resolves itself, but try clearing browser cache and cookies

### Authentication works but user info is missing
**Solution**: 
- Check that ID tokens are enabled in Authentication settings
- Verify the 'user.read' scope is being requested

### "Cannot GET /auth/callback"
**Solution**: 
- Make sure your Express server is running
- Check that the callback route is properly configured in app.js

## 🎉 Success Checklist

After completing setup, you should be able to:
- [ ] Visit http://localhost:3000 and see the homepage
- [ ] Click "Sign In with Microsoft" and be redirected to Microsoft login
- [ ] Sign in successfully and return to your app
- [ ] See your name displayed on the homepage
- [ ] Access the /profile page and see your user information
- [ ] Sign out and be logged out of your session

## Next Steps

Once your app is working locally:

1. **Deploy to Azure**: Follow the deployment instructions in README.md
2. **Update App Registration**: Add production redirect URIs when deploying
3. **Security**: Use Azure Key Vault for production secrets
4. **Features**: Add role-based access control (RBAC) if needed

## 📞 Need Help?

If you encounter issues:
1. Check the [Troubleshooting section](README.md#troubleshooting) in README.md
2. Review the [Microsoft Entra ID documentation](https://docs.microsoft.com/en-us/azure/active-directory/develop/)
3. Check the browser developer console for error messages
4. Verify all environment variables are set correctly
