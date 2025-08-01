const mongoose = require('mongoose');

const alertSchema = new mongoose.Schema({
  type: {
    type: String,
    required: true,
    enum: ['earthquake', 'flood', 'fire', 'hurricane', 'tornado', 'tsunami', 'volcano', 'landslide', 'other'],
    index: true
  },
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 200
  },
  description: {
    type: String,
    required: true,
    trim: true,
    maxlength: 1000
  },
  location: {
    type: {
      type: String,
      default: 'Point',
      enum: ['Point']
    },
    coordinates: {
      type: [Number],
      required: true,
      validate: {
        validator: function(v) {
          return v.length === 2 && 
                 v[0] >= -180 && v[0] <= 180 && 
                 v[1] >= -90 && v[1] <= 90;
        },
        message: 'Coordinates must be [longitude, latitude] with valid ranges'
      }
    },
    address: {
      type: String,
      trim: true,
      maxlength: 500
    },
    city: {
      type: String,
      trim: true,
      maxlength: 100
    },
    state: {
      type: String,
      trim: true,
      maxlength: 100
    },
    country: {
      type: String,
      trim: true,
      maxlength: 100
    }
  },
  severity: {
    type: String,
    required: true,
    enum: ['low', 'medium', 'high', 'critical'],
    index: true
  },
  status: {
    type: String,
    required: true,
    enum: ['active', 'resolved', 'false_alarm'],
    default: 'active',
    index: true
  },
  affectedArea: {
    radius: {
      type: Number,
      min: 0,
      max: 1000,
      default: 0
    },
    unit: {
      type: String,
      enum: ['km', 'miles'],
      default: 'km'
    }
  },
  casualties: {
    injured: {
      type: Number,
      min: 0,
      default: 0
    },
    fatalities: {
      type: Number,
      min: 0,
      default: 0
    },
    missing: {
      type: Number,
      min: 0,
      default: 0
    }
  },
  evacuation: {
    required: {
      type: Boolean,
      default: false
    },
    centers: [{
      name: String,
      address: String,
      coordinates: [Number],
      capacity: Number
    }]
  },
  resources: {
    emergencyServices: [String],
    hospitals: [String],
    shelters: [String],
    contactNumbers: [String]
  },
  media: {
    images: [{
      url: String,
      caption: String,
      timestamp: Date
    }],
    videos: [{
      url: String,
      caption: String,
      timestamp: Date
    }]
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  verifiedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  verifiedAt: Date,
  expiresAt: {
    type: Date,
    default: function() {
      return new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours from now
    }
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for efficient querying
alertSchema.index({ location: '2dsphere' });
alertSchema.index({ createdAt: -1 });
alertSchema.index({ type: 1, severity: 1, status: 1 });
alertSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

// Virtual for severity color
alertSchema.virtual('severityColor').get(function() {
  const colors = {
    low: '#28a745',
    medium: '#ffc107',
    high: '#fd7e14',
    critical: '#dc3545'
  };
  return colors[this.severity] || '#6c757d';
});

// Virtual for time since creation
alertSchema.virtual('timeAgo').get(function() {
  const now = new Date();
  const diff = now - this.createdAt;
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  
  if (days > 0) return `${days} day${days > 1 ? 's' : ''} ago`;
  if (hours > 0) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
  if (minutes > 0) return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
  return 'Just now';
});

// Pre-save middleware to validate coordinates
alertSchema.pre('save', function(next) {
  if (this.location.coordinates && this.location.coordinates.length === 2) {
    // Ensure coordinates are in [lng, lat] format
    const [lng, lat] = this.location.coordinates;
    if (lng < -180 || lng > 180 || lat < -90 || lat > 90) {
      return next(new Error('Invalid coordinates'));
    }
  }
  next();
});

// Static method to find active alerts
alertSchema.statics.findActive = function() {
  return this.find({
    status: 'active',
    expiresAt: { $gt: new Date() }
  }).populate('createdBy', 'name email role');
};

// Static method to find alerts by type and severity
alertSchema.statics.findByTypeAndSeverity = function(type, severity) {
  return this.find({
    type,
    severity,
    status: 'active',
    expiresAt: { $gt: new Date() }
  }).populate('createdBy', 'name email role');
};

module.exports = mongoose.model('Alert', alertSchema); 