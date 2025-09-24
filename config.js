// Central configuration file for sensitive information
require('dotenv').config();

// Export configuration with defaults for development
module.exports = {
    // Server configuration
    port: process.env.PORT || 3000,
    nodeEnv: process.env.NODE_ENV || 'development',
    
    // Authentication
    google: {
        clientId: process.env.GOOGLE_CLIENT_ID
    },
    
    // Security
    session: {
        secret: process.env.SESSION_SECRET,
        cookie: {
            secure: process.env.NODE_ENV === 'production',
            maxAge: 24 * 60 * 60 * 1000 // 24 hours
        }
    },
    
    // CORS settings
    cors: {
        origin: process.env.NODE_ENV === 'production' 
            ? ['https://yourdomain.com'] 
            : ['http://localhost:3000', 'http://127.0.0.1:3000', 'http://localhost:3001']
    },
    
    // Rate limiting
    rateLimit: {
        standard: {
            windowMs: 15 * 60 * 1000, // 15 minutes
            max: 100 // limit each IP to 100 requests per windowMs
        },
        auth: {
            windowMs: 15 * 60 * 1000, // 15 minutes
            max: 10 // limit each IP to 10 auth requests per windowMs
        }
    }
};