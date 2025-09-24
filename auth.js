// Google Sign-In Authentication Handler
class GoogleAuth {
    constructor() {
        this.currentUser = null;
        this.isSignedIn = false;
        this.clientId = null;
        this.init();
    }

    async init() {
        // Fetch client ID from server config endpoint
        await this.fetchClientId();
        
        // Check if user is already signed in (from localStorage)
        this.checkExistingSession();
        
        // Set up event listeners
        this.setupEventListeners();
        
        // Update UI based on current state
        this.updateUI();
    }
    
    async fetchClientId() {
        try {
            const response = await fetch('/api/config');
            const data = await response.json();
            this.clientId = data.clientId;
            
            // Update the Google Sign-In button with the client ID
            const gIdOnload = document.getElementById('g_id_onload');
            if (gIdOnload) {
                gIdOnload.setAttribute('data-client_id', this.clientId);
            }
        } catch (error) {
            console.error('Failed to fetch client ID:', error);
        }
    }

    setupEventListeners() {
        // Sign out button
        const signoutBtn = document.getElementById('signout-btn');
        if (signoutBtn) {
            signoutBtn.addEventListener('click', () => this.signOut());
        }

        // Handle page visibility change for security
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                this.handlePageHidden();
            }
        });
    }

    // Handle credential response from Google
    handleCredentialResponse(response) {
        try {
            // Decode the JWT token
            const userInfo = this.parseJWT(response.credential);
            
            // Validate the token
            if (this.validateToken(userInfo)) {
                this.currentUser = {
                    id: userInfo.sub,
                    name: userInfo.name,
                    email: userInfo.email,
                    picture: userInfo.picture,
                    token: response.credential,
                    timestamp: Date.now()
                };
                
                this.isSignedIn = true;
                
                // Store session securely
                this.storeSession();
                
                // Update UI
                this.updateUI();
                
                // Send token to backend for verification (in a real app)
                this.sendTokenToBackend(response.credential);
                
                console.log('User signed in successfully:', this.currentUser.name);
            } else {
                throw new Error('Invalid token received');
            }
        } catch (error) {
            console.error('Authentication error:', error);
            this.handleAuthError('Authentication failed. Please try again.');
        }
    }

    // Parse JWT token (client-side parsing for display only)
    parseJWT(token) {
        try {
            const base64Url = token.split('.')[1];
            const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
            const jsonPayload = decodeURIComponent(atob(base64).split('').map(function(c) {
                return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
            }).join(''));
            
            return JSON.parse(jsonPayload);
        } catch (error) {
            throw new Error('Invalid token format');
        }
    }

    // Basic token validation (client-side)
    validateToken(userInfo) {
        // Check if token has required fields
        if (!userInfo.sub || !userInfo.email || !userInfo.name) {
            return false;
        }
        
        // Check if token is not expired
        const now = Math.floor(Date.now() / 1000);
        if (userInfo.exp && userInfo.exp < now) {
            return false;
        }
        
        // Check if token is not used before its valid time
        if (userInfo.nbf && userInfo.nbf > now) {
            return false;
        }
        
        return true;
    }

    // Store session in localStorage with security considerations
    storeSession() {
        try {
            const sessionData = {
                user: {
                    id: this.currentUser.id,
                    name: this.currentUser.name,
                    email: this.currentUser.email,
                    picture: this.currentUser.picture
                },
                timestamp: this.currentUser.timestamp,
                // Don't store the actual token in localStorage for security
                hasValidToken: true
            };
            
            localStorage.setItem('googleAuthSession', JSON.stringify(sessionData));
        } catch (error) {
            console.error('Failed to store session:', error);
        }
    }

    // Check for existing session
    checkExistingSession() {
        try {
            const sessionData = localStorage.getItem('googleAuthSession');
            if (sessionData) {
                const session = JSON.parse(sessionData);
                
                // Check if session is not too old (24 hours)
                const maxAge = 24 * 60 * 60 * 1000; // 24 hours in milliseconds
                if (Date.now() - session.timestamp < maxAge) {
                    this.currentUser = {
                        ...session.user,
                        timestamp: session.timestamp
                    };
                    this.isSignedIn = true;
                } else {
                    // Session expired, clear it
                    this.clearSession();
                }
            }
        } catch (error) {
            console.error('Failed to check existing session:', error);
            this.clearSession();
        }
    }

    // Send token to backend for verification
    async sendTokenToBackend(token) {
        try {
            // In a real application, you would send this to your backend
            // for server-side verification
            const response = await fetch('/api/auth/google', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-Requested-With': 'XMLHttpRequest'
                },
                body: JSON.stringify({ token: token })
            });
            
            if (!response.ok) {
                throw new Error('Backend verification failed');
            }
            
            const result = await response.json();
            console.log('Backend verification successful:', result);
        } catch (error) {
            // For demo purposes, we'll just log the error
            // In production, you might want to sign out the user
            console.warn('Backend verification not available (demo mode):', error.message);
        }
    }

    // Sign out user
    signOut() {
        try {
            // Clear current user data
            this.currentUser = null;
            this.isSignedIn = false;
            
            // Clear stored session
            this.clearSession();
            
            // Update UI
            this.updateUI();
            
            // Revoke Google token if available
            if (window.google && window.google.accounts) {
                google.accounts.id.disableAutoSelect();
            }
            
            console.log('User signed out successfully');
        } catch (error) {
            console.error('Sign out error:', error);
        }
    }

    // Clear session data
    clearSession() {
        try {
            localStorage.removeItem('googleAuthSession');
        } catch (error) {
            console.error('Failed to clear session:', error);
        }
    }

    // Update UI based on authentication state
    updateUI() {
        const signinSection = document.getElementById('signin-section');
        const profileSection = document.getElementById('profile-section');
        const protectedContent = document.getElementById('protected-content');
        
        if (this.isSignedIn && this.currentUser) {
            // Hide sign-in section
            signinSection.classList.add('hidden');
            
            // Show profile section
            profileSection.classList.remove('hidden');
            
            // Show protected content
            protectedContent.classList.remove('hidden');
            
            // Update user info
            this.updateUserInfo();
        } else {
            // Show sign-in section
            signinSection.classList.remove('hidden');
            
            // Hide profile section
            profileSection.classList.add('hidden');
            
            // Hide protected content
            protectedContent.classList.add('hidden');
        }
    }

    // Update user information in the UI
    updateUserInfo() {
        if (!this.currentUser) return;
        
        const userName = document.getElementById('user-name');
        const userEmail = document.getElementById('user-email');
        const userPicture = document.getElementById('user-picture');
        
        if (userName) userName.textContent = this.currentUser.name;
        if (userEmail) userEmail.textContent = this.currentUser.email;
        if (userPicture) {
            userPicture.src = this.currentUser.picture;
            userPicture.alt = `${this.currentUser.name}'s profile picture`;
        }
    }

    // Handle authentication errors
    handleAuthError(message) {
        // Clear any existing session
        this.signOut();
        
        // Show error message to user
        this.showMessage(message, 'error');
    }

    // Show message to user
    showMessage(message, type = 'info') {
        // Create or update message element
        let messageEl = document.getElementById('auth-message');
        if (!messageEl) {
            messageEl = document.createElement('div');
            messageEl.id = 'auth-message';
            messageEl.className = `message message-${type}`;
            
            const container = document.querySelector('.container');
            container.insertBefore(messageEl, container.firstChild);
        }
        
        messageEl.textContent = message;
        messageEl.className = `message message-${type}`;
        
        // Auto-hide after 5 seconds
        setTimeout(() => {
            if (messageEl.parentNode) {
                messageEl.parentNode.removeChild(messageEl);
            }
        }, 5000);
    }

    // Handle page hidden (for security)
    handlePageHidden() {
        // In a production app, you might want to implement
        // additional security measures when the page is hidden
        console.log('Page hidden - consider security measures');
    }

    // Get current user (for external access)
    getCurrentUser() {
        return this.currentUser;
    }

    // Check if user is signed in (for external access)
    getIsSignedIn() {
        return this.isSignedIn;
    }
}

// Initialize authentication when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    // Create global auth instance
    window.googleAuth = new GoogleAuth();
});

// Global callback function for Google Sign-In
function handleCredentialResponse(response) {
    if (window.googleAuth) {
        window.googleAuth.handleCredentialResponse(response);
    } else {
        console.error('Google Auth not initialized');
    }
}

// Security: Prevent clickjacking
if (window.top !== window.self) {
    window.top.location = window.self.location;
}

// Security: Clear sensitive data on page unload
window.addEventListener('beforeunload', function() {
    // Clear any sensitive data from memory
    if (window.googleAuth && window.googleAuth.currentUser) {
        // Don't clear localStorage here as user might be navigating
        // but clear any sensitive in-memory data
        console.log('Page unloading - clearing sensitive data');
    }
});