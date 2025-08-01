# 🚨 Real-time Disaster Map with Emergency Updates

A life-saving, full-stack web application that enables governments, responders, and citizens to view, post, and respond to natural disasters in real-time. Lives may depend on this system.

## 🌟 Features

### 🗺️ Interactive Map
- **Real-time mapping** with Leaflet.js
- **Live alert markers** with severity color-coding
- **Marker clustering** for dense areas
- **Geolocation support** for user positioning
- **Fullscreen mode** for emergency situations

### 🚨 Alert Management
- **Multi-type alerts**: Earthquake, Flood, Fire, Hurricane, Tornado, Tsunami, Volcano, Landslide
- **Severity levels**: Low, Medium, High, Critical
- **Real-time updates** via WebSocket connections
- **Location-based filtering** and search
- **Alert verification** system for admins

### 🔐 Authentication & Security
- **JWT-based authentication** with role protection
- **Role-based access control**: Admin, Responder, Viewer
- **Secure password handling** with bcrypt
- **Account lockout protection** after failed attempts
- **Session management** with token refresh

### 📱 Notifications
- **SMS alerts** via Twilio integration
- **Email notifications** via Nodemailer
- **Real-time push notifications**
- **Geographic targeting** for area-specific alerts

### 📊 Analytics & Reporting
- **Real-time statistics** dashboard
- **Alert analytics** by type and severity
- **User activity tracking**
- **Export functionality** for reports

### 🛡️ Emergency Features
- **Evacuation alerts** with emergency instructions
- **Casualty tracking** and reporting
- **Emergency contact management**
- **Resource allocation** tracking

## 🏗️ Architecture

### Frontend
- **HTML5** with semantic markup
- **Tailwind CSS** for modern, responsive UI
- **Flowbite** components for enhanced UX
- **Leaflet.js** for interactive mapping
- **Socket.IO** for real-time updates
- **Chart.js** for analytics visualization

### Backend
- **Node.js** with Express.js framework
- **MongoDB** with Mongoose ODM
- **JWT** for secure authentication
- **Socket.IO** for real-time communication
- **Twilio** for SMS notifications
- **Nodemailer** for email alerts

### Security
- **Helmet.js** for security headers
- **Rate limiting** to prevent abuse
- **CORS** configuration
- **Input validation** and sanitization
- **SQL injection protection** via Mongoose

## 🚀 Quick Start

### Prerequisites
- Node.js (v14 or higher)
- MongoDB (v4.4 or higher)
- npm or yarn package manager

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd realtime-disaster-map
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Environment setup**
   ```bash
   cp env.example .env
   ```
   
   Edit `.env` with your configuration:
   ```env
   PORT=3000
   MONGODB_URI=mongodb://localhost:27017/disaster_map
   JWT_SECRET=your-super-secret-jwt-key
   
   # Twilio (optional)
   TWILIO_ACCOUNT_SID=your-twilio-account-sid
   TWILIO_AUTH_TOKEN=your-twilio-auth-token
   TWILIO_PHONE_NUMBER=+1234567890
   
   # Email (optional)
   EMAIL_HOST=smtp.gmail.com
   EMAIL_PORT=587
   EMAIL_USER=your-email@gmail.com
   EMAIL_PASS=your-app-password
   ```

4. **Start MongoDB**
   ```bash
   # Start MongoDB service
   mongod
   ```

5. **Run the application**
   ```bash
   # Development mode
   npm run dev
   
   # Production mode
   npm start
   ```

6. **Access the application**
   - Frontend: http://localhost:8000
   - Backend API: http://localhost:3000
   - Health check: http://localhost:3000/api/health

## 📁 Project Structure

```
realtime-disaster-map/
├── client/                 # Frontend application
│   ├── index.html         # Main HTML file
│   ├── css/
│   │   └── styles.css     # Custom styles
│   └── js/
│       ├── app.js         # Main application logic
│       ├── auth.js        # Authentication management
│       ├── alerts.js      # Alerts management
│       └── map.js         # Map functionality
├── server/                # Backend application
│   ├── app.js            # Express server setup
│   ├── routes/           # API routes
│   │   ├── auth.js       # Authentication routes
│   │   ├── alerts.js     # Alert management routes
│   │   └── users.js      # User management routes
│   ├── models/           # Database models
│   │   ├── Alert.js      # Alert schema
│   │   └── User.js       # User schema
│   ├── middleware/       # Custom middleware
│   │   └── auth.js       # Authentication middleware
│   └── utils/            # Utility functions
│       └── notifications.js # SMS/Email utilities
├── package.json          # Dependencies and scripts
├── env.example           # Environment variables template
└── README.md            # This file
```

## 🔧 API Endpoints

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user profile
- `PUT /api/auth/profile` - Update user profile
- `POST /api/auth/change-password` - Change password
- `POST /api/auth/refresh` - Refresh JWT token

### Alerts
- `GET /api/alerts` - Get all alerts (with filters)
- `GET /api/alerts/:id` - Get specific alert
- `POST /api/alerts` - Create new alert (Admin/Responder)
- `PUT /api/alerts/:id` - Update alert (Admin/Responder)
- `DELETE /api/alerts/:id` - Delete alert (Admin only)
- `POST /api/alerts/:id/verify` - Verify alert (Admin only)
- `GET /api/alerts/stats/summary` - Get alert statistics

### Users (Admin only)
- `GET /api/users` - Get all users
- `GET /api/users/:id` - Get specific user
- `PUT /api/users/:id` - Update user
- `DELETE /api/users/:id` - Delete user
- `POST /api/users/:id/activate` - Activate user
- `POST /api/users/:id/deactivate` - Deactivate user
- `POST /api/users/:id/unlock` - Unlock user account

## 👥 User Roles

### Admin
- Full system access
- Create, edit, delete any alert
- Manage all users
- Verify alerts
- View all statistics

### Responder
- Create and edit alerts
- View all alerts
- Manage own alerts only
- Access to emergency features

### Viewer
- View public alerts
- Access map interface
- Receive notifications
- Basic user features

## 🔔 Real-time Features

### WebSocket Events
- `new-alert` - New alert created
- `alert-updated` - Alert modified
- `alert-deleted` - Alert removed
- `alert-verified` - Alert verified by admin
- `alerts-updated` - General alerts update

### Notification Types
- **SMS**: Critical alerts sent via Twilio
- **Email**: Detailed alerts with HTML formatting
- **Push**: Browser notifications for real-time updates

## 🛡️ Security Features

- **JWT Authentication** with secure token handling
- **Password Hashing** using bcrypt with salt rounds
- **Rate Limiting** to prevent API abuse
- **Input Validation** and sanitization
- **CORS Protection** for cross-origin requests
- **Security Headers** via Helmet.js
- **Account Lockout** after failed login attempts

## 📱 Mobile Responsiveness

The application is fully responsive and optimized for:
- Desktop computers
- Tablets
- Mobile phones
- Emergency response vehicles

## 🔧 Configuration

### Environment Variables

| Variable | Description | Required | Default |
|----------|-------------|----------|---------|
| `PORT` | Server port | No | 3000 |
| `MONGODB_URI` | MongoDB connection string | Yes | - |
| `JWT_SECRET` | JWT signing secret | Yes | - |
| `TWILIO_ACCOUNT_SID` | Twilio account SID | No | - |
| `TWILIO_AUTH_TOKEN` | Twilio auth token | No | - |
| `TWILIO_PHONE_NUMBER` | Twilio phone number | No | - |
| `EMAIL_HOST` | SMTP host | No | - |
| `EMAIL_PORT` | SMTP port | No | 587 |
| `EMAIL_USER` | SMTP username | No | - |
| `EMAIL_PASS` | SMTP password | No | - |

## 🚀 Deployment

### Production Setup

1. **Environment Configuration**
   ```bash
   NODE_ENV=production
   PORT=3000
   MONGODB_URI=mongodb://your-production-db
   JWT_SECRET=your-production-secret
   ```

2. **Build and Start**
   ```bash
   npm run build
   npm start
   ```

3. **Process Management**
   ```bash
   # Using PM2
   npm install -g pm2
   pm2 start server/app.js --name "disaster-map"
   pm2 startup
   pm2 save
   ```

### Docker Deployment

```dockerfile
FROM node:16-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 3000
CMD ["npm", "start"]
```

## 🧪 Testing

```bash
# Run tests
npm test

# Run with coverage
npm run test:coverage

# Run specific test suite
npm run test:unit
npm run test:integration
```

## 📊 Monitoring

### Health Checks
- `GET /api/health` - Application health status
- Database connectivity monitoring
- External service status checks

### Logging
- Request/response logging
- Error tracking and reporting
- Performance monitoring
- Security event logging

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Emergency Support

For emergency support or critical issues:
- Email: emergency@disastermap.com
- Phone: +1-800-DISASTER
- 24/7 Support Line: Available for government agencies

## 🙏 Acknowledgments

- **OpenStreetMap** for map tiles
- **Leaflet.js** for mapping functionality
- **Tailwind CSS** for styling
- **Emergency Response Teams** for feedback and testing
- **Open Source Community** for contributions

---

**⚠️ IMPORTANT**: This system is designed for emergency response. Always verify information before taking action. In case of real emergencies, contact local emergency services immediately.

**🚨 Remember**: You're not just coding. You're creating resilience and saving lives. 