require('dotenv').config();
const express = require('express');
const session = require('express-session');
const { ConfidentialClientApplication } = require('@azure/msal-node');
const path = require('path');
const exphbs = require('express-handlebars');
const crypto = require('crypto');
const fetch = require('node-fetch');

const app = express();
const port = process.env.PORT || 3000;

// Configure Handlebars
app.engine('handlebars', exphbs.engine({ 
    defaultLayout: 'main',
    partialsDir: path.join(__dirname, 'views/partials')
}));
app.set('view engine', 'handlebars');
app.set('views', path.join(__dirname, 'views'));

// Serve static files
app.use(express.static('public'));
app.use(express.json()); // for JSON POST bodies (token exchange etc.)

// Session configuration
app.use(session({
    secret: process.env.SESSION_SECRET || 'default-secret-change-this',
    resave: false,
    saveUninitialized: false,
    cookie: { 
        secure: false, // Set to true in production with HTTPS
        maxAge: 24 * 60 * 60 * 1000 // 24 hours
    }
}));

// Debug middleware to log session state
app.use((req, res, next) => {
    console.log(`🔍 [${new Date().toISOString()}] ${req.method} ${req.url}`);
    if (req.session) {
        console.log(`   Session ID: ${req.session.id.substring(0, 6)}...`);
        console.log(`   Authenticated: ${Boolean(req.session.account)}`);
        if (req.session.account) {
            console.log(`   User: ${req.session.account.name || req.session.account.username || 'Unknown'}`);
        }
    }
    next();
});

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

const cca = new ConfidentialClientApplication(msalConfig);

// Authentication middleware
const requireAuth = (req, res, next) => {
    if (!req.session) {
        console.error('❌ No session object available - session middleware may not be properly configured');
        return res.status(500).send('Server configuration error: Session unavailable');
    }
    
    if (req.session.account) {
        // Check token expiration (with 5 min buffer)
        const now = Date.now();
        const tokenExpiry = new Date(req.session.expiresOn).getTime();
        const fiveMinutes = 5 * 60 * 1000;
        
        if (tokenExpiry && (tokenExpiry - now) < fiveMinutes) {
            console.log('⚠️ Access token expiring soon, redirecting to login for refresh');
            return res.redirect('/auth/signin');
        }
        
        return next();
    }
    
    console.log('❌ Authentication required - redirecting to sign-in');
    // Save original URL to redirect back after authentication
    req.session.returnTo = req.originalUrl;
    return res.redirect('/auth/signin');
};

// Add diagnostic endpoint
app.get('/auth/debug', (req, res) => {
    const sessionInfo = {
        isAuthenticated: Boolean(req.session.account),
        sessionId: req.session.id,
        cookie: {
            maxAge: req.session.cookie.maxAge,
            expires: req.session.cookie.expires
        }
    };
    
    if (req.session.account) {
        sessionInfo.user = {
            name: req.session.account.name,
            username: req.session.account.username,
            homeAccountId: req.session.account.homeAccountId?.substring(0, 8) + '...',
        };
        sessionInfo.tokenExpiry = new Date(req.session.expiresOn).toISOString();
        sessionInfo.timeUntilExpiry = new Date(req.session.expiresOn).getTime() - Date.now();
    }
    
    res.render('debug', { 
        title: 'Auth Debug',
        sessionInfo: JSON.stringify(sessionInfo, null, 2),
        rawSession: JSON.stringify(req.session, null, 2)
    });
});

// Routes
app.get('/', (req, res) => {
    res.render('index', { 
        title: 'Azure Entra ID Web App',
        user: req.session.account 
    });
});

app.get('/profile', requireAuth, (req, res) => {
    res.render('profile', { 
        title: 'Profile',
        user: req.session.account 
    });
});

app.get('/auth/signin', async (req, res) => {
    // Request Graph scope first (single-resource requirement) + offline_access for refresh token
    // We'll later redeem bot API scope silently using the refresh token (no OBO needed for same-user, same tenant).
    const authCodeUrlParameters = {
        scopes: ['User.Read', 'openid', 'profile', 'offline_access'],
        redirectUri: process.env.REDIRECT_URI,
        prompt: req.query.force === 'consent' ? 'consent' : undefined,
        responseMode: 'query'
    };

    // If we have a returnTo URL in session, encode it in state
    if (req.session.returnTo) {
        const state = Buffer.from(JSON.stringify({
            r: req.session.returnTo,
            t: Date.now()
        })).toString('base64');
        authCodeUrlParameters.state = state;
        console.log(`🔄 Setting return URL state: ${req.session.returnTo}`);
    }

    try {
        console.log('🔄 Generating auth code URL with parameters:', JSON.stringify(authCodeUrlParameters));
        const response = await cca.getAuthCodeUrl(authCodeUrlParameters);
        console.log(`🔀 Redirecting to Microsoft login: ${response.substring(0, 75)}...`);
        res.redirect(response);
    } catch (error) {
        console.error('❌ Error generating auth URL:', error);
        res.status(500).render('error', { 
            title: 'Authentication Error',
            error: 'Failed to start authentication flow',
            description: error.message,
            redirectUri: process.env.REDIRECT_URI,
            currentTime: new Date().toISOString()
        });
    }
});

app.get('/auth/callback', async (req, res) => {
    // Check for error from auth server
    if (req.query.error) {
        console.error('⚠️ Auth error returned from Entra ID:', req.query.error);
        console.error('Error description:', req.query.error_description);
        return res.status(400).render('error', { 
            title: 'Authentication Error',
            error: req.query.error,
            description: req.query.error_description,
            redirectUri: process.env.REDIRECT_URI
        });
    }

    if (!req.query.code) {
        console.error('❌ No authorization code received in callback');
        return res.status(400).send('Authentication failed: No code received.');
    }

    console.log('✅ Auth code received, proceeding with token request');
    
    const tokenRequest = {
        code: req.query.code,
        // Must include original scopes to ensure refresh token & id token claims retained
        scopes: ['User.Read', 'openid', 'profile', 'offline_access'],
        redirectUri: process.env.REDIRECT_URI,
    };
    
    try {
        console.log('🔄 Exchanging auth code for tokens...');
        const response = await cca.acquireTokenByCode(tokenRequest);
        
        console.log('✅ Token acquisition successful');
        console.log(`   Account: ${response.account?.name} (${response.account?.username})`);
        console.log(`   Token expires: ${new Date(response.expiresOn).toISOString()}`);
        
        // Persist tokens & account for SSO / On-Behalf-Of later
        req.session.account = response.account;
        req.session.accessToken = response.accessToken; // Graph access token (User.Read)
        req.session.idToken = response.idToken;
        req.session.expiresOn = response.expiresOn;
        
        // Reset cached bot token after new login
        req.session.botApiToken = null;
        req.session.botApiTokenExpiresOn = null;
        
        // If state present and decodable, redirect accordingly
        if (req.query.state) {
            try {
                const decoded = JSON.parse(Buffer.from(req.query.state, 'base64').toString('utf8'));
                if (decoded && decoded.r) {
                    console.log(`🔀 Redirecting to state path: ${decoded.r}`);
                    return res.redirect(decoded.r);
                }
            } catch (err) { 
                console.log('⚠️ Could not parse state param:', err.message);
            }
        }
        
        console.log('🔀 Redirecting to homepage after successful authentication');
        res.redirect('/');
    } catch (error) {
        console.error('❌ Error acquiring token:', error);
        if (error.errorCode) {
            console.error(`   Error code: ${error.errorCode}`);
        }
        if (error.errorMessage) {
            console.error(`   Error message: ${error.errorMessage}`);
        }
        
        // Create a simplified error page with retry button
        res.status(500).send(`
            <html>
                <head>
                    <title>Authentication Error</title>
                    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
                </head>
                <body>
                    <div class="container mt-5">
                        <div class="row">
                            <div class="col-md-6 mx-auto">
                                <div class="card">
                                    <div class="card-header bg-danger text-white">
                                        <h4>Authentication Error</h4>
                                    </div>
                                    <div class="card-body">
                                        <p>There was a problem completing your sign-in process.</p>
                                        <p><strong>Error:</strong> ${error.errorCode || error.message || 'Unknown error'}</p>
                                        <p>Please try again or contact support if the issue persists.</p>
                                        <div class="d-grid gap-2">
                                            <a href="/auth/signin?force=consent" class="btn btn-primary">Try Again</a>
                                            <a href="/" class="btn btn-outline-secondary">Return Home</a>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </body>
            </html>
        `);
    }
});app.get('/auth/signout', (req, res) => {
    const logoutUri = `https://login.microsoftonline.com/${process.env.TENANT_ID}/oauth2/v2.0/logout?post_logout_redirect_uri=${process.env.POST_LOGOUT_REDIRECT_URI}`;
    
    req.session.destroy((err) => {
        if (err) {
            console.error('Error destroying session:', err);
        }
        res.redirect(logoutUri);
    });
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).send('Something broke!');
});

/** ---------------- Copilot Studio Integration (Direct Line Web Chat) ---------------- **/
// Environment variables expected:
// COPILOT_STUDIO_DIRECT_LINE_SECRET: Direct Line secret from Copilot Studio (Channel settings)
// COPILOT_STUDIO_BOT_ID: (Optional) Bot/Agent ID for correlation

// Helper: build a deterministic user ID for Web Chat (avoid exposing PII directly)
function deriveUserId(account) {
    if (!account) return 'anonymous';
    // Use a stable hash of homeAccountId
    return 'user_' + crypto.createHash('sha256').update(account.homeAccountId).digest('hex').substring(0, 32);
}

// Protected page that hosts Copilot Studio Web Chat
app.get('/copilot-studio', requireAuth, (req, res) => {
    const userId = deriveUserId(req.session.account);
    res.render('copilot-studio', {
        title: 'Copilot Studio Agent',
        user: req.session.account,
        userId,
        displayName: req.session.account?.name || 'User',
        idToken: req.session.idToken || '',
        botId: process.env.COPILOT_STUDIO_BOT_ID || ''
    });
});

// Enhanced version with improved error handling and diagnostics
app.get('/copilot-studio-enhanced', requireAuth, (req, res) => {
    const userId = deriveUserId(req.session.account);
    res.render('copilot-studio-enhanced', {
        title: 'Copilot Studio Agent (Enhanced)',
        isAuthenticated: Boolean(req.session.account),
        account: req.session.account,
        userIdHash: userId,
        user: req.session.account,
        layout: 'main'  // Explicitly use the main layout
    });
});

// Issue a Direct Line short-lived token (never expose the secret to client)
app.get('/api/copilot/directline-token', requireAuth, async (req, res) => {
    const secret = process.env.COPILOT_STUDIO_DIRECT_LINE_SECRET;
    if (!secret) return res.status(500).json({ error: 'Direct Line secret not configured' });
    try {
        console.log('🔄 Generating Direct Line token for user', req.session.account?.name || 'unknown');
        const userId = deriveUserId(req.session.account);
        
        // First, try to create a conversation directly
        try {
            console.log('Attempting to create a conversation directly...');
            const conversationResponse = await fetch('https://directline.botframework.com/v3/directline/conversations', {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${secret}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ 
                    user: { id: userId, name: req.session.account?.name || 'User' },
                    bot: { id: process.env.COPILOT_STUDIO_BOT_ID || 'botid' },
                    locale: 'en-US'
                })
            });
            
            if (conversationResponse.ok) {
                const conversationData = await conversationResponse.json();
                console.log('✅ Created conversation directly:', conversationData.conversationId);
                return res.json({ 
                    token: conversationData.token,
                    conversationId: conversationData.conversationId,
                    expires_in: conversationData.expires_in,
                    method: 'direct_conversation'
                });
            } else {
                console.log('⚠️ Failed to create conversation directly, falling back to token generation');
            }
        } catch (convError) {
            console.log('⚠️ Error creating conversation:', convError.message);
        }
        
        // Fallback to token generation
        const tokenResponse = await fetch('https://directline.botframework.com/v3/directline/tokens/generate', {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${secret}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ 
                user: { 
                    id: userId,
                    name: req.session.account?.name || 'User'
                }
            })
        });
        
        const tokenData = await tokenResponse.json();
        if (!tokenResponse.ok) {
            console.error('❌ Direct Line token generation failed', tokenResponse.status, tokenData);
            return res.status(tokenResponse.status).json({ error: 'Failed to generate token', details: tokenData });
        }
        
        console.log('✅ Direct Line token generated successfully');
        res.json({ 
            token: tokenData.token, 
            expires_in: tokenData.expires_in,
            method: 'token_only'
        });
    } catch (e) {
        console.error('❌ Direct Line token error', e);
        res.status(500).json({ error: 'Direct Line token generation failed', message: e.message });
    }
});

// Token Exchange endpoint - On-Behalf-Of flow for bot authentication
app.post('/api/copilot/token-exchange', requireAuth, async (req, res) => {
    try {
        if (!req.session.account) {
            return res.status(401).json({ error: 'Not authenticated' });
        }

        const botScope = `api://${process.env.BOT_CLIENT_ID}/access_as_user`;

        // Serve cached bot token if still valid (2 min safety window)
        const now = Date.now();
        if (req.session.botApiToken && req.session.botApiTokenExpiresOn && (req.session.botApiTokenExpiresOn - now) > 120000) {
            console.log('✅ Using cached bot token (valid for another ' + Math.floor((req.session.botApiTokenExpiresOn - now)/60000) + ' minutes)');
            return res.json({
                access_token: req.session.botApiToken,
                token_type: 'Bearer',
                expires_on: new Date(req.session.botApiTokenExpiresOn),
                scope: 'access_as_user (cached)',
                user_info: {
                    name: req.session.account?.name,
                    username: req.session.account?.username,
                    id: deriveUserId(req.session.account)
                }
            });
        }

        if (!process.env.BOT_CLIENT_ID || !process.env.BOT_CLIENT_SECRET) {
            console.log('⚠️ BOT_CLIENT_ID/SECRET not set: returning Graph token (dev fallback)');
            return res.json({
                access_token: req.session.accessToken,
                token_type: 'Bearer',
                expires_on: req.session.expiresOn,
                scope: 'User.Read',
                user_info: {
                    name: req.session.account?.name,
                    username: req.session.account?.username,
                    id: deriveUserId(req.session.account)
                }
            });
        }

        console.log('🔄 Performing On-Behalf-Of token exchange for bot...');
        
        // Create a new confidential client for the bot
        const botMsalConfig = {
            auth: {
                clientId: process.env.BOT_CLIENT_ID,
                clientSecret: process.env.BOT_CLIENT_SECRET,
                authority: `https://login.microsoftonline.com/${process.env.TENANT_ID}`
            }
        };
        
        const botApp = new ConfidentialClientApplication(botMsalConfig);
        
        // Try to get token silently first
        try {
            console.log('🔍 Attempting silent token acquisition first...');
            const silentRequest = {
                account: req.session.account,
                scopes: [botScope]
            };
            
            const botTokenResponse = await cca.acquireTokenSilent(silentRequest);
            console.log('✅ Bot API token acquired silently');
            // Cache in session
            req.session.botApiToken = botTokenResponse.accessToken;
            req.session.botApiTokenExpiresOn = botTokenResponse.expiresOn ? new Date(botTokenResponse.expiresOn).getTime() : (Date.now() + 300000);
            return res.json({
                access_token: botTokenResponse.accessToken,
                token_type: 'Bearer',
                expires_on: botTokenResponse.expiresOn,
                scope: 'access_as_user',
                method: 'silent',
                user_info: {
                    name: req.session.account?.name,
                    username: req.session.account?.username,
                    id: deriveUserId(req.session.account)
                }
            });
        } catch (silentErr) {
            console.warn('⚠️ Silent bot token acquisition failed:', silentErr.errorCode || silentErr.message);
            
            // Fall back to On-Behalf-Of flow
            try {
                console.log('🔄 Falling back to On-Behalf-Of flow...');
                
                // Get assertion (access token) from session
                const assertion = req.session.accessToken;
                if (!assertion) {
                    throw new Error('No access token available in session for OBO flow');
                }
                
                // Perform OBO request
                const oboRequest = {
                    oboAssertion: assertion,
                    scopes: [botScope]
                };
                
                console.log(`🔍 OBO request for scope: ${botScope}`);
                const oboResult = await botApp.acquireTokenOnBehalfOf(oboRequest);
                
                console.log('✅ On-Behalf-Of flow successful!');
                console.log(`📝 Bot token acquired successfully`);
                
                // Cache the bot token
                req.session.botApiToken = oboResult.accessToken;
                req.session.botApiTokenExpiresOn = oboResult.expiresOn ? new Date(oboResult.expiresOn).getTime() : (Date.now() + 3600000);
                
                return res.json({
                    access_token: oboResult.accessToken,
                    token_type: 'Bearer',
                    expires_on: oboResult.expiresOn,
                    scope: oboResult.scopes.join(' '),
                    method: 'obo',
                    user_info: {
                        name: req.session.account?.name,
                        username: req.session.account?.username,
                        id: deriveUserId(req.session.account)
                    }
                });
            } catch (oboErr) {
                console.error('❌ On-Behalf-Of flow failed:', oboErr);
                console.log('   Error details:', oboErr.errorCode, oboErr.errorMessage);
                
                // If consent missing, prompt user to grant bot scope
                if (['interaction_required', 'no_tokens_found', 'consent_required', 'invalid_grant'].includes(oboErr.errorCode)) {
                    return res.status(403).json({
                        error: 'consent_required',
                        message: 'Additional consent required for bot scope',
                        consentUrl: `/auth/consent-bot?return=${encodeURIComponent('/copilot-studio')}`
                    });
                }
                
                // As a fallback, try direct authentication for the bot
                try {
                    console.log('🔄 Attempting direct client credentials as fallback...');
                    const clientCredentialRequest = {
                        scopes: ['https://graph.microsoft.com/.default']
                    };
                    
                    const clientCredentialResult = await botApp.acquireTokenByClientCredential(clientCredentialRequest);
                    console.log('✅ Client credentials flow successful (limited functionality)');
                    
                    return res.json({
                        access_token: clientCredentialResult.accessToken,
                        token_type: 'Bearer',
                        expires_on: clientCredentialResult.expiresOn,
                        scope: 'default',
                        method: 'client_credentials',
                        warning: 'Using app-only token, SSO functionality limited',
                        user_info: {
                            name: req.session.account?.name,
                            username: req.session.account?.username,
                            id: deriveUserId(req.session.account)
                        }
                    });
                } catch (clientCredErr) {
                    console.error('❌ Client credentials fallback failed:', clientCredErr);
                    throw oboErr; // Throw the original OBO error
                }
            }
        }
    } catch (error) {
        console.error('❌ Token exchange error:', error);
        res.status(500).json({
            error: 'Token exchange failed',
            details: error.message,
            errorCode: error.errorCode || 'unknown',
            troubleshooting: [
                'Verify bot app exposes api://{BOT_CLIENT_ID}/access_as_user scope',
                'Ensure web app has permission to this scope',
                'Grant admin consent for the permissions',
                'Check that BOT_CLIENT_ID and BOT_CLIENT_SECRET are correct'
            ]
        });
    }
});

// Explicit consent route for bot API scope (invoked if silent acquisition indicates consent_required)
app.get('/auth/consent-bot', requireAuth, async (req, res) => {
    if (!process.env.BOT_CLIENT_ID) {
        return res.status(400).render('error', {
            title: 'Configuration Error',
            error: 'Bot client not configured',
            description: 'The BOT_CLIENT_ID is not set in the environment variables',
            redirectUri: process.env.REDIRECT_URI
        });
    }
    
    const returnTo = req.query.return || '/';
    console.log(`🔍 Initiating explicit consent flow for bot scope, will return to: ${returnTo}`);
    
    try {
        // We need to ensure we have the correct scope format
        const botScope = `api://${process.env.BOT_CLIENT_ID}/access_as_user`;
        console.log(`🔍 Requesting consent for scope: ${botScope}`);
        
        const authCodeUrlParameters = {
            scopes: [botScope],
            redirectUri: process.env.REDIRECT_URI,
            prompt: 'consent',
            state: Buffer.from(JSON.stringify({ 
                r: returnTo, 
                t: Date.now(),
                action: 'bot_consent'
            })).toString('base64')
        };
        
        const url = await cca.getAuthCodeUrl(authCodeUrlParameters);
        console.log(`🔀 Redirecting to consent page: ${url.substring(0, 100)}...`);
        res.redirect(url);
    } catch (e) {
        console.error('❌ Consent URL generation failed', e);
        res.status(500).render('error', {
            title: 'Consent Error',
            error: 'Failed to initiate consent flow',
            description: e.message,
            redirectUri: process.env.REDIRECT_URI
        });
    }
});

// Also support GET for token exchange
app.get('/api/copilot/token-exchange', requireAuth, async (req, res) => {
    // Redirect GET requests to POST
    req.method = 'POST';
    return app._router.handle(req, res);
});

/** ------------------------------------------------------------------------------- **/

app.listen(port, () => {
    console.log(`Server running at http://localhost:${port}`);
    console.log('Make sure to configure your Azure Entra ID app registration with the correct redirect URI');
});
