const express = require('express');
const User = require('../models/User');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/users
// @desc    Get all users (Admin only)
// @access  Private (Admin)
router.get('/', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { 
      role, 
      isActive, 
      limit = 50, 
      page = 1,
      search 
    } = req.query;

    const query = {};

    // Filter by role
    if (role) {
      query.role = role;
    }

    // Filter by active status
    if (isActive !== undefined) {
      query.isActive = isActive === 'true';
    }

    // Search by name or email
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { organization: { $regex: search, $options: 'i' } }
      ];
    }

    // Pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const limitNum = parseInt(limit);

    const users = await User.find(query)
      .select('-password')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum);

    const total = await User.countDocuments(query);

    res.json({
      users,
      pagination: {
        page: parseInt(page),
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum)
      }
    });

  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({
      error: 'Server error while fetching users.',
      code: 'FETCH_USERS_ERROR'
    });
  }
});

// @route   GET /api/users/:id
// @desc    Get user by ID (Admin only)
// @access  Private (Admin)
router.get('/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password');

    if (!user) {
      return res.status(404).json({
        error: 'User not found.',
        code: 'USER_NOT_FOUND'
      });
    }

    res.json({ user });

  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({
      error: 'Server error while fetching user.',
      code: 'FETCH_USER_ERROR'
    });
  }
});

// @route   PUT /api/users/:id
// @desc    Update user (Admin only)
// @access  Private (Admin)
router.put('/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { name, email, role, organization, phone, isActive, preferences } = req.body;

    const updateData = {};
    if (name) updateData.name = name;
    if (email) updateData.email = email;
    if (role) updateData.role = role;
    if (organization !== undefined) updateData.organization = organization;
    if (phone !== undefined) updateData.phone = phone;
    if (isActive !== undefined) updateData.isActive = isActive;
    if (preferences) updateData.preferences = preferences;

    const user = await User.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({
        error: 'User not found.',
        code: 'USER_NOT_FOUND'
      });
    }

    res.json({
      message: 'User updated successfully.',
      user
    });

  } catch (error) {
    console.error('Update user error:', error);
    
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        error: 'Validation failed.',
        details: errors,
        code: 'VALIDATION_ERROR'
      });
    }

    if (error.code === 11000) {
      return res.status(400).json({
        error: 'Email already exists.',
        code: 'EMAIL_EXISTS'
      });
    }

    res.status(500).json({
      error: 'Server error while updating user.',
      code: 'UPDATE_USER_ERROR'
    });
  }
});

// @route   DELETE /api/users/:id
// @desc    Delete user (Admin only)
// @access  Private (Admin)
router.delete('/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    // Prevent admin from deleting themselves
    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({
        error: 'You cannot delete your own account.',
        code: 'SELF_DELETE_NOT_ALLOWED'
      });
    }

    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        error: 'User not found.',
        code: 'USER_NOT_FOUND'
      });
    }

    // Prevent deletion of other admins
    if (user.role === 'admin') {
      return res.status(400).json({
        error: 'Cannot delete admin users.',
        code: 'ADMIN_DELETE_NOT_ALLOWED'
      });
    }

    await User.findByIdAndDelete(req.params.id);

    res.json({
      message: 'User deleted successfully.'
    });

  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({
      error: 'Server error while deleting user.',
      code: 'DELETE_USER_ERROR'
    });
  }
});

// @route   POST /api/users/:id/activate
// @desc    Activate user account (Admin only)
// @access  Private (Admin)
router.post('/:id/activate', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { 
        isActive: true,
        loginAttempts: 0,
        lockUntil: null
      },
      { new: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({
        error: 'User not found.',
        code: 'USER_NOT_FOUND'
      });
    }

    res.json({
      message: 'User activated successfully.',
      user
    });

  } catch (error) {
    console.error('Activate user error:', error);
    res.status(500).json({
      error: 'Server error while activating user.',
      code: 'ACTIVATE_USER_ERROR'
    });
  }
});

// @route   POST /api/users/:id/deactivate
// @desc    Deactivate user account (Admin only)
// @access  Private (Admin)
router.post('/:id/deactivate', authenticateToken, requireAdmin, async (req, res) => {
  try {
    // Prevent admin from deactivating themselves
    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({
        error: 'You cannot deactivate your own account.',
        code: 'SELF_DEACTIVATE_NOT_ALLOWED'
      });
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({
        error: 'User not found.',
        code: 'USER_NOT_FOUND'
      });
    }

    res.json({
      message: 'User deactivated successfully.',
      user
    });

  } catch (error) {
    console.error('Deactivate user error:', error);
    res.status(500).json({
      error: 'Server error while deactivating user.',
      code: 'DEACTIVATE_USER_ERROR'
    });
  }
});

// @route   POST /api/users/:id/unlock
// @desc    Unlock user account (Admin only)
// @access  Private (Admin)
router.post('/:id/unlock', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { 
        loginAttempts: 0,
        lockUntil: null
      },
      { new: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({
        error: 'User not found.',
        code: 'USER_NOT_FOUND'
      });
    }

    res.json({
      message: 'User account unlocked successfully.',
      user
    });

  } catch (error) {
    console.error('Unlock user error:', error);
    res.status(500).json({
      error: 'Server error while unlocking user account.',
      code: 'UNLOCK_USER_ERROR'
    });
  }
});

// @route   GET /api/users/stats/summary
// @desc    Get user statistics (Admin only)
// @access  Private (Admin)
router.get('/stats/summary', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const stats = await User.aggregate([
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          active: {
            $sum: { $cond: ['$isActive', 1, 0] }
          },
          inactive: {
            $sum: { $cond: ['$isActive', 0, 1] }
          },
          locked: {
            $sum: {
              $cond: [
                { $and: ['$lockUntil', { $gt: ['$lockUntil', new Date()] }] },
                1,
                0
              ]
            }
          }
        }
      }
    ]);

    const roleStats = await User.aggregate([
      {
        $group: {
          _id: '$role',
          count: { $sum: 1 }
        }
      }
    ]);

    const recentUsers = await User.find()
      .select('name email role createdAt')
      .sort({ createdAt: -1 })
      .limit(5);

    res.json({
      summary: stats[0] || { total: 0, active: 0, inactive: 0, locked: 0 },
      byRole: roleStats,
      recentUsers
    });

  } catch (error) {
    console.error('Get user stats error:', error);
    res.status(500).json({
      error: 'Server error while fetching user statistics.',
      code: 'FETCH_USER_STATS_ERROR'
    });
  }
});

module.exports = router; 