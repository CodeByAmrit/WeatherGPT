// Data Sync API Routes
const express = require('express');
const dataSyncService = require('../services/dataSyncService');
const dataSources = require('../utils/dataSources');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/sync/status
// @desc    Get data sync status
// @access  Admin only
router.get('/status', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const status = await dataSyncService.getSyncStatus();
        res.json(status);
    } catch (error) {
        console.error('Get sync status error:', error);
        res.status(500).json({ error: 'Failed to get sync status' });
    }
});

// @route   POST /api/sync/start
// @desc    Start data sync service
// @access  Admin only
router.post('/start', authenticateToken, requireAdmin, async (req, res) => {
    try {
        await dataSyncService.startSync();
        res.json({ message: 'Data sync service started successfully' });
    } catch (error) {
        console.error('Start sync error:', error);
        res.status(500).json({ error: 'Failed to start sync service' });
    }
});

// @route   POST /api/sync/stop
// @desc    Stop data sync service
// @access  Admin only
router.post('/stop', authenticateToken, requireAdmin, async (req, res) => {
    try {
        await dataSyncService.stopSync();
        res.json({ message: 'Data sync service stopped successfully' });
    } catch (error) {
        console.error('Stop sync error:', error);
        res.status(500).json({ error: 'Failed to stop sync service' });
    }
});

// @route   POST /api/sync/manual
// @desc    Trigger manual data sync
// @access  Admin only
router.post('/manual', authenticateToken, requireAdmin, async (req, res) => {
    try {
        await dataSyncService.manualSync();
        res.json({ message: 'Manual sync completed successfully' });
    } catch (error) {
        console.error('Manual sync error:', error);
        res.status(500).json({ error: 'Failed to perform manual sync' });
    }
});

// @route   GET /api/sync/sources
// @desc    Get available data sources
// @access  Admin only
router.get('/sources', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const sources = {
            usgs: {
                name: 'USGS Earthquake Data',
                description: 'Real-time earthquake data from US Geological Survey',
                url: 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/',
                types: ['earthquake'],
                updateFrequency: 'Real-time'
            },
            noaa: {
                name: 'NOAA Weather Alerts',
                description: 'Weather alerts and warnings from National Weather Service',
                url: 'https://api.weather.gov/',
                types: ['storm', 'tornado', 'flood', 'hurricane', 'tsunami'],
                updateFrequency: 'Real-time'
            },
            nasa: {
                name: 'NASA FIRMS Fire Data',
                description: 'Satellite-based fire detection from NASA',
                url: 'https://firms.modaps.eosdis.nasa.gov/',
                types: ['fire'],
                updateFrequency: 'Every 3 hours',
                requiresApiKey: true
            },
            gdacs: {
                name: 'GDACS Global Alerts',
                description: 'Global disaster alerts and coordination system',
                url: 'https://www.gdacs.org/',
                types: ['earthquake', 'flood', 'hurricane', 'volcano'],
                updateFrequency: 'Real-time'
            }
        };
        
        res.json(sources);
    } catch (error) {
        console.error('Get sources error:', error);
        res.status(500).json({ error: 'Failed to get data sources' });
    }
});

// @route   GET /api/sync/test/:source
// @desc    Test a specific data source
// @access  Admin only
router.get('/test/:source', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { source } = req.params;
        let data = [];

        switch (source) {
            case 'usgs':
                data = await dataSources.fetchUSGSEarthquakes();
                break;
            case 'noaa':
                data = await dataSources.fetchNOAAAlerts();
                break;
            case 'nasa':
                data = await dataSources.fetchNASAFires();
                break;
            case 'gdacs':
                data = await dataSources.fetchGDACSAlerts();
                break;
            default:
                return res.status(400).json({ error: 'Invalid data source' });
        }

        res.json({
            source,
            count: data.length,
            data: data.slice(0, 5), // Return first 5 items as sample
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        console.error(`Test ${req.params.source} error:`, error);
        res.status(500).json({ 
            error: `Failed to test ${req.params.source}`,
            details: error.message 
        });
    }
});

// @route   GET /api/sync/stats
// @desc    Get sync statistics
// @access  Admin only
router.get('/stats', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const Alert = require('../models/Alert');
        
        // Get counts by source
        const sourceStats = await Alert.aggregate([
            {
                $group: {
                    _id: '$source',
                    count: { $sum: 1 },
                    active: {
                        $sum: { $cond: [{ $eq: ['$status', 'active'] }, 1, 0] }
                    },
                    critical: {
                        $sum: { $cond: [{ $eq: ['$severity', 'critical'] }, 1, 0] }
                    }
                }
            }
        ]);

        // Get recent activity
        const recentAlerts = await Alert.find({
            createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) }
        })
        .select('type severity source createdAt')
        .sort({ createdAt: -1 })
        .limit(10);

        res.json({
            sourceStats,
            recentActivity: recentAlerts,
            lastSync: await dataSyncService.getSyncStatus()
        });
    } catch (error) {
        console.error('Get sync stats error:', error);
        res.status(500).json({ error: 'Failed to get sync statistics' });
    }
});

module.exports = router; 