const fetch = require('node-fetch');

async function testCopilotStudioEnhanced() {
    try {
        console.log('Testing access to /copilot-studio-enhanced...');
        const response = await fetch('http://localhost:3000/copilot-studio-enhanced');
        
        console.log(`Status: ${response.status} ${response.statusText}`);
        
        if (response.status === 200) {
            console.log('Success! The page is accessible');
        } else if (response.status === 302) {
            console.log('Redirected to:', response.headers.get('location'));
            console.log('Note: This is normal if the route requires authentication');
        } else {
            console.log('Error: Unexpected status code');
            const text = await response.text();
            console.log('Response body preview:', text.substring(0, 500) + (text.length > 500 ? '...' : ''));
        }
    } catch (error) {
        console.error('Error testing endpoint:', error.message);
    }
}

testCopilotStudioEnhanced();
