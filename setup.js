#!/usr/bin/env node

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

console.log('🚀 Azure Entra ID Web App Setup Helper\n');

// Check if .env already exists
const envPath = path.join(__dirname, '.env');
const envExamplePath = path.join(__dirname, '.env.example');

if (fs.existsSync(envPath)) {
    console.log('⚠️  .env file already exists. Backup created as .env.backup');
    fs.copyFileSync(envPath, path.join(__dirname, '.env.backup'));
}

// Generate a random session secret
const sessionSecret = crypto.randomBytes(32).toString('hex');

console.log('Generated secure session secret ✅');
console.log(`SESSION_SECRET=${sessionSecret}\n`);

// Copy .env.example to .env and replace session secret
if (fs.existsSync(envExamplePath)) {
    let envContent = fs.readFileSync(envExamplePath, 'utf8');
    envContent = envContent.replace(
        'SESSION_SECRET=your_random_session_secret_here_change_this_in_production',
        `SESSION_SECRET=${sessionSecret}`
    );
    
    fs.writeFileSync(envPath, envContent);
    console.log('✅ Created .env file from template');
} else {
    console.log('❌ .env.example not found. Creating basic .env file...');
    
    const basicEnv = `# Azure Entra ID Configuration - REPLACE WITH YOUR VALUES
CLIENT_ID=your_client_id_here
CLIENT_SECRET=your_client_secret_here
TENANT_ID=your_tenant_id_here
REDIRECT_URI=http://localhost:3000/auth/callback
POST_LOGOUT_REDIRECT_URI=http://localhost:3000

# Session Secret - Auto-generated
SESSION_SECRET=${sessionSecret}

# Environment
NODE_ENV=development
PORT=3000
`;
    
    fs.writeFileSync(envPath, basicEnv);
    console.log('✅ Created basic .env file');
}

console.log('\n📋 Next Steps:');
console.log('1. Edit .env file with your Azure Entra ID values:');
console.log('   - CLIENT_ID (from Azure Portal → App registrations → Your app → Overview)');
console.log('   - CLIENT_SECRET (from Certificates & secrets → Client secrets)');
console.log('   - TENANT_ID (from Azure Portal → App registrations → Your app → Overview)');
console.log('\n2. Run "npm install" to install dependencies');
console.log('3. Run "npm run dev" to start development server');
console.log('\n📖 See SETUP-GUIDE.md for detailed Azure Entra ID app registration instructions');

console.log('\n🔗 Quick Links:');
console.log('   Azure Portal: https://portal.azure.com');
console.log('   App Registrations: https://portal.azure.com/#blade/Microsoft_AAD_IAM/ActiveDirectoryMenuBlade/RegisteredApps');
