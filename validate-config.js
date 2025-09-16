#!/usr/bin/env node

require('dotenv').config();

console.log('🔍 Azure Entra ID Configuration Validator\n');

const requiredEnvVars = [
    'CLIENT_ID',
    'CLIENT_SECRET', 
    'TENANT_ID',
    'REDIRECT_URI',
    'POST_LOGOUT_REDIRECT_URI',
    'SESSION_SECRET'
];

let allValid = true;
const issues = [];

console.log('Checking environment variables...\n');

requiredEnvVars.forEach(varName => {
    const value = process.env[varName];
    
    if (!value) {
        console.log(`❌ ${varName}: Missing`);
        issues.push(`${varName} is not set`);
        allValid = false;
    } else if (value.includes('your_') || value.includes('_here')) {
        console.log(`⚠️  ${varName}: Contains placeholder value`);
        issues.push(`${varName} still has placeholder value`);
        allValid = false;
    } else {
        // Validate specific formats
        if (varName === 'CLIENT_ID' || varName === 'TENANT_ID') {
            const guidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
            if (!guidRegex.test(value)) {
                console.log(`⚠️  ${varName}: Invalid GUID format`);
                issues.push(`${varName} should be a valid GUID`);
                allValid = false;
            } else {
                console.log(`✅ ${varName}: Valid`);
            }
        } else if (varName === 'REDIRECT_URI' || varName === 'POST_LOGOUT_REDIRECT_URI') {
            try {
                new URL(value);
                console.log(`✅ ${varName}: Valid URL`);
            } catch {
                console.log(`⚠️  ${varName}: Invalid URL format`);
                issues.push(`${varName} should be a valid URL`);
                allValid = false;
            }
        } else {
            console.log(`✅ ${varName}: Set`);
        }
    }
});

console.log('\n' + '='.repeat(50));

if (allValid) {
    console.log('🎉 Configuration looks good!');
    console.log('\nNext steps:');
    console.log('1. Make sure your Azure Entra ID app registration is configured:');
    console.log(`   - Redirect URI: ${process.env.REDIRECT_URI}`);
    console.log(`   - Front-channel logout URL: ${process.env.POST_LOGOUT_REDIRECT_URI}`);
    console.log('2. Run "npm run dev" to start the development server');
    console.log('3. Visit http://localhost:3000 to test authentication');
} else {
    console.log('❌ Configuration issues found:');
    issues.forEach(issue => console.log(`   • ${issue}`));
    console.log('\nPlease fix these issues before running the application.');
}

console.log('\n🔗 Helpful Links:');
console.log('   Azure Portal: https://portal.azure.com');
console.log('   App Registrations: https://portal.azure.com/#blade/Microsoft_AAD_IAM/ActiveDirectoryMenuBlade/RegisteredApps');
process.exit(allValid ? 0 : 1);
