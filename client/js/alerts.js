// Alerts management functionality for Disaster Alert System
class AlertsManager {
    constructor() {
        this.alerts = [];
        this.currentFilters = {
            type: '',
            severity: '',
            status: 'active'
        };
        this.apiBase = 'http://localhost:3000/api';
        this.socket = null;
        
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.setupSocketConnection();
        this.loadAlerts();
        this.loadStats();
    }

    setupEventListeners() {
        // Filter controls
        const typeFilter = document.getElementById('type-filter');
        const severityFilter = document.getElementById('severity-filter');
        const statusFilter = document.getElementById('status-filter');

        if (typeFilter) {
            typeFilter.addEventListener('change', () => {
                this.currentFilters.type = typeFilter.value;
                this.loadAlerts();
            });
        }

        if (severityFilter) {
            severityFilter.addEventListener('change', () => {
                this.currentFilters.severity = severityFilter.value;
                this.loadAlerts();
            });
        }

        if (statusFilter) {
            statusFilter.addEventListener('change', () => {
                this.currentFilters.status = statusFilter.value;
                this.loadAlerts();
            });
        }

        // Create alert button
        const createAlertBtn = document.getElementById('create-alert-btn');
        if (createAlertBtn) {
            createAlertBtn.addEventListener('click', () => {
                this.showCreateAlertModal();
            });
        }

        // Create alert form
        const createAlertForm = document.getElementById('create-alert-form');
        if (createAlertForm) {
            createAlertForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.createAlert();
            });
        }

        // Modal close buttons
        const closeCreateModal = document.getElementById('close-create-modal');
        const cancelCreate = document.getElementById('cancel-create');
        const closeAlertModal = document.getElementById('close-alert-modal');

        if (closeCreateModal) {
            closeCreateModal.addEventListener('click', () => {
                this.hideCreateAlertModal();
            });
        }

        if (cancelCreate) {
            cancelCreate.addEventListener('click', () => {
                this.hideCreateAlertModal();
            });
        }

        if (closeAlertModal) {
            closeAlertModal.addEventListener('click', () => {
                this.hideAlertModal();
            });
        }

        // Close modals on outside click
        const createModal = document.getElementById('create-alert-modal');
        const alertModal = document.getElementById('alert-modal');

        if (createModal) {
            createModal.addEventListener('click', (e) => {
                if (e.target === createModal) {
                    this.hideCreateAlertModal();
                }
            });
        }

        if (alertModal) {
            alertModal.addEventListener('click', (e) => {
                if (e.target === alertModal) {
                    this.hideAlertModal();
                }
            });
        }
    }

    setupSocketConnection() {
        try {
            this.socket = io('http://localhost:3000');
            
            this.socket.on('connect', () => {
                console.log('🔌 Connected to server');
                this.updateConnectionStatus(true);
                this.socket.emit('join-alerts');
            });

            this.socket.on('disconnect', () => {
                console.log('🔌 Disconnected from server');
                this.updateConnectionStatus(false);
            });

            this.socket.on('new-alert', (data) => {
                console.log('🚨 New alert received:', data);
                this.addAlert(data.alert);
                showToast(`🚨 New ${data.alert.type} alert: ${data.alert.title}`, 'warning');
            });

            this.socket.on('alert-updated', (data) => {
                console.log('📝 Alert updated:', data);
                this.updateAlert(data.alert);
                showToast(`📝 Alert updated: ${data.alert.title}`, 'info');
            });

            this.socket.on('alert-deleted', (data) => {
                console.log('🗑️ Alert deleted:', data);
                this.removeAlert(data.alertId);
                showToast(`🗑️ Alert deleted`, 'info');
            });

            this.socket.on('alert-verified', (data) => {
                console.log('✅ Alert verified:', data);
                this.updateAlert(data.alert);
                showToast(`✅ Alert verified: ${data.alert.title}`, 'success');
            });

        } catch (error) {
            console.error('Socket connection error:', error);
        }
    }

    updateConnectionStatus(connected) {
        const statusElement = document.getElementById('connection-status');
        if (statusElement) {
            const indicator = statusElement.querySelector('span');
            const text = statusElement.querySelector('span:last-child');
            
            if (connected) {
                indicator.className = 'inline-block w-2 h-2 bg-green-400 rounded-full mr-2';
                text.textContent = 'Connected';
            } else {
                indicator.className = 'inline-block w-2 h-2 bg-red-400 rounded-full mr-2';
                text.textContent = 'Disconnected';
            }
        }
    }

    async loadAlerts() {
        try {
            showLoading(true);

            const params = new URLSearchParams();
            if (this.currentFilters.type) params.append('type', this.currentFilters.type);
            if (this.currentFilters.severity) params.append('severity', this.currentFilters.severity);
            if (this.currentFilters.status) params.append('status', this.currentFilters.status);

            const headers = {};
            if (window.authManager && window.authManager.getToken()) {
                headers['Authorization'] = `Bearer ${window.authManager.getToken()}`;
            }

            const response = await fetch(`${this.apiBase}/alerts?${params}`, {
                headers: headers
            });

            if (response.ok) {
                const data = await response.json();
                this.alerts = data.alerts;
                this.renderAlerts();
                this.updateMap();
                this.updateStats();
            } else {
                console.error('Failed to load alerts');
                showToast('Failed to load alerts', 'error');
            }
        } catch (error) {
            console.error('Load alerts error:', error);
            showToast('Network error while loading alerts', 'error');
        } finally {
            showLoading(false);
        }
    }

    async loadStats() {
        try {
            const headers = {};
            if (window.authManager && window.authManager.getToken()) {
                headers['Authorization'] = `Bearer ${window.authManager.getToken()}`;
            }

            const response = await fetch(`${this.apiBase}/alerts/stats/summary`, {
                headers: headers
            });

            if (response.ok) {
                const data = await response.json();
                this.updateStats(data);
            }
        } catch (error) {
            console.error('Load stats error:', error);
        }
    }

    renderAlerts() {
        const alertsList = document.getElementById('alerts-list');
        if (!alertsList) return;

        if (this.alerts.length === 0) {
            alertsList.innerHTML = `
                <div class="p-4 text-center text-gray-500">
                    No alerts found
                </div>
            `;
            return;
        }

        alertsList.innerHTML = this.alerts.map(alert => this.createAlertCard(alert)).join('');
    }

    createAlertCard(alert) {
        const severityColors = {
            low: '#28a745',
            medium: '#ffc107',
            high: '#fd7e14',
            critical: '#dc3545'
        };

        const typeIcons = {
            earthquake: '🌋',
            flood: '🌊',
            fire: '🔥',
            hurricane: '🌀',
            tornado: '🌪️',
            tsunami: '🌊',
            volcano: '🌋',
            landslide: '🏔️',
            other: '⚠️'
        };

        const icon = typeIcons[alert.type] || '⚠️';
        const color = severityColors[alert.severity] || '#6c757d';
        const timeAgo = this.getTimeAgo(alert.createdAt);

        return `
            <div class="alert-card ${alert.severity} p-4 border-b hover:bg-gray-50" data-alert-id="${alert._id}">
                <div class="flex items-start justify-between">
                    <div class="flex-1">
                        <div class="flex items-center mb-2">
                            <span class="alert-type-icon">${icon}</span>
                            <h3 class="font-semibold text-gray-800">${alert.title}</h3>
                            <span class="ml-auto status-badge ${alert.status}">${alert.status}</span>
                        </div>
                        
                        <p class="text-sm text-gray-600 mb-2 line-clamp-2">${alert.description}</p>
                        
                        <div class="flex items-center justify-between text-xs text-gray-500">
                            <div class="flex items-center">
                                <div class="severity-indicator ${alert.severity}" style="background-color: ${color};"></div>
                                <span>${alert.severity.toUpperCase()}</span>
                            </div>
                            <div class="text-right">
                                <div>📍 ${alert.location.address || 'Unknown location'}</div>
                                <div>⏰ ${timeAgo}</div>
                            </div>
                        </div>
                        
                        ${alert.evacuation.required ? `
                        <div class="mt-2 text-red-600 font-semibold text-sm">
                            🚨 EVACUATION REQUIRED
                        </div>
                        ` : ''}
                    </div>
                </div>
                
                ${this.canManageAlert(alert) ? `
                <div class="mt-3 flex space-x-2">
                    <button class="text-blue-600 hover:text-blue-800 text-sm" onclick="alertsManager.editAlert('${alert._id}')">
                        Edit
                    </button>
                    ${window.authManager && window.authManager.canDeleteAlerts() ? `
                    <button class="text-red-600 hover:text-red-800 text-sm" onclick="alertsManager.deleteAlert('${alert._id}')">
                        Delete
                    </button>
                    ` : ''}
                </div>
                ` : ''}
            </div>
        `;
    }

    getTimeAgo(dateString) {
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

    updateMap() {
        if (window.disasterMap) {
            window.disasterMap.clearMap();
            window.disasterMap.addAlerts(this.alerts);
        }
    }

    updateStats(data = null) {
        if (!data) {
            // Calculate stats from current alerts
            const total = this.alerts.length;
            const active = this.alerts.filter(a => a.status === 'active').length;
            const critical = this.alerts.filter(a => a.severity === 'critical').length;

            document.getElementById('total-alerts').textContent = total;
            document.getElementById('active-alerts').textContent = active;
            document.getElementById('critical-alerts').textContent = critical;
        } else {
            // Use provided stats data
            document.getElementById('total-alerts').textContent = data.summary?.total || 0;
            document.getElementById('active-alerts').textContent = data.summary?.active || 0;
            document.getElementById('critical-alerts').textContent = data.summary?.critical || 0;
        }
    }

    addAlert(alert) {
        // Add to beginning of array
        this.alerts.unshift(alert);
        this.renderAlerts();
        this.updateMap();
        this.updateStats();
    }

    updateAlert(alert) {
        const index = this.alerts.findIndex(a => a._id === alert._id);
        if (index !== -1) {
            this.alerts[index] = alert;
            this.renderAlerts();
            this.updateMap();
            this.updateStats();
        }
    }

    removeAlert(alertId) {
        this.alerts = this.alerts.filter(a => a._id !== alertId);
        this.renderAlerts();
        this.updateMap();
        this.updateStats();
    }

    async createAlert() {
        const formData = {
            type: document.getElementById('alert-type').value,
            severity: document.getElementById('alert-severity').value,
            title: document.getElementById('alert-title-input').value,
            description: document.getElementById('alert-description').value,
            location: {
                coordinates: [
                    parseFloat(document.getElementById('alert-lng').value),
                    parseFloat(document.getElementById('alert-lat').value)
                ],
                address: document.getElementById('alert-address').value
            }
        };

        // Validate required fields
        if (!formData.type || !formData.severity || !formData.title || !formData.description) {
            showToast('Please fill in all required fields', 'error');
            return;
        }

        if (!formData.location.coordinates[0] || !formData.location.coordinates[1]) {
            showToast('Please provide valid coordinates', 'error');
            return;
        }

        try {
            showLoading(true);

            const response = await fetch(`${this.apiBase}/alerts`, {
                method: 'POST',
                headers: window.authManager.getAuthHeaders(),
                body: JSON.stringify(formData)
            });

            const data = await response.json();

            if (response.ok) {
                this.hideCreateAlertModal();
                showToast('✅ Alert created successfully', 'success');
                this.loadAlerts();
            } else {
                showToast(data.error || 'Failed to create alert', 'error');
            }
        } catch (error) {
            console.error('Create alert error:', error);
            showToast('Network error while creating alert', 'error');
        } finally {
            showLoading(false);
        }
    }

    async editAlert(alertId) {
        const alert = this.alerts.find(a => a._id === alertId);
        if (!alert) return;

        // For now, just show the alert details
        // In a full implementation, you'd show an edit form
        if (window.disasterMap) {
            window.disasterMap.showAlertDetails(alert);
        }
    }

    async deleteAlert(alertId) {
        if (!confirm('Are you sure you want to delete this alert?')) {
            return;
        }

        try {
            const response = await fetch(`${this.apiBase}/alerts/${alertId}`, {
                method: 'DELETE',
                headers: window.authManager.getAuthHeaders()
            });

            if (response.ok) {
                showToast('✅ Alert deleted successfully', 'success');
                this.removeAlert(alertId);
            } else {
                const data = await response.json();
                showToast(data.error || 'Failed to delete alert', 'error');
            }
        } catch (error) {
            console.error('Delete alert error:', error);
            showToast('Network error while deleting alert', 'error');
        }
    }

    showCreateAlertModal() {
        const modal = document.getElementById('create-alert-modal');
        if (modal) {
            modal.classList.remove('hidden');
        }
    }

    hideCreateAlertModal() {
        const modal = document.getElementById('create-alert-modal');
        if (modal) {
            modal.classList.add('hidden');
            // Reset form
            const form = document.getElementById('create-alert-form');
            if (form) {
                form.reset();
            }
        }
    }

    hideAlertModal() {
        const modal = document.getElementById('alert-modal');
        if (modal) {
            modal.classList.add('hidden');
        }
    }

    canManageAlert(alert) {
        if (!window.authManager || !window.authManager.isAuthenticated()) {
            return false;
        }

        const user = window.authManager.getCurrentUser();
        
        // Admins can manage all alerts
        if (user.role === 'admin') {
            return true;
        }

        // Responders can only manage their own alerts
        if (user.role === 'responder' && alert.createdBy && alert.createdBy._id === user._id) {
            return true;
        }

        return false;
    }

    // Public methods for external use
    getAlerts() {
        return this.alerts;
    }

    getAlertById(alertId) {
        return this.alerts.find(a => a._id === alertId);
    }

    refresh() {
        this.loadAlerts();
        this.loadStats();
    }
}

// Initialize alerts manager when DOM is loaded
let alertsManager;

document.addEventListener('DOMContentLoaded', () => {
    alertsManager = new AlertsManager();
    window.alertsManager = alertsManager;
});

// Export for use in other modules
window.AlertsManager = AlertsManager; 