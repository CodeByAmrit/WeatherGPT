// Authentication functionality for Disaster Alert System
class AuthManager {
    constructor() {
        this.currentUser = null;
        this.token = localStorage.getItem('authToken');
        this.apiBase = 'http://localhost:3000/api';
        
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.checkAuthStatus();
    }

    setupEventListeners() {
        // Login form
        const loginForm = document.getElementById('login-form');
        if (loginForm) {
            loginForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.login();
            });
        }

        // Register form
        const registerForm = document.getElementById('register-form');
        if (registerForm) {
            registerForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.register();
            });
        }

        // Modal navigation
        const showRegisterBtn = document.getElementById('show-register');
        const showLoginBtn = document.getElementById('show-login');
        const closeModalBtn = document.getElementById('close-modal');

        if (showRegisterBtn) {
            showRegisterBtn.addEventListener('click', () => {
                this.showRegisterForm();
            });
        }

        if (showLoginBtn) {
            showLoginBtn.addEventListener('click', () => {
                this.showLoginForm();
            });
        }

        if (closeModalBtn) {
            closeModalBtn.addEventListener('click', () => {
                this.closeModal();
            });
        }

        // Login button
        const loginBtn = document.getElementById('login-btn');
        if (loginBtn) {
            loginBtn.addEventListener('click', () => {
                this.showLoginModal();
            });
        }

        // Logout button
        const logoutBtn = document.getElementById('logout-btn');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', () => {
                this.logout();
            });
        }

        // Close modal on outside click
        const loginModal = document.getElementById('login-modal');
        if (loginModal) {
            loginModal.addEventListener('click', (e) => {
                if (e.target === loginModal) {
                    this.closeModal();
                }
            });
        }
    }

    async checkAuthStatus() {
        if (this.token) {
            try {
                const response = await fetch(`${this.apiBase}/auth/me`, {
                    headers: {
                        'Authorization': `Bearer ${this.token}`,
                        'Content-Type': 'application/json'
                    }
                });

                if (response.ok) {
                    const data = await response.json();
                    this.currentUser = data.user;
                    this.updateUI();
                    showToast('✅ Welcome back!', 'success');
                } else {
                    this.clearAuth();
                }
            } catch (error) {
                console.error('Auth check error:', error);
                this.clearAuth();
            }
        }
    }

    async login() {
        const email = document.getElementById('login-email').value;
        const password = document.getElementById('login-password').value;

        if (!email || !password) {
            showToast('Please fill in all fields', 'error');
            return;
        }

        try {
            showLoading(true);

            const response = await fetch(`${this.apiBase}/auth/login`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ email, password })
            });

            const data = await response.json();

            if (response.ok) {
                this.token = data.token;
                this.currentUser = data.user;
                localStorage.setItem('authToken', this.token);
                
                this.updateUI();
                this.closeModal();
                showToast('✅ Login successful!', 'success');
                
                // Trigger alerts refresh
                if (window.alertsManager) {
                    window.alertsManager.loadAlerts();
                }
            } else {
                showToast(data.error || 'Login failed', 'error');
            }
        } catch (error) {
            console.error('Login error:', error);
            showToast('Network error. Please try again.', 'error');
        } finally {
            showLoading(false);
        }
    }

    async register() {
        const name = document.getElementById('register-name').value;
        const email = document.getElementById('register-email').value;
        const password = document.getElementById('register-password').value;
        const organization = document.getElementById('register-organization').value;
        const role = document.getElementById('register-role').value;

        if (!name || !email || !password) {
            showToast('Please fill in all required fields', 'error');
            return;
        }

        if (password.length < 6) {
            showToast('Password must be at least 6 characters long', 'error');
            return;
        }

        try {
            showLoading(true);

            const response = await fetch(`${this.apiBase}/auth/register`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    name,
                    email,
                    password,
                    organization,
                    role
                })
            });

            const data = await response.json();

            if (response.ok) {
                this.token = data.token;
                this.currentUser = data.user;
                localStorage.setItem('authToken', this.token);
                
                this.updateUI();
                this.closeModal();
                showToast('✅ Registration successful!', 'success');
                
                // Trigger alerts refresh
                if (window.alertsManager) {
                    window.alertsManager.loadAlerts();
                }
            } else {
                showToast(data.error || 'Registration failed', 'error');
            }
        } catch (error) {
            console.error('Registration error:', error);
            showToast('Network error. Please try again.', 'error');
        } finally {
            showLoading(false);
        }
    }

    logout() {
        this.clearAuth();
        showToast('👋 Logged out successfully', 'info');
        
        // Refresh alerts to show public view
        if (window.alertsManager) {
            window.alertsManager.loadAlerts();
        }
    }

    clearAuth() {
        this.currentUser = null;
        this.token = null;
        localStorage.removeItem('authToken');
        this.updateUI();
    }

    updateUI() {
        const userInfo = document.getElementById('user-info');
        const userName = document.getElementById('user-name');
        const loginBtn = document.getElementById('login-btn');
        const createAlertBtn = document.getElementById('create-alert-btn');

        if (this.currentUser) {
            // User is logged in
            if (userInfo) userInfo.classList.remove('hidden');
            if (userName) userName.textContent = this.currentUser.name;
            if (loginBtn) loginBtn.classList.add('hidden');
            
            // Show create alert button for admin/responder
            if (createAlertBtn) {
                if (this.currentUser.role === 'admin' || this.currentUser.role === 'responder') {
                    createAlertBtn.classList.remove('hidden');
                } else {
                    createAlertBtn.classList.add('hidden');
                }
            }
        } else {
            // User is not logged in
            if (userInfo) userInfo.classList.add('hidden');
            if (loginBtn) loginBtn.classList.remove('hidden');
            if (createAlertBtn) createAlertBtn.classList.add('hidden');
        }
    }

    showLoginModal() {
        const modal = document.getElementById('login-modal');
        if (modal) {
            modal.classList.remove('hidden');
            this.showLoginForm();
        }
    }

    showLoginForm() {
        const loginForm = document.getElementById('login-form');
        const registerForm = document.getElementById('register-form');
        
        if (loginForm) loginForm.classList.remove('hidden');
        if (registerForm) registerForm.classList.add('hidden');
    }

    showRegisterForm() {
        const loginForm = document.getElementById('login-form');
        const registerForm = document.getElementById('register-form');
        
        if (loginForm) loginForm.classList.add('hidden');
        if (registerForm) registerForm.classList.remove('hidden');
    }

    closeModal() {
        const modal = document.getElementById('login-modal');
        if (modal) {
            modal.classList.add('hidden');
        }
        
        // Clear form fields
        const forms = ['login-form', 'register-form'];
        forms.forEach(formId => {
            const form = document.getElementById(formId);
            if (form) {
                form.reset();
            }
        });
    }

    // Get current user
    getCurrentUser() {
        return this.currentUser;
    }

    // Get auth token
    getToken() {
        return this.token;
    }

    // Check if user is authenticated
    isAuthenticated() {
        return !!this.currentUser;
    }

    // Check if user has specific role
    hasRole(role) {
        return this.currentUser && this.currentUser.role === role;
    }

    // Check if user can create alerts
    canCreateAlerts() {
        return this.hasRole('admin') || this.hasRole('responder');
    }

    // Check if user can update alerts
    canUpdateAlerts() {
        return this.hasRole('admin') || this.hasRole('responder');
    }

    // Check if user can delete alerts
    canDeleteAlerts() {
        return this.hasRole('admin');
    }

    // Get auth headers for API requests
    getAuthHeaders() {
        const headers = {
            'Content-Type': 'application/json'
        };
        
        if (this.token) {
            headers['Authorization'] = `Bearer ${this.token}`;
        }
        
        return headers;
    }

    // Refresh token
    async refreshToken() {
        if (!this.token) return false;

        try {
            const response = await fetch(`${this.apiBase}/auth/refresh`, {
                method: 'POST',
                headers: this.getAuthHeaders()
            });

            if (response.ok) {
                const data = await response.json();
                this.token = data.token;
                localStorage.setItem('authToken', this.token);
                return true;
            } else {
                this.clearAuth();
                return false;
            }
        } catch (error) {
            console.error('Token refresh error:', error);
            this.clearAuth();
            return false;
        }
    }

    // Update user profile
    async updateProfile(profileData) {
        if (!this.token) {
            showToast('Please log in to update your profile', 'error');
            return false;
        }

        try {
            const response = await fetch(`${this.apiBase}/auth/profile`, {
                method: 'PUT',
                headers: this.getAuthHeaders(),
                body: JSON.stringify(profileData)
            });

            const data = await response.json();

            if (response.ok) {
                this.currentUser = data.user;
                this.updateUI();
                showToast('✅ Profile updated successfully', 'success');
                return true;
            } else {
                showToast(data.error || 'Profile update failed', 'error');
                return false;
            }
        } catch (error) {
            console.error('Profile update error:', error);
            showToast('Network error. Please try again.', 'error');
            return false;
        }
    }

    // Change password
    async changePassword(currentPassword, newPassword) {
        if (!this.token) {
            showToast('Please log in to change your password', 'error');
            return false;
        }

        if (newPassword.length < 6) {
            showToast('New password must be at least 6 characters long', 'error');
            return false;
        }

        try {
            const response = await fetch(`${this.apiBase}/auth/change-password`, {
                method: 'POST',
                headers: this.getAuthHeaders(),
                body: JSON.stringify({
                    currentPassword,
                    newPassword
                })
            });

            const data = await response.json();

            if (response.ok) {
                showToast('✅ Password changed successfully', 'success');
                return true;
            } else {
                showToast(data.error || 'Password change failed', 'error');
                return false;
            }
        } catch (error) {
            console.error('Password change error:', error);
            showToast('Network error. Please try again.', 'error');
            return false;
        }
    }
}

// Initialize auth manager when DOM is loaded
let authManager;

document.addEventListener('DOMContentLoaded', () => {
    authManager = new AuthManager();
    window.authManager = authManager;
    window.currentUser = authManager.getCurrentUser();
});

// Export for use in other modules
window.AuthManager = AuthManager; 