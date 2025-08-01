const express = require('express');
const Alert = require('../models/Alert');
const { 
  authenticateToken, 
  canViewAlerts, 
  canCreateAlerts, 
  canUpdateAlerts, 
  canDeleteAlerts,
  optionalAuth 
} = require('../middleware/auth');
const { sendSMSAlert, sendEmailAlert } = require('../utils/notifications');

const router = express.Router();

// @route   GET /api/alerts
// @desc    Get all active alerts (public access)
// @access  Public
router.get('/', optionalAuth, async (req, res) => {
  try {
    const { 
      type, 
      severity, 
      status = 'active',
      limit = 50, 
      page = 1,
      lat,
      lng,
      radius = 100
    } = req.query;

    const query = {};

    // Filter by status
    if (status !== 'all') {
      query.status = status;
    }

    // Filter by type
    if (type) {
      query.type = type;
    }

    // Filter by severity
    if (severity) {
      query.severity = severity;
    }

    // Filter by location if coordinates provided
    if (lat && lng) {
      query.location = {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [parseFloat(lng), parseFloat(lat)]
          },
          $maxDistance: parseFloat(radius) * 1000 // Convert km to meters
        }
      };
    }

    // Pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const limitNum = parseInt(limit);

    const alerts = await Alert.find(query)
      .populate('createdBy', 'name email role organization')
      .populate('verifiedBy', 'name email role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum);

    const total = await Alert.countDocuments(query);

    // Emit real-time update if user is authenticated
    if (req.user) {
      const io = req.app.get('io');
      io.to('alerts').emit('alerts-updated', {
        count: total,
        lastUpdated: new Date().toISOString()
      });
    }

    res.json({
      alerts,
      pagination: {
        page: parseInt(page),
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum)
      }
    });

  } catch (error) {
    console.error('Get alerts error:', error);
    res.status(500).json({
      error: 'Server error while fetching alerts.',
      code: 'FETCH_ALERTS_ERROR'
    });
  }
});

// @route   GET /api/alerts/:id
// @desc    Get single alert by ID
// @access  Public
router.get('/:id', optionalAuth, async (req, res) => {
  try {
    const alert = await Alert.findById(req.params.id)
      .populate('createdBy', 'name email role organization')
      .populate('verifiedBy', 'name email role');

    if (!alert) {
      return res.status(404).json({
        error: 'Alert not found.',
        code: 'ALERT_NOT_FOUND'
      });
    }

    res.json({ alert });

  } catch (error) {
    console.error('Get alert error:', error);
    res.status(500).json({
      error: 'Server error while fetching alert.',
      code: 'FETCH_ALERT_ERROR'
    });
  }
});

// @route   POST /api/alerts
// @desc    Create a new alert
// @access  Private (Admin/Responder)
router.post('/', authenticateToken, canCreateAlerts, async (req, res) => {
  try {
    const {
      type,
      title,
      description,
      location,
      severity,
      affectedArea,
      casualties,
      evacuation,
      resources,
      media
    } = req.body;

    // Validate required fields
    if (!type || !title || !description || !location || !severity) {
      return res.status(400).json({
        error: 'Type, title, description, location, and severity are required.',
        code: 'MISSING_FIELDS'
      });
    }

    // Validate coordinates
    if (!location.coordinates || location.coordinates.length !== 2) {
      return res.status(400).json({
        error: 'Valid coordinates are required.',
        code: 'INVALID_COORDINATES'
      });
    }

    // Create new alert
    const alert = new Alert({
      type,
      title,
      description,
      location,
      severity,
      affectedArea,
      casualties,
      evacuation,
      resources,
      media,
      createdBy: req.user._id
    });

    await alert.save();

    // Populate creator info
    await alert.populate('createdBy', 'name email role organization');

    // Send notifications
    try {
      await sendEmailAlert(alert);
      await sendSMSAlert(alert);
    } catch (notificationError) {
      console.error('Notification error:', notificationError);
      // Don't fail the request if notifications fail
    }

    // Emit real-time update
    const io = req.app.get('io');
    io.to('alerts').emit('new-alert', {
      alert,
      createdBy: req.user.name
    });

    res.status(201).json({
      message: 'Alert created successfully.',
      alert
    });

  } catch (error) {
    console.error('Create alert error:', error);
    
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        error: 'Validation failed.',
        details: errors,
        code: 'VALIDATION_ERROR'
      });
    }

    res.status(500).json({
      error: 'Server error while creating alert.',
      code: 'CREATE_ALERT_ERROR'
    });
  }
});

// @route   PUT /api/alerts/:id
// @desc    Update an alert
// @access  Private (Admin/Responder - with ownership check)
router.put('/:id', authenticateToken, canUpdateAlerts, async (req, res) => {
  try {
    const alert = await Alert.findById(req.params.id);

    if (!alert) {
      return res.status(404).json({
        error: 'Alert not found.',
        code: 'ALERT_NOT_FOUND'
      });
    }

    // Check ownership (responders can only update their own alerts)
    if (req.user.role === 'responder' && alert.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        error: 'You can only update alerts you created.',
        code: 'OWNERSHIP_REQUIRED'
      });
    }

    // Update fields
    const updateFields = [
      'type', 'title', 'description', 'location', 'severity', 
      'status', 'affectedArea', 'casualties', 'evacuation', 
      'resources', 'media'
    ];

    updateFields.forEach(field => {
      if (req.body[field] !== undefined) {
        alert[field] = req.body[field];
      }
    });

    // Set verification if admin is updating
    if (req.user.role === 'admin' && !alert.verifiedBy) {
      alert.verifiedBy = req.user._id;
      alert.verifiedAt = new Date();
    }

    await alert.save();

    // Populate references
    await alert.populate('createdBy', 'name email role organization');
    await alert.populate('verifiedBy', 'name email role');

    // Emit real-time update
    const io = req.app.get('io');
    io.to('alerts').emit('alert-updated', {
      alert,
      updatedBy: req.user.name
    });

    res.json({
      message: 'Alert updated successfully.',
      alert
    });

  } catch (error) {
    console.error('Update alert error:', error);
    
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        error: 'Validation failed.',
        details: errors,
        code: 'VALIDATION_ERROR'
      });
    }

    res.status(500).json({
      error: 'Server error while updating alert.',
      code: 'UPDATE_ALERT_ERROR'
    });
  }
});

// @route   DELETE /api/alerts/:id
// @desc    Delete an alert
// @access  Private (Admin only)
router.delete('/:id', authenticateToken, canDeleteAlerts, async (req, res) => {
  try {
    const alert = await Alert.findById(req.params.id);

    if (!alert) {
      return res.status(404).json({
        error: 'Alert not found.',
        code: 'ALERT_NOT_FOUND'
      });
    }

    await Alert.findByIdAndDelete(req.params.id);

    // Emit real-time update
    const io = req.app.get('io');
    io.to('alerts').emit('alert-deleted', {
      alertId: req.params.id,
      deletedBy: req.user.name
    });

    res.json({
      message: 'Alert deleted successfully.'
    });

  } catch (error) {
    console.error('Delete alert error:', error);
    res.status(500).json({
      error: 'Server error while deleting alert.',
      code: 'DELETE_ALERT_ERROR'
    });
  }
});

// @route   POST /api/alerts/:id/verify
// @desc    Verify an alert (Admin only)
// @access  Private (Admin only)
router.post('/:id/verify', authenticateToken, canDeleteAlerts, async (req, res) => {
  try {
    const alert = await Alert.findById(req.params.id);

    if (!alert) {
      return res.status(404).json({
        error: 'Alert not found.',
        code: 'ALERT_NOT_FOUND'
      });
    }

    if (alert.verifiedBy) {
      return res.status(400).json({
        error: 'Alert is already verified.',
        code: 'ALREADY_VERIFIED'
      });
    }

    alert.verifiedBy = req.user._id;
    alert.verifiedAt = new Date();
    await alert.save();

    // Populate references
    await alert.populate('createdBy', 'name email role organization');
    await alert.populate('verifiedBy', 'name email role');

    // Emit real-time update
    const io = req.app.get('io');
    io.to('alerts').emit('alert-verified', {
      alert,
      verifiedBy: req.user.name
    });

    res.json({
      message: 'Alert verified successfully.',
      alert
    });

  } catch (error) {
    console.error('Verify alert error:', error);
    res.status(500).json({
      error: 'Server error while verifying alert.',
      code: 'VERIFY_ALERT_ERROR'
    });
  }
});

// @route   GET /api/alerts/stats/summary
// @desc    Get alert statistics
// @access  Public
router.get('/stats/summary', optionalAuth, async (req, res) => {
  try {
    const stats = await Alert.aggregate([
      {
        $match: {
          status: 'active',
          expiresAt: { $gt: new Date() }
        }
      },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          byType: {
            $push: '$type'
          },
          bySeverity: {
            $push: '$severity'
          }
        }
      },
      {
        $project: {
          total: 1,
          byType: {
            $reduce: {
              input: '$byType',
              initialValue: {},
              in: {
                $mergeObjects: [
                  '$$value',
                  {
                    $literal: {
                      $concat: ['$$this', ': ', { $toString: { $size: { $filter: { input: '$byType', cond: { $eq: ['$$this', '$$this'] } } } } }]
                    }
                  }
                ]
              }
            }
          },
          bySeverity: {
            $reduce: {
              input: '$bySeverity',
              initialValue: {},
              in: {
                $mergeObjects: [
                  '$$value',
                  {
                    $literal: {
                      $concat: ['$$this', ': ', { $toString: { $size: { $filter: { input: '$bySeverity', cond: { $eq: ['$$this', '$$this'] } } } } }]
                    }
                  }
                ]
              }
            }
          }
        }
      }
    ]);

    // Get counts by type and severity
    const typeStats = await Alert.aggregate([
      { $match: { status: 'active', expiresAt: { $gt: new Date() } } },
      { $group: { _id: '$type', count: { $sum: 1 } } }
    ]);

    const severityStats = await Alert.aggregate([
      { $match: { status: 'active', expiresAt: { $gt: new Date() } } },
      { $group: { _id: '$severity', count: { $sum: 1 } } }
    ]);

    res.json({
      summary: stats[0] || { total: 0 },
      byType: typeStats,
      bySeverity: severityStats
    });

  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({
      error: 'Server error while fetching statistics.',
      code: 'FETCH_STATS_ERROR'
    });
  }
});

module.exports = router; 