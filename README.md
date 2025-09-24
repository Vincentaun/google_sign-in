# Google Sign-In Authentication Website

A secure, modern web application that implements Google Sign-In authentication with best security practices. This project includes both frontend and backend components for a complete authentication solution.

## Features

- ✅ Google OAuth 2.0 Sign-In integration
- ✅ Secure token verification on the backend
- ✅ Session management with security headers
- ✅ Rate limiting and CSRF protection
- ✅ Responsive, modern UI design
- ✅ Client-side and server-side validation
- ✅ Secure session storage
- ✅ Protected routes and content
- ✅ Graceful error handling

## Security Features

- **Helmet.js** for security headers
- **Rate limiting** to prevent abuse
- **CSRF protection** with secure sessions
- **Token validation** on both client and server
- **Secure cookie configuration**
- **Content Security Policy (CSP)**
- **Input validation and sanitization**
- **Session timeout management**

## Prerequisites

Before you begin, ensure you have the following installed:
- Node.js (version 16.0.0 or higher)
- npm (version 8.0.0 or higher)
- A Google Cloud Platform account

## Google Cloud Setup

1. **Create a Google Cloud Project:**
   - Go to the [Google Cloud Console](https://console.cloud.google.com/)
   - Create a new project or select an existing one

2. **Enable the Google+ API:**
   - In the Google Cloud Console, navigate to "APIs & Services" > "Library"
   - Search for "Google+ API" and enable it

3. **Create OAuth 2.0 Credentials:**
   - Go to "APIs & Services" > "Credentials"
   - Click "Create Credentials" > "OAuth client ID"
   - Choose "Web application" as the application type
   - Add authorized JavaScript origins:
     - `http://localhost:3000` (for development)
     - Your production domain (for production)
   - Add authorized redirect URIs if needed
   - Copy the Client ID

## Installation

1. **Clone or download this project:**
   ```bash
   # If you have git installed
   git clone <repository-url>
   cd google-signin-auth
   
   # Or simply download and extract the files
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure Google Client ID:**
   
   **Option A: Environment Variables (Recommended for production)**
   ```bash
   # Create a .env file in the project root
   echo "GOOGLE_CLIENT_ID=your_actual_client_id.apps.googleusercontent.com" > .env
   echo "SESSION_SECRET=your_random_session_secret" >> .env
   echo "NODE_ENV=development" >> .env
   ```
   
   **Option B: Direct File Editing (For quick testing)**
   - Open `index.html` and replace `YOUR_GOOGLE_CLIENT_ID` with your actual Client ID
   - Open `server.js` and replace `YOUR_GOOGLE_CLIENT_ID` with your actual Client ID

## Running the Application

1. **Start the server:**
   ```bash
   # For development (with auto-restart)
   npm run dev
   
   # For production
   npm start
   ```

2. **Open your browser:**
   - Navigate to `http://localhost:3000`
   - You should see the Google Sign-In authentication page

## Project Structure

```
google-signin-auth/
├── index.html          # Main HTML file with Google Sign-In button
├── styles.css          # Modern, responsive CSS styling
├── auth.js            # Client-side authentication logic
├── server.js          # Node.js backend server
├── package.json       # Node.js dependencies and scripts
└── README.md          # This file
```

## API Endpoints

### Authentication Endpoints

- `POST /api/auth/google` - Verify Google ID token
- `GET /api/auth/user` - Get current user session
- `POST /api/auth/signout` - Sign out user

### Protected Endpoints

- `GET /api/protected/profile` - Example protected route

### Utility Endpoints

- `GET /api/health` - Health check endpoint

## Usage

1. **Sign In:**
   - Click the "Sign in with Google" button
   - Complete the Google authentication flow
   - You'll be redirected back with your profile information

2. **Access Protected Content:**
   - Once signed in, you'll see protected content and features
   - Your session will persist across browser refreshes

3. **Sign Out:**
   - Click the "Sign Out" button to end your session
   - All session data will be cleared securely

## Security Considerations

### Client-Side Security
- JWT tokens are parsed client-side for display only
- Sensitive token data is not stored in localStorage
- Session validation occurs on every page load
- Automatic session timeout after 24 hours

### Server-Side Security
- All tokens are verified server-side using Google's library
- Rate limiting prevents authentication abuse
- Secure session configuration with httpOnly cookies
- CSRF protection through session management
- Content Security Policy headers

### Production Deployment
- Use HTTPS in production (required by Google)
- Set secure environment variables
- Configure proper CORS origins
- Use a secure session secret
- Enable secure cookie settings

## Environment Variables

Create a `.env` file with the following variables:

```env
GOOGLE_CLIENT_ID=your_google_client_id.apps.googleusercontent.com
SESSION_SECRET=your_random_session_secret_at_least_32_characters
NODE_ENV=production
PORT=3000
```

## Troubleshooting

### Common Issues

1. **"Invalid Client ID" Error:**
   - Verify your Google Client ID is correct
   - Ensure the domain is authorized in Google Cloud Console

2. **CORS Errors:**
   - Check that your domain is added to authorized origins
   - Verify CORS configuration in server.js

3. **Session Issues:**
   - Clear browser cookies and localStorage
   - Restart the server
   - Check session secret configuration

4. **Rate Limiting:**
   - Wait for the rate limit window to reset
   - Adjust rate limiting settings in server.js if needed

### Debug Mode

To enable debug logging, set the environment variable:
```bash
DEBUG=* npm run dev
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Support

For issues and questions:
- Check the troubleshooting section above
- Review Google's OAuth 2.0 documentation
- Create an issue in the project repository

## Additional Resources

- [Google Sign-In for Websites](https://developers.google.com/identity/sign-in/web)
- [Google Identity Services](https://developers.google.com/identity/gsi/web)
- [OAuth 2.0 Security Best Practices](https://tools.ietf.org/html/draft-ietf-oauth-security-topics)
- [Express.js Security Best Practices](https://expressjs.com/en/advanced/best-practice-security.html)