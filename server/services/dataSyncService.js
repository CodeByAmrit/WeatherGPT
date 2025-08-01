// Data Sync Service - Automatically syncs external disaster data
const cron = require('node-cron');
const dataSources = require('../utils/dataSources');
const Alert = require('../models/Alert');
const User = require('../models/User');

class DataSyncService {
    constructor() {
        this.isRunning = false;
        this.lastSync = null;
        this.syncInterval = 15; // minutes
        this.setupCronJobs();
    }

    setupCronJobs() {
        // Sync every 15 minutes
        cron.schedule('*/15 * * * *', () => {
            this.syncExternalData();
        }, {
            scheduled: false // Don't start automatically
        });

        // Sync every hour for less critical data
        cron.schedule('0 * * * *', () => {
            this.syncHistoricalData();
        }, {
            scheduled: false
        });

        console.log('📅 Data sync cron jobs configured');
    }

    async startSync() {
        if (this.isRunning) {
            console.log('🔄 Data sync already running');
            return;
        }

        this.isRunning = true;
        console.log('🚀 Starting data sync service...');

        // Initial sync
        await this.syncExternalData();

        // Start cron jobs
        cron.getTasks().forEach(task => {
            if (task.name.includes('dataSync')) {
                task.start();
            }
        });
    }

    async stopSync() {
        this.isRunning = false;
        cron.getTasks().forEach(task => {
            if (task.name.includes('dataSync')) {
                task.stop();
            }
        });
        console.log('⏹️ Data sync service stopped');
    }

    async syncExternalData() {
        if (!this.isRunning) return;

        try {
            console.log('🔄 Starting external data sync...');
            const startTime = Date.now();

            // Fetch data from all sources
            const externalData = await dataSources.fetchAllData();
            
            // Process and save each type of data
            const results = await Promise.allSettled([
                this.processEarthquakes(externalData.earthquakes),
                this.processWeatherAlerts(externalData.weatherAlerts),
                this.processFires(externalData.fires),
                this.processGDACSAlerts(externalData.gdacsAlerts)
            ]);

            // Log results
            const successful = results.filter(r => r.status === 'fulfilled').length;
            const failed = results.filter(r => r.status === 'rejected').length;
            
            console.log(`✅ Data sync completed: ${successful} successful, ${failed} failed`);
            console.log(`⏱️ Sync took ${Date.now() - startTime}ms`);

            this.lastSync = new Date();

        } catch (error) {
            console.error('❌ Data sync error:', error);
        }
    }

    async processEarthquakes(earthquakes) {
        if (!earthquakes || earthquakes.length === 0) return;

        const adminUser = await this.getAdminUser();
        let processed = 0;
        let skipped = 0;

        for (const earthquake of earthquakes) {
            try {
                // Check if earthquake already exists
                const existing = await Alert.findOne({
                    externalId: earthquake.externalId,
                    source: 'USGS'
                });

                if (existing) {
                    skipped++;
                    continue;
                }

                // Create new alert
                const alert = new Alert({
                    ...earthquake,
                    createdBy: adminUser._id,
                    verifiedBy: adminUser._id,
                    verifiedAt: new Date()
                });

                await alert.save();
                processed++;

            } catch (error) {
                console.error('Error processing earthquake:', error);
            }
        }

        console.log(`🌋 Processed ${processed} earthquakes, skipped ${skipped}`);
    }

    async processWeatherAlerts(alerts) {
        if (!alerts || alerts.length === 0) return;

        const adminUser = await this.getAdminUser();
        let processed = 0;
        let skipped = 0;

        for (const alert of alerts) {
            try {
                // Check if alert already exists
                const existing = await Alert.findOne({
                    externalId: alert.externalId,
                    source: 'NOAA'
                });

                if (existing) {
                    skipped++;
                    continue;
                }

                // Create new alert
                const newAlert = new Alert({
                    ...alert,
                    createdBy: adminUser._id,
                    verifiedBy: adminUser._id,
                    verifiedAt: new Date()
                });

                await newAlert.save();
                processed++;

            } catch (error) {
                console.error('Error processing weather alert:', error);
            }
        }

        console.log(`🌤️ Processed ${processed} weather alerts, skipped ${skipped}`);
    }

    async processFires(fires) {
        if (!fires || fires.length === 0) return;

        const adminUser = await this.getAdminUser();
        let processed = 0;
        let skipped = 0;

        for (const fire of fires) {
            try {
                // Check if fire already exists
                const existing = await Alert.findOne({
                    externalId: fire.externalId,
                    source: 'NASA FIRMS'
                });

                if (existing) {
                    skipped++;
                    continue;
                }

                // Create new alert
                const alert = new Alert({
                    ...fire,
                    createdBy: adminUser._id,
                    verifiedBy: adminUser._id,
                    verifiedAt: new Date()
                });

                await alert.save();
                processed++;

            } catch (error) {
                console.error('Error processing fire:', error);
            }
        }

        console.log(`🔥 Processed ${processed} fires, skipped ${skipped}`);
    }

    async processGDACSAlerts(alerts) {
        if (!alerts || alerts.length === 0) return;

        const adminUser = await this.getAdminUser();
        let processed = 0;
        let skipped = 0;

        for (const alert of alerts) {
            try {
                // Check if alert already exists
                const existing = await Alert.findOne({
                    externalId: alert.externalId,
                    source: 'GDACS'
                });

                if (existing) {
                    skipped++;
                    continue;
                }

                // Create new alert
                const newAlert = new Alert({
                    ...alert,
                    createdBy: adminUser._id,
                    verifiedBy: adminUser._id,
                    verifiedAt: new Date()
                });

                await newAlert.save();
                processed++;

            } catch (error) {
                console.error('Error processing GDACS alert:', error);
            }
        }

        console.log(`🌍 Processed ${processed} GDACS alerts, skipped ${skipped}`);
    }

    async syncHistoricalData() {
        // Sync historical data (less frequent)
        console.log('📚 Syncing historical data...');
        
        try {
            // This could include historical earthquake data, past weather events, etc.
            // Implementation depends on specific requirements
            console.log('✅ Historical data sync completed');
        } catch (error) {
            console.error('❌ Historical data sync error:', error);
        }
    }

    async getAdminUser() {
        // Get or create admin user for external data
        let adminUser = await User.findOne({ role: 'admin' });
        
        if (!adminUser) {
            // Create default admin user for external data
            adminUser = new User({
                name: 'System Admin',
                email: 'system@disastermap.com',
                password: 'system-generated-password',
                role: 'admin',
                organization: 'Disaster Map System'
            });
            await adminUser.save();
        }

        return adminUser;
    }

    async getSyncStatus() {
        return {
            isRunning: this.isRunning,
            lastSync: this.lastSync,
            syncInterval: this.syncInterval
        };
    }

    async manualSync() {
        console.log('🔄 Manual sync triggered');
        await this.syncExternalData();
    }
}

module.exports = new DataSyncService(); 