require('dotenv').config();
const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');
const readline = require('readline');

/**
 * This script provides a convenient way to:
 * 1. Run diagnostic checks on the configuration
 * 2. Start the application
 * 
 * To run: node scripts/launch.js
 */

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

// ANSI color codes for better output
const colors = {
    reset: '\x1b[0m',
    bright: '\x1b[1m',
    dim: '\x1b[2m',
    red: '\x1b[31m',
    green: '\x1b[32m',
    yellow: '\x1b[33m',
    blue: '\x1b[34m',
    magenta: '\x1b[35m',
    cyan: '\x1b[36m',
    white: '\x1b[37m',
    bg: {
        black: '\x1b[40m',
        red: '\x1b[41m',
        green: '\x1b[42m',
        yellow: '\x1b[43m',
        blue: '\x1b[44m',
        magenta: '\x1b[45m',
        cyan: '\x1b[46m',
        white: '\x1b[47m'
    }
};

function checkEnvFile() {
    const envPath = path.join(__dirname, '..', '.env');
    if (!fs.existsSync(envPath)) {
        console.log(`${colors.red}❌ .env file not found!${colors.reset}`);
        console.log(`${colors.yellow}Please create a .env file in the project root with the required configuration.${colors.reset}`);
        console.log(`You can copy .env.example as a starting point.`);
        return false;
    }
    
    console.log(`${colors.green}✅ .env file found${colors.reset}`);
    return true;
}

function checkRequiredEnvVars() {
    const required = [
        { name: 'CLIENT_ID', description: 'Web App Azure Entra ID Client ID' },
        { name: 'CLIENT_SECRET', description: 'Web App Azure Entra ID Client Secret' },
        { name: 'TENANT_ID', description: 'Azure Entra ID Tenant ID' },
        { name: 'REDIRECT_URI', description: 'Auth Redirect URI (e.g., http://localhost:3000/auth/callback)' },
        { name: 'POST_LOGOUT_REDIRECT_URI', description: 'Post-Logout Redirect URI' }
    ];
    
    const optional = [
        { name: 'BOT_CLIENT_ID', description: 'Bot App Registration Client ID (for SSO)' },
        { name: 'BOT_CLIENT_SECRET', description: 'Bot App Registration Client Secret (for SSO)' },
        { name: 'COPILOT_STUDIO_DIRECT_LINE_SECRET', description: 'Copilot Studio Direct Line Secret' },
        { name: 'COPILOT_STUDIO_BOT_ID', description: 'Copilot Studio Bot/Agent ID' }
    ];
    
    console.log(`\n${colors.bright}${colors.white}${colors.bg.blue} Checking Configuration ${colors.reset}\n`);
    
    let allRequiredPresent = true;
    
    console.log(`${colors.bright}Required Environment Variables:${colors.reset}`);
    required.forEach(({ name, description }) => {
        if (!process.env[name]) {
            console.log(`${colors.red}❌ ${name}${colors.reset}: Missing (${description})`);
            allRequiredPresent = false;
        } else {
            const value = process.env[name];
            const displayValue = value.substring(0, 8) + '...' + value.substring(value.length - 4);
            console.log(`${colors.green}✅ ${name}${colors.reset}: ${displayValue} (${description})`);
        }
    });
    
    console.log(`\n${colors.bright}Optional Environment Variables:${colors.reset}`);
    optional.forEach(({ name, description }) => {
        if (!process.env[name]) {
            console.log(`${colors.yellow}⚠️ ${name}${colors.reset}: Not set (${description})`);
        } else {
            const value = process.env[name];
            const displayValue = value.substring(0, 5) + '...' + value.substring(value.length - 3);
            console.log(`${colors.green}✅ ${name}${colors.reset}: ${displayValue} (${description})`);
        }
    });
    
    return allRequiredPresent;
}

function runDiagnostics(callback) {
    console.log(`\n${colors.bright}${colors.white}${colors.bg.magenta} Running Diagnostics ${colors.reset}\n`);
    
    // Check Direct Line connectivity
    if (process.env.COPILOT_STUDIO_DIRECT_LINE_SECRET) {
        console.log(`${colors.cyan}Testing Direct Line connectivity...${colors.reset}`);
        
        const directLineScript = path.join(__dirname, 'diagnose-direct-line.js');
        const directLineProcess = exec(`node ${directLineScript}`, (error, stdout, stderr) => {
            console.log(stdout);
            if (stderr) {
                console.error(`${colors.red}${stderr}${colors.reset}`);
            }
            
            // Test Azure SSO if bot client is configured
            if (process.env.BOT_CLIENT_ID && process.env.BOT_CLIENT_SECRET) {
                console.log(`${colors.cyan}Testing Azure SSO token exchange...${colors.reset}`);
                
                const ssoScript = path.join(__dirname, 'diagnose-azure-sso.js');
                const ssoProcess = exec(`node ${ssoScript}`, (error, stdout, stderr) => {
                    console.log(stdout);
                    if (stderr) {
                        console.error(`${colors.red}${stderr}${colors.reset}`);
                    }
                    
                    callback();
                });
            } else {
                callback();
            }
        });
    } else {
        callback();
    }
}

function startApplication() {
    console.log(`\n${colors.bright}${colors.white}${colors.bg.green} Starting Application ${colors.reset}\n`);
    
    const app = exec('npm start', (error, stdout, stderr) => {
        if (error) {
            console.error(`${colors.red}Error starting application: ${error.message}${colors.reset}`);
            return;
        }
        if (stderr) {
            console.error(`${colors.red}${stderr}${colors.reset}`);
        }
    });
    
    app.stdout.on('data', (data) => {
        console.log(data.toString().trim());
    });
    
    app.stderr.on('data', (data) => {
        console.error(`${colors.red}${data.toString().trim()}${colors.reset}`);
    });
    
    return app;
}

function showMenu() {
    console.log(`\n${colors.bright}${colors.white}${colors.bg.blue} Azure Entra ID Web App Launcher ${colors.reset}\n`);
    console.log(`${colors.bright}Choose an option:${colors.reset}`);
    console.log(`${colors.cyan}1.${colors.reset} Start the application`);
    console.log(`${colors.cyan}2.${colors.reset} Run diagnostics`);
    console.log(`${colors.cyan}3.${colors.reset} Run Direct Line diagnostic test`);
    console.log(`${colors.cyan}4.${colors.reset} Run Azure SSO diagnostic test`);
    console.log(`${colors.cyan}0.${colors.reset} Exit`);
    
    rl.question(`\n${colors.bright}Enter your choice (1-4): ${colors.reset}`, (answer) => {
        switch (answer.trim()) {
            case '1':
                startApplication();
                console.log(`\n${colors.green}✅ Application started at http://localhost:${process.env.PORT || 3000}${colors.reset}`);
                console.log(`Press Ctrl+C to stop the application`);
                break;
            case '2':
                runDiagnostics(() => {
                    console.log(`\n${colors.green}✅ Diagnostics completed${colors.reset}`);
                    showMenu();
                });
                break;
            case '3':
                console.log(`${colors.cyan}Running Direct Line diagnostic test...${colors.reset}`);
                const directLineScript = path.join(__dirname, 'diagnose-direct-line.js');
                const directLineProcess = exec(`node ${directLineScript}`, (error, stdout, stderr) => {
                    console.log(stdout);
                    if (stderr) {
                        console.error(`${colors.red}${stderr}${colors.reset}`);
                    }
                    showMenu();
                });
                break;
            case '4':
                console.log(`${colors.cyan}Running Azure SSO diagnostic test...${colors.reset}`);
                const ssoScript = path.join(__dirname, 'diagnose-azure-sso.js');
                const ssoProcess = exec(`node ${ssoScript}`, (error, stdout, stderr) => {
                    console.log(stdout);
                    if (stderr) {
                        console.error(`${colors.red}${stderr}${colors.reset}`);
                    }
                    showMenu();
                });
                break;
            case '0':
                console.log(`${colors.yellow}Exiting...${colors.reset}`);
                rl.close();
                process.exit(0);
                break;
            default:
                console.log(`${colors.red}Invalid choice. Please try again.${colors.reset}`);
                showMenu();
                break;
        }
    });
}

// Main execution
if (checkEnvFile() && checkRequiredEnvVars()) {
    showMenu();
} else {
    console.log(`\n${colors.red}Configuration check failed. Please fix the issues before continuing.${colors.reset}`);
    rl.close();
}

rl.on('close', () => {
    process.exit(0);
});
