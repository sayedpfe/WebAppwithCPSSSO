require('dotenv').config();
const { ConfidentialClientApplication } = require('@azure/msal-node');

// Test script to verify bot app registration
async function verifyBotAuth() {
    console.log('🔍 Verifying Bot App Authentication...\n');
    
    console.log('📋 Configuration:');
    console.log(`   Bot Client ID: ${process.env.BOT_CLIENT_ID}`);
    console.log(`   Tenant ID: ${process.env.TENANT_ID}`);
    console.log(`   Bot Secret: ${process.env.BOT_CLIENT_SECRET ? '***configured***' : 'NOT SET'}\n`);
    
    const botMsalConfig = {
        auth: {
            clientId: process.env.BOT_CLIENT_ID,
            clientSecret: process.env.BOT_CLIENT_SECRET,
            authority: `https://login.microsoftonline.com/${process.env.TENANT_ID}`,
        }
    };
    
    const botMsal = new ConfidentialClientApplication(botMsalConfig);
    
    // Test 1: Client Credentials Flow (basic authentication)
    console.log('🧪 Test 1: Client Credentials Flow');
    try {
        const clientCredentialRequest = {
            scopes: ['https://graph.microsoft.com/.default'],
        };
        
        const response = await botMsal.acquireTokenByClientCredential(clientCredentialRequest);
        console.log('✅ Client Credentials: SUCCESS - Bot app can authenticate');
        console.log(`   Access Token: ${response.accessToken.substring(0, 50)}...`);
    } catch (error) {
        console.log('❌ Client Credentials: FAILED');
        console.log(`   Error: ${error.message}`);
        console.log(`   This means the BOT_CLIENT_ID or BOT_CLIENT_SECRET is incorrect`);
        return false;
    }
    
    // Test 2: Check if API scope is exposed
    console.log('\n🧪 Test 2: API Scope Configuration');
    const expectedScope = `api://${process.env.BOT_CLIENT_ID}/access_as_user`;
    console.log(`   Expected Scope: ${expectedScope}`);
    console.log('   ⚠️  Manual Check Required: Verify this scope exists in Azure Portal');
    
    return true;
}

// Run verification
verifyBotAuth()
    .then(success => {
        if (success) {
            console.log('\n🎉 Bot authentication verification completed!');
            console.log('\n📝 Next Steps:');
            console.log('1. Verify the API scope exists in Azure Portal');
            console.log('2. Ensure web app has permission to bot app scope');
            console.log('3. Grant admin consent for the permissions');
        } else {
            console.log('\n🚨 Fix bot app configuration before proceeding');
        }
        process.exit(0);
    })
    .catch(error => {
        console.error('💥 Verification failed:', error);
        process.exit(1);
    });
