#!/usr/bin/env node

require('dotenv').config();

// Simple styling functions
const style = {
    bold: (text) => text,
    green: (text) => text,
    red: (text) => text,
    blue: (text) => text,
    yellow: (text) => text
};

console.log('\n🤖 Copilot Studio SSO Configuration Guide\n');

// Verify environment variables
const botClientId = process.env.BOT_CLIENT_ID;
const botClientSecret = process.env.BOT_CLIENT_SECRET;
const webClientId = process.env.CLIENT_ID;

console.log('📋 Verification:');
console.log(`Web App Client ID: ${webClientId ? '✓' : '✗'} ${webClientId || 'Not set'}`);
console.log(`Bot App Client ID: ${botClientId ? '✓' : '✗'} ${botClientId || 'Not set'}`);
console.log(`Bot Client Secret: ${botClientSecret ? '✓' : '✗'} ${botClientSecret ? '********' : 'Not set'}`);

if (!botClientId || !botClientSecret) {
    console.log('\n❌ ERROR: Missing bot credentials in .env file');
    console.log('Please set BOT_CLIENT_ID and BOT_CLIENT_SECRET');
    process.exit(1);
}

if (botClientId === webClientId) {
    console.log('\n❌ ERROR: Bot Client ID and Web Client ID are the same');
    console.log('You need separate app registrations for web app and bot.');
    console.log('Please follow the setup guide in BOT-SSO-SETUP.md');
    process.exit(1);
}

console.log('\n🔧 Copilot Studio Configuration Steps:');
console.log('1. Sign in to Microsoft Power Platform: https://make.powerapps.com');
console.log('2. Open your Copilot Studio environment');
console.log('3. Navigate to Settings → Security → Authentication');
console.log('4. Select "Authentication manually"');
console.log('5. For Service Provider, choose "Microsoft Entra ID v2"');

console.log('\n📝 Copy these exact values:');
console.log(`Client ID: ${botClientId}`);
console.log(`Client Secret: ${botClientSecret}`);
console.log(`Token Exchange URL: http://localhost:3000/api/copilot/token-exchange`);
console.log(`Scopes: openid profile User.Read`);

console.log('\n🔐 Azure Portal Configuration:');
console.log('1. Bot App Registration:');
console.log(`   - https://portal.azure.com/#blade/Microsoft_AAD_RegisteredApps/ApplicationMenuBlade/Overview/appId/${botClientId}`);
console.log('   - Verify "Expose an API" has scope "access_as_user"');
console.log('   - Verify Application ID URI is set');

console.log('\n2. Web App Registration:');
console.log(`   - https://portal.azure.com/#blade/Microsoft_AAD_RegisteredApps/ApplicationMenuBlade/Overview/appId/${webClientId}`);
console.log('   - Verify API Permissions includes the bot scope');
console.log('   - Ensure Admin Consent is granted');

console.log('\n✅ Testing:');
console.log('1. Run your application: node app.js');
console.log('2. Sign in at http://localhost:3000');
console.log('3. Navigate to http://localhost:3000/copilot-studio');
console.log('4. Watch console logs for successful token exchange');
