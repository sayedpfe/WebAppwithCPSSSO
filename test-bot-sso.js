#!/usr/bin/env node

const fs = require('fs');
require('dotenv').config();

console.log('🔍 Bot SSO Configuration Test\n');

// Check environment variables
const webAppId = process.env.CLIENT_ID;
const botAppId = process.env.BOT_CLIENT_ID;
const botSecret = process.env.BOT_CLIENT_SECRET;

console.log('📋 Configuration Summary:');
console.log(`   Web App Client ID: ${webAppId}`);
console.log(`   Bot App Client ID: ${botAppId}`);
console.log(`   Bot Secret Configured: ${botSecret ? '✅ Yes' : '❌ No'}`);
console.log(`   Different App IDs: ${webAppId !== botAppId ? '✅ Yes' : '❌ No (Problem!)'}`);

if (webAppId === botAppId) {
    console.log('\n❌ ERROR: Web App and Bot App have the same Client ID!');
    console.log('   You need to create a separate bot app registration.');
    process.exit(1);
}

if (!botSecret || botSecret === 'your_bot_app_client_secret_here') {
    console.log('\n❌ ERROR: Bot Client Secret not configured!');
    console.log('   Please update BOT_CLIENT_SECRET in .env file.');
    process.exit(1);
}

console.log('\n✅ Configuration looks correct!');
console.log('\n🧪 Testing Steps:');
console.log('1. Sign into http://localhost:3000');
console.log('2. Visit http://localhost:3000/copilot-studio');
console.log('3. Look for console message: "Performing On-Behalf-Of token exchange for bot..."');
console.log('4. Bot should authenticate automatically without login prompts');

console.log('\n🔍 Debug Information:');
console.log('   - Check browser console (F12) for SSO messages');
console.log('   - Look for "🔐 Detected sign-in request, initiating automatic SSO..."');
console.log('   - Should see "✅ SSO token sent successfully"');
console.log('   - Server logs will show "Performing On-Behalf-Of token exchange for bot..."');
