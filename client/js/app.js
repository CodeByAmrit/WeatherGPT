// Main application file for Disaster Alert System
class DisasterApp {
    constructor() {
        this.initialized = false;
        this.init();
    }

    init() {
        // Wait for DOM to be ready
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', () => {
                this.initializeApp();
            });
        } else {
            this.initializeApp();
        }
    }

    initializeApp() {
        if (this.initialized) return;
        
        console.log('🚀 Initializing Disaster Alert System...');
        
        // Initialize utility functions
        this.setupUtilityFunctions();
        
        // Setup global event listeners
        this.setupGlobalEventListeners();
        
        // Initialize components
        this.initializeComponents();
        
        // Setup service worker for offline support
        this.setupServiceWorker();
        
        this.initialized = true;
        console.log('✅ Disaster Alert System initialized successfully');
        
        // Show welcome message
        setTimeout(() => {
            showToast('🚨 Welcome to Disaster Alert System', 'info');
        }, 1000);
    }

    setupUtilityFunctions() {
        // Global utility functions - bind to preserve 'this' context
        window.showToast = this.showToast.bind(this);
        window.showLoading = this.showLoading.bind(this);
        window.hideLoading = this.hideLoading.bind(this);
        window.formatDate = this.formatDate.bind(this);
        window.formatTimeAgo = this.formatTimeAgo.bind(this);
        window.validateEmail = this.validateEmail.bind(this);
        window.validateCoordinates = this.validateCoordinates.bind(this);
        window.debounce = this.debounce.bind(this);
        window.throttle = this.throttle.bind(this);
    }

    setupGlobalEventListeners() {
        // Handle fullscreen changes
        document.addEventListener('fullscreenchange', () => {
            if (window.disasterMap) {
                window.disasterMap.isFullscreen = !!document.fullscreenElement;
            }
        });

        // Handle visibility changes
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                console.log('📱 App hidden');
            } else {
                console.log('📱 App visible');
                // Refresh data when app becomes visible
                if (window.alertsManager) {
                    window.alertsManager.refresh();
                }
            }
        });

        // Handle online/offline status
        window.addEventListener('online', () => {
            console.log('🌐 Back online');
            showToast('🌐 Connection restored', 'success');
            if (window.alertsManager) {
                window.alertsManager.refresh();
            }
        });

        window.addEventListener('offline', () => {
            console.log('🌐 Gone offline');
            showToast('🌐 Connection lost - working offline', 'warning');
        });

        // Handle keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            this.handleKeyboardShortcuts(e);
        });

        // Handle window resize
        window.addEventListener('resize', this.debounce(() => {
            if (window.disasterMap && window.disasterMap.map) {
                window.disasterMap.map.invalidateSize();
            }
        }, 250));
    }

    initializeComponents() {
        // Components will be initialized by their respective files
        // This is just a placeholder for any app-level initialization
        console.log('🔧 Initializing components...');
    }

    setupServiceWorker() {
        if ('serviceWorker' in navigator) {
            navigator.serviceWorker.register('/sw.js')
                .then(registration => {
                    console.log('📱 Service Worker registered:', registration);
                })
                .catch(error => {
                    console.log('📱 Service Worker registration failed:', error);
                });
        }
    }

    handleKeyboardShortcuts(e) {
        // Only handle shortcuts when not typing in input fields
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') {
            return;
        }

        switch (e.key) {
            case 'Escape':
                // Close any open modals
                this.closeAllModals();
                break;
            case 'F11':
                // Toggle fullscreen
                e.preventDefault();
                if (window.disasterMap) {
                    window.disasterMap.toggleFullscreen();
                }
                break;
            case 'l':
            case 'L':
                if (e.ctrlKey || e.metaKey) {
                    e.preventDefault();
                    if (window.disasterMap) {
                        window.disasterMap.goToCurrentLocation();
                    }
                }
                break;
            case 'r':
            case 'R':
                if (e.ctrlKey || e.metaKey) {
                    e.preventDefault();
                    if (window.alertsManager) {
                        window.alertsManager.refresh();
                    }
                }
                break;
        }
    }

    closeAllModals() {
        const modals = [
            'login-modal',
            'create-alert-modal',
            'alert-modal'
        ];

        modals.forEach(modalId => {
            const modal = document.getElementById(modalId);
            if (modal && !modal.classList.contains('hidden')) {
                modal.classList.add('hidden');
            }
        });
    }

    // Utility Functions
    showToast(message, type = 'info', duration = 5000) {
        const container = document.getElementById('toast-container');
        if (!container) return;

        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.innerHTML = `
            <div class="flex items-center">
                <span class="flex-1">${message}</span>
                <button class="ml-2 text-current hover:opacity-75" onclick="this.parentElement.parentElement.remove()">
                    ×
                </button>
            </div>
        `;

        container.appendChild(toast);

        // Auto remove after duration
        setTimeout(() => {
            if (toast.parentElement) {
                toast.remove();
            }
        }, duration);

        // Remove toast on click
        toast.addEventListener('click', () => {
            toast.remove();
        });
    }

    showLoading(show = true) {
        const spinner = document.getElementById('loading-spinner');
        if (spinner) {
            if (show) {
                spinner.classList.remove('hidden');
            } else {
                spinner.classList.add('hidden');
            }
        }
    }

    hideLoading() {
        this.showLoading(false);
    }

    formatDate(dateString) {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    }

    formatTimeAgo(dateString) {
        const now = new Date();
        const date = new Date(dateString);
        const diff = now - date;
        const minutes = Math.floor(diff / 60000);
        const hours = Math.floor(minutes / 60);
        const days = Math.floor(hours / 24);
        
        if (days > 0) return `${days} day${days > 1 ? 's' : ''} ago`;
        if (hours > 0) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
        if (minutes > 0) return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
        return 'Just now';
    }

    validateEmail(email) {
        const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return re.test(email);
    }

    validateCoordinates(lat, lng) {
        return lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;
    }

    debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }

    throttle(func, limit) {
        let inThrottle;
        return function() {
            const args = arguments;
            const context = this;
            if (!inThrottle) {
                func.apply(context, args);
                inThrottle = true;
                setTimeout(() => inThrottle = false, limit);
            }
        };
    }

    // Error handling
    handleError(error, context = '') {
        console.error(`❌ Error in ${context}:`, error);
        
        let message = 'An unexpected error occurred';
        
        if (error.message) {
            message = error.message;
        } else if (error.statusText) {
            message = error.statusText;
        }
        
        showToast(`❌ ${message}`, 'error');
    }

    // Network utilities
    async makeRequest(url, options = {}) {
        try {
            const response = await fetch(url, {
                headers: {
                    'Content-Type': 'application/json',
                    ...options.headers
                },
                ...options
            });

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }

            return await response.json();
        } catch (error) {
            this.handleError(error, 'API Request');
            throw error;
        }
    }

    // Local storage utilities
    setLocalStorage(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
        } catch (error) {
            console.error('Local storage error:', error);
        }
    }

    getLocalStorage(key, defaultValue = null) {
        try {
            const item = localStorage.getItem(key);
            return item ? JSON.parse(item) : defaultValue;
        } catch (error) {
            console.error('Local storage error:', error);
            return defaultValue;
        }
    }

    removeLocalStorage(key) {
        try {
            localStorage.removeItem(key);
        } catch (error) {
            console.error('Local storage error:', error);
        }
    }

    // Geolocation utilities
    getCurrentPosition() {
        return new Promise((resolve, reject) => {
            if (!navigator.geolocation) {
                reject(new Error('Geolocation is not supported'));
                return;
            }

            navigator.geolocation.getCurrentPosition(
                position => {
                    resolve({
                        lat: position.coords.latitude,
                        lng: position.coords.longitude,
                        accuracy: position.coords.accuracy
                    });
                },
                error => {
                    reject(error);
                },
                {
                    enableHighAccuracy: true,
                    timeout: 10000,
                    maximumAge: 300000 // 5 minutes
                }
            );
        });
    }

    // Notification utilities
    requestNotificationPermission() {
        if ('Notification' in window) {
            return Notification.requestPermission();
        }
        return Promise.resolve('denied');
    }

    showNotification(title, options = {}) {
        if ('Notification' in window && Notification.permission === 'granted') {
            return new Notification(title, {
                icon: '/favicon.ico',
                badge: '/favicon.ico',
                ...options
            });
        }
        return null;
    }

    // Export utilities
    exportAlertsToCSV(alerts) {
        const headers = ['Title', 'Type', 'Severity', 'Status', 'Location', 'Description', 'Created At'];
        const csvContent = [
            headers.join(','),
            ...alerts.map(alert => [
                `"${alert.title}"`,
                alert.type,
                alert.severity,
                alert.status,
                `"${alert.location.address || ''}"`,
                `"${alert.description}"`,
                alert.createdAt
            ].join(','))
        ].join('\n');

        const blob = new Blob([csvContent], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `disaster-alerts-${new Date().toISOString().split('T')[0]}.csv`;
        a.click();
        window.URL.revokeObjectURL(url);
    }

    // Performance monitoring
    measurePerformance(name, fn) {
        const start = performance.now();
        const result = fn();
        const end = performance.now();
        console.log(`⏱️ ${name} took ${(end - start).toFixed(2)}ms`);
        return result;
    }

    async measureAsyncPerformance(name, fn) {
        const start = performance.now();
        const result = await fn();
        const end = performance.now();
        console.log(`⏱️ ${name} took ${(end - start).toFixed(2)}ms`);
        return result;
    }
}

// Initialize the application
const app = new DisasterApp();

// Export for global access
window.DisasterApp = DisasterApp;
window.app = app;

// Handle unhandled promise rejections
window.addEventListener('unhandledrejection', (event) => {
    console.error('Unhandled promise rejection:', event.reason);
    showToast('An unexpected error occurred', 'error');
});

// Handle global errors
window.addEventListener('error', (event) => {
    console.error('Global error:', event.error);
    showToast('An unexpected error occurred', 'error');
}); 