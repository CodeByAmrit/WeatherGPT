// External Data Sources Integration
const axios = require('axios');

class DisasterDataSources {
    constructor() {
        this.apis = {
            // USGS Earthquake API
            usgs: {
                baseUrl: 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary',
                endpoints: {
                    all: '/all_day.geojson',
                    significant: '/significant_day.geojson',
                    mag4: '/4.5_day.geojson',
                    mag2: '/2.5_day.geojson'
                }
            },
            // NOAA Weather Alerts
            noaa: {
                baseUrl: 'https://api.weather.gov/alerts/active',
                headers: {
                    'User-Agent': 'DisasterMap/1.0 (Emergency Response System)'
                }
            },
            // NASA FIRMS (Fire Information)
            nasa: {
                baseUrl: 'https://firms.modaps.eosdis.nasa.gov/api/area/csv',
                apiKey: process.env.NASA_API_KEY || ''
            },
            // GDACS (Global Disaster Alert and Coordination System)
            gdacs: {
                baseUrl: 'https://www.gdacs.org/xml/rss.xml'
            }
        };
    }

    // Fetch USGS Earthquake Data
    async fetchUSGSEarthquakes(magnitude = 'all') {
        try {
            const endpoint = this.apis.usgs.endpoints[magnitude] || this.apis.usgs.endpoints.all;
            const response = await axios.get(`${this.apis.usgs.baseUrl}${endpoint}`);
            
            return response.data.features.map(feature => ({
                type: 'earthquake',
                title: `Earthquake M${feature.properties.mag} - ${feature.properties.place}`,
                description: `Magnitude ${feature.properties.mag} earthquake detected at ${feature.properties.place}`,
                location: {
                    type: 'Point',
                    coordinates: feature.geometry.coordinates,
                    address: feature.properties.place
                },
                severity: this.calculateEarthquakeSeverity(feature.properties.mag),
                status: 'active',
                externalId: feature.id,
                source: 'USGS',
                magnitude: feature.properties.mag,
                time: new Date(feature.properties.time),
                url: feature.properties.url
            }));
        } catch (error) {
            console.error('USGS API Error:', error.message);
            return [];
        }
    }

    // Fetch NOAA Weather Alerts
    async fetchNOAAAlerts() {
        try {
            const response = await axios.get(this.apis.noaa.baseUrl, {
                headers: this.apis.noaa.headers
            });
            
            return response.data.features.map(feature => ({
                type: this.mapNOAAType(feature.properties.event),
                title: `${feature.properties.event} - ${feature.properties.areaDesc}`,
                description: feature.properties.description,
                location: {
                    type: 'Point',
                    coordinates: this.extractCoordinates(feature.geometry),
                    address: feature.properties.areaDesc
                },
                severity: this.mapNOAASeverity(feature.properties.severity),
                status: 'active',
                externalId: feature.id,
                source: 'NOAA',
                effective: new Date(feature.properties.effective),
                expires: new Date(feature.properties.expires)
            }));
        } catch (error) {
            console.error('NOAA API Error:', error.message);
            return [];
        }
    }

    // Fetch NASA FIRMS Fire Data
    async fetchNASAFires(area = 'usa') {
        try {
            if (!this.apis.nasa.apiKey) {
                console.warn('NASA API key not configured');
                return [];
            }

            const response = await axios.get(`${this.apis.nasa.baseUrl}/${this.apis.nasa.apiKey}/MODIS_NRT/${area}/1`);
            
            // Parse CSV response
            const lines = response.data.split('\n');
            const headers = lines[0].split(',');
            
            return lines.slice(1).map(line => {
                const values = line.split(',');
                const fire = {};
                headers.forEach((header, index) => {
                    fire[header.trim()] = values[index];
                });
                
                return {
                    type: 'fire',
                    title: `Wildfire detected - ${fire.country || 'Unknown location'}`,
                    description: `Fire detected by satellite with confidence ${fire.confidence}%`,
                    location: {
                        type: 'Point',
                        coordinates: [parseFloat(fire.longitude), parseFloat(fire.latitude)],
                        address: `${fire.country}, ${fire.state || ''}`
                    },
                    severity: this.calculateFireSeverity(fire.confidence),
                    status: 'active',
                    externalId: fire.hotspot_id,
                    source: 'NASA FIRMS',
                    confidence: fire.confidence,
                    time: new Date(fire.acq_date + ' ' + fire.acq_time)
                };
            });
        } catch (error) {
            console.error('NASA FIRMS API Error:', error.message);
            return [];
        }
    }

    // Fetch GDACS Global Alerts
    async fetchGDACSAlerts() {
        try {
            const response = await axios.get(this.apis.gdacs.baseUrl);
            
            // Parse RSS/XML response
            const alerts = [];
            const items = response.data.match(/<item>([\s\S]*?)<\/item>/g);
            
            items.forEach(item => {
                const title = item.match(/<title>(.*?)<\/title>/)?.[1];
                const description = item.match(/<description>(.*?)<\/description>/)?.[1];
                const link = item.match(/<link>(.*?)<\/link>/)?.[1];
                
                if (title && description) {
                    alerts.push({
                        type: this.extractGDACSType(title),
                        title: title,
                        description: description,
                        location: {
                            type: 'Point',
                            coordinates: this.extractGDACSCoordinates(description),
                            address: this.extractGDACSLocation(description)
                        },
                        severity: this.extractGDACSSeverity(title),
                        status: 'active',
                        externalId: link,
                        source: 'GDACS',
                        url: link
                    });
                }
            });
            
            return alerts;
        } catch (error) {
            console.error('GDACS API Error:', error.message);
            return [];
        }
    }

    // Helper methods for data processing
    calculateEarthquakeSeverity(magnitude) {
        if (magnitude >= 7.0) return 'critical';
        if (magnitude >= 6.0) return 'high';
        if (magnitude >= 5.0) return 'medium';
        return 'low';
    }

    calculateFireSeverity(confidence) {
        if (confidence >= 90) return 'critical';
        if (confidence >= 70) return 'high';
        if (confidence >= 50) return 'medium';
        return 'low';
    }

    mapNOAAType(eventType) {
        const typeMap = {
            'Severe Thunderstorm Warning': 'storm',
            'Tornado Warning': 'tornado',
            'Flash Flood Warning': 'flood',
            'Hurricane Warning': 'hurricane',
            'Tsunami Warning': 'tsunami',
            'Volcano Warning': 'volcano'
        };
        return typeMap[eventType] || 'other';
    }

    mapNOAASeverity(severity) {
        const severityMap = {
            'Extreme': 'critical',
            'Severe': 'high',
            'Moderate': 'medium',
            'Minor': 'low'
        };
        return severityMap[severity] || 'medium';
    }

    extractCoordinates(geometry) {
        // Extract center point from geometry
        if (geometry && geometry.coordinates) {
            const coords = geometry.coordinates[0];
            const center = coords.reduce((acc, coord) => {
                acc[0] += coord[0];
                acc[1] += coord[1];
                return acc;
            }, [0, 0]);
            return [center[0] / coords.length, center[1] / coords.length];
        }
        return [0, 0];
    }

    extractGDACSType(title) {
        if (title.includes('Earthquake')) return 'earthquake';
        if (title.includes('Flood')) return 'flood';
        if (title.includes('Storm')) return 'hurricane';
        if (title.includes('Volcano')) return 'volcano';
        return 'other';
    }

    extractGDACSSeverity(title) {
        if (title.includes('Red')) return 'critical';
        if (title.includes('Orange')) return 'high';
        if (title.includes('Yellow')) return 'medium';
        return 'low';
    }

    extractGDACSCoordinates(description) {
        // Extract coordinates from GDACS description
        const coordMatch = description.match(/(\d+\.\d+),?\s*(\d+\.\d+)/);
        if (coordMatch) {
            return [parseFloat(coordMatch[2]), parseFloat(coordMatch[1])];
        }
        return [0, 0];
    }

    extractGDACSLocation(description) {
        // Extract location from GDACS description
        const locationMatch = description.match(/Location:\s*([^,]+)/);
        return locationMatch ? locationMatch[1].trim() : 'Unknown location';
    }

    // Fetch all data sources
    async fetchAllData() {
        const [earthquakes, weatherAlerts, fires, gdacsAlerts] = await Promise.allSettled([
            this.fetchUSGSEarthquakes(),
            this.fetchNOAAAlerts(),
            this.fetchNASAFires(),
            this.fetchGDACSAlerts()
        ]);

        return {
            earthquakes: earthquakes.status === 'fulfilled' ? earthquakes.value : [],
            weatherAlerts: weatherAlerts.status === 'fulfilled' ? weatherAlerts.value : [],
            fires: fires.status === 'fulfilled' ? fires.value : [],
            gdacsAlerts: gdacsAlerts.status === 'fulfilled' ? gdacsAlerts.value : []
        };
    }
}

module.exports = new DisasterDataSources(); 