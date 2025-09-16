require('dotenv').config();
const fetch = require('node-fetch');

console.log('🔍 Copilot Studio Direct Line Integration Diagnostic');
console.log('---------------------------------------------------');

// Check environment variables
console.log('\n📋 Configuration Check:');
const directLineSecret = process.env.COPILOT_STUDIO_DIRECT_LINE_SECRET;
const botId = process.env.COPILOT_STUDIO_BOT_ID;

console.log(`Direct Line Secret: ${directLineSecret ? '✅ Configured' : '❌ Missing'}`);
console.log(`Bot ID: ${botId || 'Not configured (optional)'}`);

// Test Direct Line connectivity
async function testDirectLine() {
    console.log('\n🔌 Direct Line Connectivity Test:');
    
    if (!directLineSecret) {
        console.log('❌ Cannot test: Direct Line secret not configured');
        return false;
    }
    
    try {
        console.log('Attempting to generate Direct Line token...');
        const response = await fetch('https://directline.botframework.com/v3/directline/tokens/generate', {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${directLineSecret}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ user: { id: 'diagnostic-test-user' } })
        });
        
        if (response.ok) {
            const data = await response.json();
            console.log('✅ Success! Token generated');
            console.log(`   Token: ${data.token.substring(0, 15)}...`);
            console.log(`   Expires in: ${data.expires_in} seconds`);
            return true;
        } else {
            console.log(`❌ Failed to generate token. Status: ${response.status}`);
            const errorText = await response.text();
            try {
                const errorJson = JSON.parse(errorText);
                console.log('   Error details:', errorJson);
            } catch {
                console.log(`   Response: ${errorText.substring(0, 200)}`);
            }
            return false;
        }
    } catch (error) {
        console.log(`❌ Error: ${error.message}`);
        return false;
    }
}

// Version check
console.log('\n📚 Library Versions:');
try {
    const packageJson = require('./package.json');
    const directLineVersion = packageJson.dependencies['botframework-directlinejs'] || 'Not installed';
    console.log(`botframework-directlinejs: ${directLineVersion}`);
    
    console.log('\n💡 Recommended Versions:');
    console.log('- botframework-directlinejs: ^0.15.6 (current stable)');
    console.log('- Web Chat CDN: https://cdn.botframework.com/botframework-webchat/latest/webchat.js');
} catch (error) {
    console.log(`Error reading package.json: ${error.message}`);
}

// Check bot webhook availability (if botId provided)
async function checkBotAvailability() {
    if (!botId) {
        console.log('\n🤖 Bot Availability: Cannot check - Bot ID not configured');
        return;
    }
    
    console.log('\n🤖 Bot Availability:');
    console.log(`Checking Copilot Studio bot: ${botId}`);
    console.log('NOTE: This is a basic check. A response means the service is available,');
    console.log('but doesn\'t guarantee the bot is properly configured.');
    
    try {
        // This is just a basic availability check
        const response = await fetch('https://copilotstudio.microsoft.com/api/health', {
            method: 'GET'
        });
        
        if (response.ok) {
            console.log('✅ Copilot Studio service is available');
        } else {
            console.log(`❌ Copilot Studio service returned status: ${response.status}`);
        }
    } catch (error) {
        console.log(`❌ Error checking bot availability: ${error.message}`);
    }
}

// Run all checks
async function runDiagnostic() {
    const directLineWorks = await testDirectLine();
    await checkBotAvailability();
    
    console.log('\n📋 Diagnostic Summary:');
    console.log(`Direct Line Connectivity: ${directLineWorks ? '✅ Working' : '❌ Failed'}`);
    
    console.log('\n🔧 Troubleshooting Tips:');
    if (!directLineWorks) {
        console.log('1. Regenerate your Direct Line secret in Copilot Studio');
        console.log('2. Ensure your bot is published and the Direct Line channel is enabled');
        console.log('3. Check network connectivity between your app and Direct Line services');
        console.log('4. Try updating botframework-directlinejs to the latest version');
    } else {
        console.log('If you\'re still experiencing 502 errors in the browser, try:');
        console.log('1. Testing bot directly in Copilot Studio to ensure it\'s responding');
        console.log('2. Clearing browser cache and cookies');
        console.log('3. Adding a delay between Direct Line token acquisition and first message');
        console.log('4. Checking for browser console errors related to CORS or SSL');
    }
}

runDiagnostic().catch(console.error);
