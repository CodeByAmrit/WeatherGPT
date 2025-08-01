// Map functionality for Disaster Alert System
class DisasterMap {
    constructor() {
        this.map = null;
        this.markers = new Map();
        this.markerClusterGroup = null;
        this.currentLocation = null;
        this.isFullscreen = false;
        
        this.init();
    }

    init() {
        // Initialize the map
        this.map = L.map('map', {
            center: [39.8283, -98.5795], // Center of USA
            zoom: 4,
            zoomControl: true,
            attributionControl: true
        });

        // Add tile layer (OpenStreetMap)
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '© OpenStreetMap contributors',
            maxZoom: 19
        }).addTo(this.map);

        // Initialize marker clustering
        this.markerClusterGroup = L.markerClusterGroup({
            chunkedLoading: true,
            maxClusterRadius: 50,
            spiderfyOnMaxZoom: true,
            showCoverageOnHover: false,
            zoomToBoundsOnClick: true,
            iconCreateFunction: function(cluster) {
                const count = cluster.getChildCount();
                let size, className;
                
                if (count < 10) {
                    size = 'small';
                    className = 'marker-cluster-small';
                } else if (count < 100) {
                    size = 'medium';
                    className = 'marker-cluster-medium';
                } else {
                    size = 'large';
                    className = 'marker-cluster-large';
                }
                
                return L.divIcon({
                    html: `<div><span>${count}</span></div>`,
                    className: `marker-cluster ${className}`,
                    iconSize: L.point(40, 40)
                });
            }
        });

        this.map.addLayer(this.markerClusterGroup);

        // Add map controls
        this.addMapControls();

        // Get user location
        this.getCurrentLocation();

        // Add event listeners
        this.addEventListeners();
    }

    addMapControls() {
        // Fullscreen control
        const fullscreenControl = L.Control.extend({
            options: {
                position: 'topright'
            },

            onAdd: () => {
                const container = L.DomUtil.create('div', 'leaflet-bar leaflet-control');
                const button = L.DomUtil.create('a', 'leaflet-control-zoom-in', container);
                button.innerHTML = '⛶';
                button.title = 'Toggle Fullscreen';
                button.style.width = '30px';
                button.style.height = '30px';
                button.style.lineHeight = '30px';
                button.style.textAlign = 'center';
                button.style.fontSize = '18px';

                L.DomEvent.on(button, 'click', (e) => {
                    L.DomEvent.stopPropagation(e);
                    this.toggleFullscreen();
                });

                return container;
            }
        });

        this.map.addControl(new fullscreenControl());

        // Location control
        const locationControl = L.Control.extend({
            options: {
                position: 'topright'
            },

            onAdd: () => {
                const container = L.DomUtil.create('div', 'leaflet-bar leaflet-control');
                const button = L.DomUtil.create('a', 'leaflet-control-zoom-in', container);
                button.innerHTML = '📍';
                button.title = 'Go to my location';
                button.style.width = '30px';
                button.style.height = '30px';
                button.style.lineHeight = '30px';
                button.style.textAlign = 'center';
                button.style.fontSize = '18px';

                L.DomEvent.on(button, 'click', (e) => {
                    L.DomEvent.stopPropagation(e);
                    this.goToCurrentLocation();
                });

                return container;
            }
        });

        this.map.addControl(new locationControl());
    }

    addEventListeners() {
        // Map click event
        this.map.on('click', (e) => {
            // Handle map click for creating alerts
            if (window.currentUser && (window.currentUser.role === 'admin' || window.currentUser.role === 'responder')) {
                this.handleMapClick(e);
            }
        });

        // Map move event for updating location-based filters
        this.map.on('moveend', () => {
            this.updateLocationBasedFilters();
        });
    }

    handleMapClick(e) {
        const { lat, lng } = e.latlng;
        
        // Pre-fill coordinates in create alert form
        const latInput = document.getElementById('alert-lat');
        const lngInput = document.getElementById('alert-lng');
        
        if (latInput && lngInput) {
            latInput.value = lat.toFixed(6);
            lngInput.value = lng.toFixed(6);
        }

        // Show create alert modal
        const createModal = document.getElementById('create-alert-modal');
        if (createModal) {
            createModal.classList.remove('hidden');
        }
    }

    getCurrentLocation() {
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    this.currentLocation = {
                        lat: position.coords.latitude,
                        lng: position.coords.longitude
                    };
                    
                    // Add user location marker
                    this.addUserLocationMarker();
                    
                    console.log('📍 User location obtained:', this.currentLocation);
                },
                (error) => {
                    console.warn('⚠️ Could not get user location:', error.message);
                },
                {
                    enableHighAccuracy: true,
                    timeout: 10000,
                    maximumAge: 300000 // 5 minutes
                }
            );
        }
    }

    addUserLocationMarker() {
        if (!this.currentLocation) return;

        const userIcon = L.divIcon({
            className: 'user-location-marker',
            html: '<div style="background-color: #3b82f6; width: 16px; height: 16px; border-radius: 50%; border: 3px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.3);"></div>',
            iconSize: [16, 16],
            iconAnchor: [8, 8]
        });

        const userMarker = L.marker([this.currentLocation.lat, this.currentLocation.lng], {
            icon: userIcon,
            title: 'Your Location'
        }).addTo(this.map);

        // Add popup
        userMarker.bindPopup('<b>Your Location</b><br>This is where you are located.');
    }

    goToCurrentLocation() {
        if (this.currentLocation) {
            this.map.setView([this.currentLocation.lat, this.currentLocation.lng], 12);
            showToast('📍 Moved to your location', 'info');
        } else {
            showToast('📍 Location not available', 'warning');
            this.getCurrentLocation();
        }
    }

    toggleFullscreen() {
        const mapContainer = document.getElementById('map');
        
        if (!this.isFullscreen) {
            if (mapContainer.requestFullscreen) {
                mapContainer.requestFullscreen();
            } else if (mapContainer.webkitRequestFullscreen) {
                mapContainer.webkitRequestFullscreen();
            } else if (mapContainer.msRequestFullscreen) {
                mapContainer.msRequestFullscreen();
            }
        } else {
            if (document.exitFullscreen) {
                document.exitFullscreen();
            } else if (document.webkitExitFullscreen) {
                document.webkitExitFullscreen();
            } else if (document.msExitFullscreen) {
                document.msExitFullscreen();
            }
        }
    }

    addAlertMarker(alert) {
        // Remove existing marker if it exists
        this.removeAlertMarker(alert._id);

        const { lat, lng } = alert.location.coordinates;
        const severity = alert.severity;
        const type = alert.type;

        // Create custom icon based on severity and type
        const icon = this.createAlertIcon(severity, type);

        const marker = L.marker([lng, lat], {
            icon: icon,
            title: alert.title
        });

        // Add popup with alert information
        const popupContent = this.createPopupContent(alert);
        marker.bindPopup(popupContent, {
            maxWidth: 300,
            className: 'alert-popup'
        });

        // Add click event to show alert details
        marker.on('click', () => {
            this.showAlertDetails(alert);
        });

        // Add marker to cluster group
        this.markerClusterGroup.addLayer(marker);

        // Store marker reference
        this.markers.set(alert._id, marker);

        // Add to map if not clustered
        if (!marker._icon) {
            marker.addTo(this.map);
        }
    }

    createAlertIcon(severity, type) {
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

        const severityColors = {
            low: '#28a745',
            medium: '#ffc107',
            high: '#fd7e14',
            critical: '#dc3545'
        };

        const icon = typeIcons[type] || '⚠️';
        const color = severityColors[severity] || '#6c757d';

        return L.divIcon({
            className: `alert-marker ${severity}`,
            html: `<div style="background-color: ${color}; width: 24px; height: 24px; border-radius: 50%; border: 2px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.3); display: flex; align-items: center; justify-content: center; font-size: 12px; color: white;">${icon}</div>`,
            iconSize: [24, 24],
            iconAnchor: [12, 12]
        });
    }

    createPopupContent(alert) {
        const severityColors = {
            low: '#28a745',
            medium: '#ffc107',
            high: '#fd7e14',
            critical: '#dc3545'
        };

        const color = severityColors[alert.severity] || '#6c757d';
        const timeAgo = this.getTimeAgo(alert.createdAt);

        return `
            <div class="alert-popup-content">
                <div class="flex items-center mb-2">
                    <div class="severity-indicator ${alert.severity}" style="background-color: ${color};"></div>
                    <h3 class="font-semibold text-lg">${alert.title}</h3>
                </div>
                <p class="text-sm text-gray-600 mb-2">${alert.description}</p>
                <div class="text-xs text-gray-500">
                    <div>📍 ${alert.location.address || 'Unknown location'}</div>
                    <div>⏰ ${timeAgo}</div>
                    <div>🚨 ${alert.severity.toUpperCase()}</div>
                </div>
                ${alert.evacuation.required ? '<div class="mt-2 text-red-600 font-semibold">🚨 EVACUATION REQUIRED</div>' : ''}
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

    removeAlertMarker(alertId) {
        const marker = this.markers.get(alertId);
        if (marker) {
            this.markerClusterGroup.removeLayer(marker);
            this.markers.delete(alertId);
        }
    }

    updateAlertMarker(alert) {
        this.removeAlertMarker(alert._id);
        this.addAlertMarker(alert);
    }

    clearAllMarkers() {
        this.markerClusterGroup.clearLayers();
        this.markers.clear();
    }

    showAlertDetails(alert) {
        // Populate alert modal
        document.getElementById('alert-title').textContent = alert.title;
        
        const content = document.getElementById('alert-content');
        content.innerHTML = this.createAlertDetailContent(alert);
        
        // Show modal
        document.getElementById('alert-modal').classList.remove('hidden');
    }

    createAlertDetailContent(alert) {
        const severityColors = {
            low: '#28a745',
            medium: '#ffc107',
            high: '#fd7e14',
            critical: '#dc3545'
        };

        const color = severityColors[alert.severity] || '#6c757d';
        const timeAgo = this.getTimeAgo(alert.createdAt);

        return `
            <div class="space-y-4">
                <div class="flex items-center">
                    <div class="severity-indicator ${alert.severity}" style="background-color: ${color};"></div>
                    <span class="text-sm font-medium text-gray-500">${alert.severity.toUpperCase()}</span>
                    <span class="ml-auto text-sm text-gray-500">${timeAgo}</span>
                </div>
                
                <div>
                    <h4 class="font-semibold text-gray-800">Description</h4>
                    <p class="text-gray-600">${alert.description}</p>
                </div>
                
                <div>
                    <h4 class="font-semibold text-gray-800">Location</h4>
                    <p class="text-gray-600">${alert.location.address || 'Unknown location'}</p>
                    <p class="text-sm text-gray-500">Coordinates: ${alert.location.coordinates[1].toFixed(6)}, ${alert.location.coordinates[0].toFixed(6)}</p>
                </div>
                
                ${alert.evacuation.required ? `
                <div class="evacuation-warning">
                    🚨 EVACUATION REQUIRED 🚨
                </div>
                ` : ''}
                
                ${alert.casualties.injured > 0 || alert.casualties.fatalities > 0 || alert.casualties.missing > 0 ? `
                <div>
                    <h4 class="font-semibold text-gray-800">Casualties</h4>
                    <div class="grid grid-cols-3 gap-4 text-sm">
                        <div class="text-center">
                            <div class="font-semibold text-blue-600">${alert.casualties.injured}</div>
                            <div class="text-gray-500">Injured</div>
                        </div>
                        <div class="text-center">
                            <div class="font-semibold text-red-600">${alert.casualties.fatalities}</div>
                            <div class="text-gray-500">Fatalities</div>
                        </div>
                        <div class="text-center">
                            <div class="font-semibold text-orange-600">${alert.casualties.missing}</div>
                            <div class="text-gray-500">Missing</div>
                        </div>
                    </div>
                </div>
                ` : ''}
                
                ${alert.resources.emergencyServices && alert.resources.emergencyServices.length > 0 ? `
                <div>
                    <h4 class="font-semibold text-gray-800">Emergency Services</h4>
                    <p class="text-gray-600">${alert.resources.emergencyServices.join(', ')}</p>
                </div>
                ` : ''}
                
                ${alert.resources.contactNumbers && alert.resources.contactNumbers.length > 0 ? `
                <div>
                    <h4 class="font-semibold text-gray-800">Emergency Contacts</h4>
                    <p class="text-gray-600">${alert.resources.contactNumbers.join(', ')}</p>
                </div>
                ` : ''}
                
                <div class="text-xs text-gray-500">
                    <p>Reported by: ${alert.createdBy?.name || 'Unknown'}</p>
                    <p>Alert ID: ${alert._id}</p>
                </div>
            </div>
        `;
    }

    updateLocationBasedFilters() {
        const bounds = this.map.getBounds();
        const center = this.map.getCenter();
        
        // Update filters with current map bounds
        // This could be used to fetch alerts within the current view
        console.log('Map bounds updated:', bounds);
        console.log('Map center:', center);
    }

    // Public methods for external use
    addAlerts(alerts) {
        alerts.forEach(alert => {
            this.addAlertMarker(alert);
        });
    }

    updateAlert(alert) {
        this.updateAlertMarker(alert);
    }

    removeAlert(alertId) {
        this.removeAlertMarker(alertId);
    }

    clearMap() {
        this.clearAllMarkers();
    }

    getMap() {
        return this.map;
    }
}

// Initialize map when DOM is loaded
let disasterMap;

document.addEventListener('DOMContentLoaded', () => {
    disasterMap = new DisasterMap();
});

// Export for use in other modules
window.disasterMap = disasterMap; 