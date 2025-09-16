#!/usr/bin/env node

const { ConfidentialClientApplication } = require('@azure/msal-node');
require('dotenv').config();

console.log('🔍 Azure App Registration Configuration Verification\n');

// Configuration summary
console.log('📋 Current Configuration:');
console.log(`   Web App ID: ${process.env.CLIENT_ID}`);
console.log(`   Bot App ID: ${process.env.BOT_CLIENT_ID}`);
console.log(`   Tenant ID: ${process.env.TENANT_ID}`);
console.log(`   Expected Scope: api://${process.env.BOT_CLIENT_ID}/access_as_user\n`);

// Create MSAL instances
const botMsalConfig = {
    auth: {
        clientId: process.env.BOT_CLIENT_ID,
        clientSecret: process.env.BOT_CLIENT_SECRET,
        authority: `https://login.microsoftonline.com/${process.env.TENANT_ID}`
    }
};

const webMsalConfig = {
    auth: {
        clientId: process.env.CLIENT_ID,
        clientSecret: process.env.CLIENT_SECRET,
        authority: `https://login.microsoftonline.com/${process.env.TENANT_ID}`
    }
};

const botApp = new ConfidentialClientApplication(botMsalConfig);
const webApp = new ConfidentialClientApplication(webMsalConfig);

async function verifyAppRegistrations() {
    let successCount = 0;
    let totalChecks = 0;
    
    console.log('🧪 Testing Bot App (used for Copilot Studio SSO)...');
    totalChecks++;
    try {
        const botResult = await botApp.acquireTokenByClientCredential({
            scopes: ['https://graph.microsoft.com/.default']
        });
        console.log('✅ Bot app credentials are valid');
        successCount++;
    } catch (error) {
        console.log('❌ Bot app credentials invalid');
        console.log(`   Error: ${error.errorCode} - ${error.errorMessage?.substring(0, 200)}`);
        console.log('   Fix: Verify BOT_CLIENT_ID and BOT_CLIENT_SECRET in .env file');
    }
    
    console.log('\n🧪 Testing Web App (used for web authentication)...');
    totalChecks++;
    try {
        const webResult = await webApp.acquireTokenByClientCredential({
            scopes: ['https://graph.microsoft.com/.default']
        });
        console.log('✅ Web app credentials are valid');
        successCount++;
    } catch (error) {
        console.log('❌ Web app credentials invalid');
        console.log(`   Error: ${error.errorCode} - ${error.errorMessage?.substring(0, 200)}`);
        console.log('   Fix: Verify CLIENT_ID and CLIENT_SECRET in .env file');
    }
    
    console.log('\n🧪 Verifying app registration configuration...');
    
    // Generate direct Azure portal links
    const tenantPortalUrl = `https://portal.azure.com/#blade/Microsoft_AAD_RegisteredApps/ApplicationMenuBlade/Overview/appId`;
    const webAppPortalUrl = `${tenantPortalUrl}/${process.env.CLIENT_ID}/isMSAApp/`;
    const botAppPortalUrl = `${tenantPortalUrl}/${process.env.BOT_CLIENT_ID}/isMSAApp/`;
    
    console.log('\n📝 CRITICAL AZURE PORTAL ACTIONS:');
    console.log('1. Bot App Registration:');
    console.log(`   URL: ${botAppPortalUrl}`);
    console.log('   ➤ Go to "Expose an API" section');
    console.log(`   ➤ Set Application ID URI to: api://${process.env.BOT_CLIENT_ID}`);
    console.log('   ➤ Add scope named "access_as_user"');
    console.log('   ➤ Ensure Admin+User consent is enabled');
    
    console.log('\n2. Web App Registration:');
    console.log(`   URL: ${webAppPortalUrl}`);
    console.log('   ➤ Go to "API permissions" section');
    console.log(`   ➤ Add permission: api://${process.env.BOT_CLIENT_ID}/access_as_user`);
    console.log('   ➤ Click "Grant admin consent"');
    
    console.log('\n3. Copilot Studio Configuration:');
    console.log('   ➤ Open your Copilot Studio environment');
    console.log('   ➤ Go to Settings → Security → Authentication');
    console.log('   ➤ Provider: Microsoft Entra ID v2');
    console.log(`   ➤ Client ID: ${process.env.BOT_CLIENT_ID}`);
    console.log('   ➤ Client Secret: [Your bot client secret]');
    console.log('   ➤ Token Exchange URL: http://localhost:3000/api/copilot/token-exchange');
    console.log('   ➤ Scopes: openid profile User.Read');
    
    console.log(`\n📊 Checks Passed: ${successCount}/${totalChecks}`);
    
    console.log('\n🔄 NEXT STEPS:');
    console.log('1. Make all Azure portal changes above');
    console.log('2. Run the app: node app.js');
    console.log('3. Sign in at http://localhost:3000');
    console.log('4. Visit http://localhost:3000/copilot-studio');
    console.log('5. Observe console logs for SSO token exchange');
}

verifyAppRegistrations().catch(console.error);
