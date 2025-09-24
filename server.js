const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { OAuth2Client } = require('google-auth-library');
const path = require('path');
const session = require('express-session');
const crypto = require('crypto');
const config = require('./config');

const app = express();
const PORT = config.port;

// Google OAuth2 client
const CLIENT_ID = config.google.clientId;
const client = new OAuth2Client(CLIENT_ID);

// Security middleware
app.use(helmet({
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            scriptSrc: ["'self'", "https://accounts.google.com"],
            styleSrc: ["'self'", "'unsafe-inline'"],
            imgSrc: ["'self'", "https:", "data:"],
            connectSrc: ["'self'", "https://accounts.google.com"],
            frameSrc: ["https://accounts.google.com"],
        },
    },
}));

// Rate limiting
const limiter = rateLimit({
    windowMs: config.rateLimit.standard.windowMs,
    max: config.rateLimit.standard.max,
    message: 'Too many requests from this IP, please try again later.'
});
app.use(limiter);

// Auth-specific rate limiting
const authLimiter = rateLimit({
    windowMs: config.rateLimit.auth.windowMs,
    max: config.rateLimit.auth.max,
    message: 'Too many authentication attempts, please try again later.'
});

// CORS configuration
app.use(cors({
    origin: config.cors.origin,
    credentials: true
}));

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Session configuration
app.use(session({
    secret: config.session.secret || crypto.randomBytes(64).toString('hex'),
    resave: false,
    saveUninitialized: false,
    cookie: {
        secure: config.session.cookie.secure,
        httpOnly: true,
        maxAge: config.session.cookie.maxAge
    }
}));

// Serve static files
app.use(express.static(path.join(__dirname)));

// API endpoint to provide client ID to frontend
app.get('/api/config', (req, res) => {
    res.json({
        clientId: CLIENT_ID,
        environment: config.nodeEnv
    });
});

// Middleware to verify Google token
async function verifyGoogleToken(token) {
    try {
        const ticket = await client.verifyIdToken({
            idToken: token,
            audience: CLIENT_ID,
        });
        
        const payload = ticket.getPayload();
        
        // Verify the token is for our application
        if (payload.aud !== CLIENT_ID) {
            throw new Error('Invalid audience');
        }
        
        // Check if token is not expired
        const now = Math.floor(Date.now() / 1000);
        if (payload.exp < now) {
            throw new Error('Token expired');
        }
        
        return {
            userId: payload.sub,
            email: payload.email,
            name: payload.name,
            picture: payload.picture,
            emailVerified: payload.email_verified
        };
    } catch (error) {
        throw new Error(`Token verification failed: ${error.message}`);
    }
}

// Authentication middleware
function requireAuth(req, res, next) {
    if (!req.session.user) {
        return res.status(401).json({ 
            error: 'Authentication required',
            message: 'Please sign in to access this resource'
        });
    }
    next();
}

// Routes

// Home route
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// Google authentication endpoint
app.post('/api/auth/google', authLimiter, async (req, res) => {
    try {
        const { token } = req.body;
        
        if (!token) {
            return res.status(400).json({ 
                error: 'Missing token',
                message: 'Google ID token is required'
            });
        }
        
        // Verify the Google token
        const userInfo = await verifyGoogleToken(token);
        
        // Store user session
        req.session.user = {
            id: userInfo.userId,
            email: userInfo.email,
            name: userInfo.name,
            picture: userInfo.picture,
            emailVerified: userInfo.emailVerified,
            signedInAt: new Date().toISOString()
        };
        
        // Log successful authentication
        console.log(`User authenticated: ${userInfo.email} at ${new Date().toISOString()}`);
        
        res.json({
            success: true,
            message: 'Authentication successful',
            user: {
                id: userInfo.userId,
                email: userInfo.email,
                name: userInfo.name,
                picture: userInfo.picture
            }
        });
        
    } catch (error) {
        console.error('Authentication error:', error.message);
        res.status(401).json({ 
            error: 'Authentication failed',
            message: 'Invalid or expired token'
        });
    }
});

// Get current user session
app.get('/api/auth/user', (req, res) => {
    if (req.session.user) {
        res.json({
            success: true,
            user: req.session.user
        });
    } else {
        res.status(401).json({ 
            error: 'Not authenticated',
            message: 'No active session found'
        });
    }
});

// Sign out endpoint
app.post('/api/auth/signout', (req, res) => {
    const userEmail = req.session.user?.email;
    
    req.session.destroy((err) => {
        if (err) {
            console.error('Session destruction error:', err);
            return res.status(500).json({ 
                error: 'Sign out failed',
                message: 'Could not destroy session'
            });
        }
        
        // Clear the session cookie
        res.clearCookie('connect.sid');
        
        if (userEmail) {
            console.log(`User signed out: ${userEmail} at ${new Date().toISOString()}`);
        }
        
        res.json({
            success: true,
            message: 'Signed out successfully'
        });
    });
});

// Protected route example
app.get('/api/protected/profile', requireAuth, (req, res) => {
    res.json({
        success: true,
        message: 'This is protected content',
        user: req.session.user,
        serverTime: new Date().toISOString()
    });
});

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({
        status: 'healthy',
        timestamp: new Date().toISOString(),
        uptime: process.uptime()
    });
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error('Unhandled error:', err);
    res.status(500).json({
        error: 'Internal server error',
        message: 'Something went wrong on our end'
    });
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({
        error: 'Not found',
        message: 'The requested resource was not found'
    });
});

// Graceful shutdown
process.on('SIGTERM', () => {
    console.log('SIGTERM received, shutting down gracefully');
    process.exit(0);
});

process.on('SIGINT', () => {
    console.log('SIGINT received, shutting down gracefully');
    process.exit(0);
});

// Start server
app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
    console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`Google Client ID: ${CLIENT_ID.substring(0, 20)}...`);
});

module.exports = app;