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

// Test full conversation flow
async function testConversation() {
    console.log('\n💬 Conversation Flow Test:');
    
    if (!directLineSecret) {
        console.log('⚠️ Skipping conversation test - Direct Line secret not configured');
        return;
    }
    
    try {
        // Step 1: Generate token
        const tokenResponse = await fetch('https://directline.botframework.com/v3/directline/tokens/generate', {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${directLineSecret}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ 
                user: { 
                    id: 'diagnostic-test-user',
                    name: 'Diagnostic User'
                }
            })
        });
        
        if (!tokenResponse.ok) {
            console.log(`❌ Token generation failed: ${tokenResponse.status}`);
            return;
        }
        
        const tokenData = await tokenResponse.json();
        const token = tokenData.token;
        
        // Step 2: Start conversation
        const conversationResponse = await fetch('https://directline.botframework.com/v3/directline/conversations', {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });
        
        if (!conversationResponse.ok) {
            console.log(`❌ Conversation creation failed: ${conversationResponse.status}`);
            return;
        }
        
        const conversationData = await conversationResponse.json();
        console.log(`✅ Conversation created: ${conversationData.conversationId}`);
        
        // Step 3: Send test message
        const messageResponse = await fetch(`https://directline.botframework.com/v3/directline/conversations/${conversationData.conversationId}/activities`, {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                type: 'message',
                from: { id: 'diagnostic-test-user', name: 'Diagnostic User' },
                text: 'Hello, this is a diagnostic test message'
            })
        });
        
        if (messageResponse.ok) {
            console.log('✅ Test message sent successfully');
        } else {
            console.log(`⚠️ Message sending failed: ${messageResponse.status}`);
        }
        
    } catch (error) {
        console.log(`❌ Conversation test error: ${error.message}`);
    }
}

// Run all checks
async function runDiagnostic() {
    const directLineWorks = await testDirectLine();
    if (directLineWorks) {
        await testConversation();
    }
    
    console.log('\n📋 Diagnostic Summary:');
    console.log(`Direct Line Connectivity: ${directLineWorks ? '✅ Working' : '❌ Failed'}`);
    
    console.log('\n🔧 Troubleshooting Tips:');
    if (!directLineWorks) {
        console.log('1. Regenerate your Direct Line secret in Copilot Studio');
        console.log('2. Ensure your bot is published and the Direct Line channel is enabled');
        console.log('3. Check network connectivity between your app and Direct Line services');
        console.log('4. Verify environment variables are loaded correctly');
    } else {
        console.log('If you\'re still experiencing 502 errors in the browser, try:');
        console.log('1. Testing bot directly in Copilot Studio to ensure it\'s responding');
        console.log('2. Clearing browser cache and cookies');
        console.log('3. Adding a delay between Direct Line token acquisition and first message');
        console.log('4. Checking for browser console errors related to CORS or SSL');
    }
}

runDiagnostic().catch(console.error);
