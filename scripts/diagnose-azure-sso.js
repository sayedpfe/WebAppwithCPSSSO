require('dotenv').config();
const fetch = require('node-fetch');
const { ConfidentialClientApplication } = require('@azure/msal-node');
const crypto = require('crypto');

/**
 * This script diagnoses Azure Entra ID token exchange issues between web app and bot:
 * 1. Authenticates with Azure Entra ID
 * 2. Attempts to acquire a token for the bot scope using silent flow
 * 3. Verifies the acquired token
 * 
 * To run: node scripts/diagnose-azure-sso.js
 */

// MSAL Configuration
const msalConfig = {
    auth: {
        clientId: process.env.CLIENT_ID,
        clientSecret: process.env.CLIENT_SECRET,
        authority: `https://login.microsoftonline.com/${process.env.TENANT_ID}`
    },
    system: {
        loggerOptions: {
            loggerCallback(loglevel, message, containsPii) {
                console.log(message);
            },
            piiLoggingEnabled: false,
            logLevel: 'Info',
        }
    }
};

// Initialize MSAL
const cca = new ConfidentialClientApplication(msalConfig);

// Helper: build a deterministic user ID (like in the main app)
function deriveUserId(account) {
    if (!account) return 'anonymous';
    return 'user_' + crypto.createHash('sha256').update(account.homeAccountId).digest('hex').substring(0, 32);
}

async function diagnoseAzureSso() {
    console.log('🔍 Starting Azure SSO diagnostic test...');
    
    // Check basic configuration
    console.log('\n📋 CHECKING CONFIGURATION:');
    console.log(`   Client ID: ${process.env.CLIENT_ID ? '✅ Configured' : '❌ Missing'}`);
    console.log(`   Client Secret: ${process.env.CLIENT_SECRET ? '✅ Configured' : '❌ Missing'}`);
    console.log(`   Tenant ID: ${process.env.TENANT_ID ? '✅ Configured' : '❌ Missing'}`);
    console.log(`   Bot Client ID: ${process.env.BOT_CLIENT_ID ? '✅ Configured' : '❌ Missing'}`);
    console.log(`   Bot Client Secret: ${process.env.BOT_CLIENT_SECRET ? '✅ Configured' : '❌ Missing'}`);
    
    if (!process.env.CLIENT_ID || !process.env.CLIENT_SECRET || !process.env.TENANT_ID) {
        console.error('❌ Basic configuration is missing. Please check your .env file.');
        return;
    }
    
    // Step 1: Get a token for Microsoft Graph
    console.log('\n📍 STEP 1: Acquiring token for Microsoft Graph');
    try {
        // Use client credentials flow (since we can't do interactive auth in script)
        const graphTokenResponse = await cca.acquireTokenByClientCredential({
            scopes: ['https://graph.microsoft.com/.default']
        });
        
        console.log(`✅ Graph token acquired successfully`);
        
        // Step 2: Attempt to acquire a token for the bot scope
        if (process.env.BOT_CLIENT_ID) {
            console.log('\n📍 STEP 2: Acquiring token for Bot API scope');
            const botScope = `api://${process.env.BOT_CLIENT_ID}/.default`;
            
            try {
                const botTokenResponse = await cca.acquireTokenByClientCredential({
                    scopes: [botScope]
                });
                
                console.log(`✅ Bot API token acquired successfully`);
                console.log(`   Token starts with: ${botTokenResponse.accessToken.substring(0, 15)}...`);
                console.log(`   Token expires: ${new Date(botTokenResponse.expiresOn).toISOString()}`);
                
                // Step 3: Verify the token with a sample call (if we had an endpoint)
                console.log('\n📍 STEP 3: Token verification');
                console.log('ℹ️ For a complete test, you would need to verify this token with the bot service.');
                console.log('ℹ️ For now, we can confirm that token acquisition was successful.');
                
            } catch (botTokenError) {
                console.error('❌ Failed to acquire Bot API token:');
                console.error(`   Error: ${botTokenError.errorCode || botTokenError.message}`);
                
                if (botTokenError.errorCode === 'invalid_client') {
                    console.error('   This usually means the Bot Client ID is incorrect or the Web App does not have permission.');
                    console.error('   Check that the Bot Client ID is correct and that the Web App is registered as an allowed client.');
                } else if (botTokenError.errorCode === 'invalid_scope') {
                    console.error('   This usually means the Bot API scope is not correctly defined or exposed.');
                    console.error('   Check that the Bot has exposed the "access_as_user" scope and it\'s properly configured.');
                }
                
                // Provide detailed guidance
                console.log('\n🔧 TROUBLESHOOTING STEPS:');
                console.log('1. Verify Bot Client ID is correct in your .env file');
                console.log('2. Ensure the Bot app registration has exposed an API with scope "access_as_user"');
                console.log('3. Ensure the Web App is added as an authorized client in the Bot app registration\'s Expose an API section');
                console.log('4. Check that proper admin consent has been granted for the API permissions');
            }
        } else {
            console.log('\n⚠️ Bot Client ID not configured. Skipping Bot API token acquisition test.');
            console.log('   To test Bot API token acquisition, set BOT_CLIENT_ID and BOT_CLIENT_SECRET in your .env file.');
        }
        
    } catch (graphTokenError) {
        console.error('❌ Failed to acquire Microsoft Graph token:');
        console.error(`   Error: ${graphTokenError.errorCode || graphTokenError.message}`);
        
        // Provide guidance for common issues
        if (graphTokenError.errorCode === 'invalid_client') {
            console.error('   This usually means the Client ID or Client Secret is incorrect.');
            console.error('   Double-check these values in your .env file.');
        } else if (graphTokenError.errorCode === 'invalid_request') {
            console.error('   This usually means there\'s something wrong with the request format.');
            console.error('   Check that the Tenant ID is correct.');
        }
    }
    
    // Step 4: Test Direct Line token generation
    if (process.env.COPILOT_STUDIO_DIRECT_LINE_SECRET) {
        console.log('\n📍 STEP 4: Testing Direct Line token generation');
        try {
            const userId = 'diagnostic-user-id';
            const response = await fetch('https://directline.botframework.com/v3/directline/tokens/generate', {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${process.env.COPILOT_STUDIO_DIRECT_LINE_SECRET}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ user: { id: userId } })
            });
            
            if (response.ok) {
                const tokenData = await response.json();
                console.log('✅ Direct Line token generated successfully');
                console.log(`   Token starts with: ${tokenData.token.substring(0, 15)}...`);
                console.log(`   Token expires in: ${tokenData.expires_in} seconds`);
            } else {
                const errorText = await response.text();
                console.error(`❌ Direct Line token generation failed: ${response.status}`);
                console.error(`   Error: ${errorText}`);
                console.error('   Check that your COPILOT_STUDIO_DIRECT_LINE_SECRET is correct.');
            }
        } catch (directLineError) {
            console.error('❌ Error during Direct Line token test:', directLineError.message);
        }
    } else {
        console.log('\n⚠️ COPILOT_STUDIO_DIRECT_LINE_SECRET not configured. Skipping Direct Line token test.');
        console.log('   To test Direct Line token generation, set COPILOT_STUDIO_DIRECT_LINE_SECRET in your .env file.');
    }
    
    console.log('\n🏁 Azure SSO diagnostic test completed.');
}

diagnoseAzureSso();
