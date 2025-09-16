const { ConfidentialClientApplication } = require('@azure/msal-node');
require('dotenv').config();

console.log('🔍 Azure App Registration Configuration Check\n');

// Configuration summary
console.log('📋 Configuration Summary:');
console.log(`   Web App ID: ${process.env.CLIENT_ID}`);
console.log(`   Bot App ID: ${process.env.BOT_CLIENT_ID}`);
console.log(`   Tenant ID: ${process.env.TENANT_ID}`);
console.log(`   Expected Scope: api://${process.env.BOT_CLIENT_ID}/access_as_user\n`);

// Create MSAL instances
const botClient = new ConfidentialClientApplication({
    auth: {
        clientId: process.env.BOT_CLIENT_ID,
        clientSecret: process.env.BOT_CLIENT_SECRET,
        authority: `https://login.microsoftonline.com/${process.env.TENANT_ID}`
    }
});

const webClient = new ConfidentialClientApplication({
    auth: {
        clientId: process.env.CLIENT_ID,
        clientSecret: process.env.CLIENT_SECRET,
        authority: `https://login.microsoftonline.com/${process.env.TENANT_ID}`
    }
});

async function testCredentials() {
    console.log('🔐 Testing Credentials...');
    
    // Test Bot App
    try {
        const botResult = await botClient.acquireTokenByClientCredential({
            scopes: ['https://graph.microsoft.com/.default']
        });
        console.log('✅ Bot App Credentials: SUCCESS');
        console.log(`   Access Token: ${botResult.accessToken.substring(0, 50)}...`);
    } catch (error) {
        console.log('❌ Bot App Credentials: FAILED');
        console.log(`   Error: ${error.errorCode} - ${error.errorMessage?.substring(0, 200)}...`);
    }
    
    // Test Web App
    try {
        const webResult = await webClient.acquireTokenByClientCredential({
            scopes: ['https://graph.microsoft.com/.default']
        });
        console.log('✅ Web App Credentials: SUCCESS');
        console.log(`   Access Token: ${webResult.accessToken.substring(0, 50)}...`);
    } catch (error) {
        console.log('❌ Web App Credentials: FAILED');
        console.log(`   Error: ${error.errorCode} - ${error.errorMessage?.substring(0, 200)}...`);
    }

    console.log('\n🔍 Analysis of Current Issue:');
    console.log('   The AADSTS50013 error suggests a problem with API permissions.');
    console.log('   Even though you said the API scope exists, there may be configuration issues:');
    console.log('');
    console.log('   🎯 CRITICAL CHECKS NEEDED:');
    console.log('   1. Bot App Registration (6809f0e4-47f7-4c25-b4d9-d6e1f73d1152):');
    console.log('      ➤ Go to Azure Portal → App registrations → Find this app');
    console.log('      ➤ Check "Expose an API" section');
    console.log('      ➤ Application ID URI should be: api://6809f0e4-47f7-4c25-b4d9-d6e1f73d1152');
    console.log('      ➤ Scope "access_as_user" should exist with "Admins and users" consent');
    console.log('');
    console.log('   2. Web App Registration (36fb7ab3-d881-4907-a1c9-8ebda5671716):');
    console.log('      ➤ Go to "API permissions" section');
    console.log('      ➤ Should have permission: api://6809f0e4-47f7-4c25-b4d9-d6e1f73d1152/access_as_user');
    console.log('      ➤ Admin consent status should be "Granted"');
    console.log('');
    console.log('   3. Token Exchange Specifics:');
    console.log('      ➤ The signature validation failure (AADSTS50013) usually means:');
    console.log('        - Permission exists but admin consent not granted');
    console.log('        - Application ID URI mismatch');
    console.log('        - Cross-app permission not properly configured');
    console.log('');
    console.log('   🚨 NEXT STEPS:');
    console.log('   1. Verify the exact Application ID URI in bot app registration');
    console.log('   2. Check if admin consent is actually granted (not just requested)');
    console.log('   3. Try revoking and re-granting permissions');
    console.log('   4. Ensure there are no duplicate or conflicting permissions');
}

testCredentials().catch(console.error);
