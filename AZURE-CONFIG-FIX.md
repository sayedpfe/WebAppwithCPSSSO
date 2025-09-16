# 🔧 Azure Configuration Verification Checklist

Based on the server logs, your bot app credentials are **CORRECT** ✅, but there are configuration issues in Azure Portal.

## 🎯 **Identified Issues**

The error `AADSTS50013: Assertion failed signature validation` indicates missing Azure configuration, NOT wrong credentials.

## ✅ **What's Working**
- Bot Client ID: `6809f0e4-47f7-4c25-b4d9-d6e1f73d1152` ✅
- Bot Client Secret: Correct ✅  
- Bot Authentication: Working ✅

## ❌ **What Needs Fixing**

### 1. Bot App Registration - Expose API Sconode scripts/launch.jspe

**Go to Azure Portal** → **App registrations** → **Find bot app: `6809f0e4-47f7-4c25-b4d9-d6e1f73d1152`**

1. **Expose an API** → **Add a scope**
2. **Application ID URI**: Should be `api://6809f0e4-47f7-4c25-b4d9-d6e1f73d1152`
3. **Scope name**: `access_as_user`
4. **Admin consent display name**: `Access bot as user`
5. **Admin consent description**: `Allow the application to access the bot on behalf of the signed-in user`
6. **User consent display name**: `Access bot as user`
7. **User consent description**: `Allow the application to access the bot on behalf of you`
8. **State**: **Enabled** ✅

### 2. Web App Registration - Add API Permission

**Go to your web app registration: `36fb7ab3-d881-4907-a1c9-8ebda5671716`**

1. **API permissions** → **Add a permission**
2. **My APIs** → **Find bot app by name or ID**
3. **Delegated permissions** → **Select `access_as_user`**
4. **Add permissions**

### 3. Grant Admin Consent

**In your web app registration permissions page:**

1. **Click "Grant admin consent"**
2. **Confirm the consent**
3. **Verify all permissions show "Granted" status**

## 🚀 **Quick Verification Commands**

After fixing Azure configuration, test the flow:

```bash
# 1. Restart your server
node app.js

# 2. Test the Copilot Studio page
# Navigate to: http://localhost:3000/copilot-studio

# 3. Check server logs for successful token exchange
```

## 📋 **Expected Success Logs**

After fixing configuration, you should see:
```
✅ On-Behalf-Of flow successful!
📝 Bot token acquired successfully
🎉 Token exchange completed
```

Instead of the current:
```
❌ On-Behalf-Of flow failed: ServerError: invalid_grant
```

## 🔍 **Debugging Steps**

If issues persist after Azure configuration:

1. **Check Application ID URI**: Should be exactly `api://6809f0e4-47f7-4c25-b4d9-d6e1f73d1152`
2. **Verify Scope Name**: Must be exactly `access_as_user` (case sensitive)
3. **Confirm Admin Consent**: All permissions must show "Granted for [Your Organization]"
4. **Wait 5-10 minutes**: Azure permissions can take time to propagate

---

**🎯 Priority**: Fix the "Expose an API" section in your bot app registration first - this is the most likely cause of the signature validation error.
