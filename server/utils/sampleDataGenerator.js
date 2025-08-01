// Sample Data Generator for Testing and Demo
const Alert = require('../models/Alert');
const User = require('../models/User');

class SampleDataGenerator {
    constructor() {
        this.sampleData = {
            earthquakes: [
                {
                    type: 'earthquake',
                    title: 'Major Earthquake - San Francisco Bay Area',
                    description: 'Magnitude 6.8 earthquake detected in the San Francisco Bay Area. Multiple aftershocks reported.',
                    location: {
                        type: 'Point',
                        coordinates: [-122.4194, 37.7749],
                        address: 'San Francisco, CA, USA'
                    },
                    severity: 'critical',
                    magnitude: 6.8,
                    depth: 12.5
                },
                {
                    type: 'earthquake',
                    title: 'Moderate Earthquake - Los Angeles',
                    description: 'Magnitude 5.2 earthquake near Los Angeles. Minor damage reported.',
                    location: {
                        type: 'Point',
                        coordinates: [-118.2437, 34.0522],
                        address: 'Los Angeles, CA, USA'
                    },
                    severity: 'medium',
                    magnitude: 5.2,
                    depth: 8.3
                }
            ],
            fires: [
                {
                    type: 'fire',
                    title: 'Wildfire - Northern California',
                    description: 'Large wildfire spreading rapidly in Northern California. Evacuation orders issued.',
                    location: {
                        type: 'Point',
                        coordinates: [-121.4944, 38.5816],
                        address: 'Sacramento, CA, USA'
                    },
                    severity: 'high',
                    affectedArea: { radius: 50, unit: 'km' }
                },
                {
                    type: 'fire',
                    title: 'Forest Fire - Oregon',
                    description: 'Forest fire detected in Oregon wilderness area.',
                    location: {
                        type: 'Point',
                        coordinates: [-122.6765, 45.5152],
                        address: 'Portland, OR, USA'
                    },
                    severity: 'medium',
                    affectedArea: { radius: 25, unit: 'km' }
                }
            ],
            floods: [
                {
                    type: 'flood',
                    title: 'Flash Flood - Houston Area',
                    description: 'Flash flooding reported in Houston metropolitan area. Roads closed.',
                    location: {
                        type: 'Point',
                        coordinates: [-95.3698, 29.7604],
                        address: 'Houston, TX, USA'
                    },
                    severity: 'high',
                    affectedArea: { radius: 30, unit: 'km' }
                }
            ],
            hurricanes: [
                {
                    type: 'hurricane',
                    title: 'Hurricane Warning - Florida Coast',
                    description: 'Category 3 hurricane approaching Florida coast. Evacuation orders in effect.',
                    location: {
                        type: 'Point',
                        coordinates: [-80.1918, 25.7617],
                        address: 'Miami, FL, USA'
                    },
                    severity: 'critical',
                    affectedArea: { radius: 200, unit: 'km' }
                }
            ],
            tornadoes: [
                {
                    type: 'tornado',
                    title: 'Tornado Warning - Oklahoma',
                    description: 'Tornado warning issued for central Oklahoma. Take shelter immediately.',
                    location: {
                        type: 'Point',
                        coordinates: [-97.5164, 35.4676],
                        address: 'Oklahoma City, OK, USA'
                    },
                    severity: 'critical',
                    affectedArea: { radius: 15, unit: 'km' }
                }
            ],
            volcanoes: [
                {
                    type: 'volcano',
                    title: 'Volcanic Activity - Hawaii',
                    description: 'Increased volcanic activity detected at Kilauea. Ash plume visible.',
                    location: {
                        type: 'Point',
                        coordinates: [-155.2849, 19.4194],
                        address: 'Hawaii Volcanoes National Park, HI, USA'
                    },
                    severity: 'high',
                    affectedArea: { radius: 20, unit: 'km' }
                }
            ]
        };
    }

    async generateSampleData(count = 20) {
        try {
            console.log('🎲 Generating sample disaster data...');
            
            // Get or create admin user
            let adminUser = await User.findOne({ role: 'admin' });
            if (!adminUser) {
                adminUser = new User({
                    name: 'System Admin',
                    email: 'admin@disastermap.com',
                    password: 'admin123',
                    role: 'admin',
                    organization: 'Disaster Map System'
                });
                await adminUser.save();
            }

            const allAlerts = [];
            
            // Generate random alerts from sample data
            for (let i = 0; i < count; i++) {
                const alertType = this.getRandomAlertType();
                const baseAlert = this.getRandomAlert(alertType);
                
                // Add random variations
                const alert = {
                    ...baseAlert,
                    title: this.varyTitle(baseAlert.title, i),
                    description: this.varyDescription(baseAlert.description, i),
                    location: this.getRandomLocation(),
                    severity: this.getRandomSeverity(),
                    status: this.getRandomStatus(),
                    createdBy: adminUser._id,
                    verifiedBy: adminUser._id,
                    verifiedAt: new Date(),
                    createdAt: this.getRandomDate(),
                    updatedAt: new Date(),
                    casualties: this.generateCasualties(),
                    resources: this.generateResources(),
                    evacuation: this.generateEvacuationInfo()
                };

                allAlerts.push(alert);
            }

            // Save to database
            const savedAlerts = await Alert.insertMany(allAlerts);
            
            console.log(`✅ Generated ${savedAlerts.length} sample alerts`);
            return savedAlerts;

        } catch (error) {
            console.error('❌ Error generating sample data:', error);
            throw error;
        }
    }

    getRandomAlertType() {
        const types = ['earthquake', 'fire', 'flood', 'hurricane', 'tornado', 'volcano'];
        return types[Math.floor(Math.random() * types.length)];
    }

    getRandomAlert(type) {
        const alerts = this.sampleData[type + 's'] || this.sampleData.earthquakes;
        return alerts[Math.floor(Math.random() * alerts.length)];
    }

    getRandomLocation() {
        const locations = [
            { coords: [-74.0060, 40.7128], address: 'New York, NY, USA' },
            { coords: [-87.6298, 41.8781], address: 'Chicago, IL, USA' },
            { coords: [-118.2437, 34.0522], address: 'Los Angeles, CA, USA' },
            { coords: [-95.3698, 29.7604], address: 'Houston, TX, USA' },
            { coords: [-80.1918, 25.7617], address: 'Miami, FL, USA' },
            { coords: [-122.4194, 37.7749], address: 'San Francisco, CA, USA' },
            { coords: [-104.9903, 39.7392], address: 'Denver, CO, USA' },
            { coords: [-122.6765, 45.5152], address: 'Portland, OR, USA' },
            { coords: [-97.5164, 35.4676], address: 'Oklahoma City, OK, USA' },
            { coords: [-84.3880, 33.7490], address: 'Atlanta, GA, USA' }
        ];

        const location = locations[Math.floor(Math.random() * locations.length)];
        
        // Add some random variation to coordinates
        const latVariation = (Math.random() - 0.5) * 2; // ±1 degree
        const lngVariation = (Math.random() - 0.5) * 2; // ±1 degree
        
        return {
            type: 'Point',
            coordinates: [
                location.coords[0] + lngVariation,
                location.coords[1] + latVariation
            ],
            address: location.address
        };
    }

    getRandomSeverity() {
        const severities = ['low', 'medium', 'high', 'critical'];
        const weights = [0.3, 0.4, 0.2, 0.1]; // More medium, fewer critical
        return this.weightedRandom(severities, weights);
    }

    getRandomStatus() {
        const statuses = ['active', 'resolved', 'false_alarm'];
        const weights = [0.7, 0.2, 0.1]; // Mostly active
        return this.weightedRandom(statuses, weights);
    }

    getRandomDate() {
        // Random date within last 30 days
        const now = new Date();
        const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        return new Date(thirtyDaysAgo.getTime() + Math.random() * (now.getTime() - thirtyDaysAgo.getTime()));
    }

    varyTitle(baseTitle, index) {
        const variations = [
            baseTitle,
            baseTitle.replace('Warning', 'Alert'),
            baseTitle.replace('Warning', 'Emergency'),
            baseTitle + ' - Update',
            baseTitle + ' - Ongoing'
        ];
        return variations[index % variations.length];
    }

    varyDescription(baseDescription, index) {
        const additions = [
            ' Emergency services responding.',
            ' Local authorities monitoring situation.',
            ' Public advised to stay informed.',
            ' Multiple agencies coordinating response.',
            ' Situation developing rapidly.'
        ];
        return baseDescription + additions[index % additions.length];
    }

    generateCasualties() {
        const hasCasualties = Math.random() < 0.3; // 30% chance
        if (!hasCasualties) return { injured: 0, fatalities: 0, missing: 0 };
        
        return {
            injured: Math.floor(Math.random() * 50),
            fatalities: Math.floor(Math.random() * 10),
            missing: Math.floor(Math.random() * 20)
        };
    }

    generateResources() {
        const resources = [];
        const resourceTypes = ['firefighters', 'police', 'ambulances', 'helicopters', 'boats'];
        
        resourceTypes.forEach(type => {
            if (Math.random() < 0.6) { // 60% chance for each resource
                resources.push({
                    type,
                    count: Math.floor(Math.random() * 20) + 1,
                    status: 'deployed'
                });
            }
        });
        
        return resources;
    }

    generateEvacuationInfo() {
        const needsEvacuation = Math.random() < 0.4; // 40% chance
        if (!needsEvacuation) return null;
        
        return {
            ordered: true,
            centers: [
                { name: 'Local High School', address: '123 Main St', capacity: 500 },
                { name: 'Community Center', address: '456 Oak Ave', capacity: 300 }
            ],
            routes: ['Highway 101', 'Main Street', 'Emergency Route A']
        };
    }

    weightedRandom(items, weights) {
        const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);
        let random = Math.random() * totalWeight;
        
        for (let i = 0; i < items.length; i++) {
            random -= weights[i];
            if (random <= 0) {
                return items[i];
            }
        }
        
        return items[items.length - 1];
    }

    async clearSampleData() {
        try {
            const result = await Alert.deleteMany({
                createdBy: { $exists: true }
            });
            console.log(`🗑️ Cleared ${result.deletedCount} sample alerts`);
            return result.deletedCount;
        } catch (error) {
            console.error('❌ Error clearing sample data:', error);
            throw error;
        }
    }

    async getSampleDataStats() {
        try {
            const stats = await Alert.aggregate([
                {
                    $group: {
                        _id: '$type',
                        count: { $sum: 1 },
                        avgSeverity: { $avg: { $indexOfArray: [['low', 'medium', 'high', 'critical'], '$severity'] } }
                    }
                }
            ]);
            
            return stats;
        } catch (error) {
            console.error('❌ Error getting sample data stats:', error);
            throw error;
        }
    }
}

module.exports = new SampleDataGenerator(); 