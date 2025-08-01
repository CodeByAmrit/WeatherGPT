const twilio = require('twilio');
const nodemailer = require('nodemailer');
const User = require('../models/User');

// Initialize Twilio client
const twilioClient = process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN
  ? twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN)
  : null;

// Initialize Nodemailer transporter
const emailTransporter = process.env.EMAIL_HOST && process.env.EMAIL_USER && process.env.EMAIL_PASS
  ? nodemailer.createTransport({
      host: process.env.EMAIL_HOST,
      port: process.env.EMAIL_PORT || 587,
      secure: process.env.EMAIL_PORT === '465',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
      }
    })
  : null;

// Send SMS alert using Twilio
const sendSMSAlert = async (alert) => {
  if (!twilioClient || !process.env.TWILIO_PHONE_NUMBER) {
    console.log('⚠️ SMS notifications not configured. Skipping SMS alert.');
    return;
  }

  try {
    // Get users who have SMS notifications enabled and are within the affected area
    const users = await User.find({
      'preferences.notifications.sms': true,
      isActive: true,
      phone: { $exists: true, $ne: '' }
    });

    if (users.length === 0) {
      console.log('📱 No users with SMS notifications enabled found.');
      return;
    }

    const message = formatSMSMessage(alert);
    const phoneNumbers = users.map(user => user.phone).filter(phone => phone);

    console.log(`📱 Sending SMS alerts to ${phoneNumbers.length} users...`);

    // Send SMS to each user
    const smsPromises = phoneNumbers.map(async (phoneNumber) => {
      try {
        await twilioClient.messages.create({
          body: message,
          from: process.env.TWILIO_PHONE_NUMBER,
          to: phoneNumber
        });
        console.log(`✅ SMS sent to ${phoneNumber}`);
      } catch (error) {
        console.error(`❌ Failed to send SMS to ${phoneNumber}:`, error.message);
      }
    });

    await Promise.allSettled(smsPromises);
    console.log('📱 SMS alert broadcast completed.');

  } catch (error) {
    console.error('❌ SMS alert error:', error);
    throw error;
  }
};

// Send email alert using Nodemailer
const sendEmailAlert = async (alert) => {
  if (!emailTransporter || !process.env.EMAIL_USER) {
    console.log('⚠️ Email notifications not configured. Skipping email alert.');
    return;
  }

  try {
    // Get users who have email notifications enabled
    const users = await User.find({
      'preferences.notifications.email': true,
      isActive: true,
      email: { $exists: true, $ne: '' }
    });

    if (users.length === 0) {
      console.log('📧 No users with email notifications enabled found.');
      return;
    }

    const { subject, html, text } = formatEmailMessage(alert);
    const emailAddresses = users.map(user => user.email).filter(email => email);

    console.log(`📧 Sending email alerts to ${emailAddresses.length} users...`);

    // Send email to each user
    const emailPromises = emailAddresses.map(async (emailAddress) => {
      try {
        await emailTransporter.sendMail({
          from: `"Disaster Alert System" <${process.env.EMAIL_USER}>`,
          to: emailAddress,
          subject: subject,
          text: text,
          html: html
        });
        console.log(`✅ Email sent to ${emailAddress}`);
      } catch (error) {
        console.error(`❌ Failed to send email to ${emailAddress}:`, error.message);
      }
    });

    await Promise.allSettled(emailPromises);
    console.log('📧 Email alert broadcast completed.');

  } catch (error) {
    console.error('❌ Email alert error:', error);
    throw error;
  }
};

// Format SMS message
const formatSMSMessage = (alert) => {
  const severityEmoji = {
    low: '🟢',
    medium: '🟡',
    high: '🟠',
    critical: '🔴'
  };

  const typeEmoji = {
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

  const emoji = typeEmoji[alert.type] || '⚠️';
  const severityIcon = severityEmoji[alert.severity] || '⚠️';
  
  let location = 'Unknown location';
  if (alert.location.city && alert.location.state) {
    location = `${alert.location.city}, ${alert.location.state}`;
  } else if (alert.location.address) {
    location = alert.location.address;
  }

  let message = `${emoji} DISASTER ALERT ${severityIcon}\n\n`;
  message += `${alert.title}\n\n`;
  message += `Type: ${alert.type.toUpperCase()}\n`;
  message += `Severity: ${alert.severity.toUpperCase()}\n`;
  message += `Location: ${location}\n\n`;
  message += `${alert.description}\n\n`;
  
  if (alert.evacuation.required) {
    message += `🚨 EVACUATION REQUIRED 🚨\n`;
  }
  
  message += `Time: ${new Date(alert.createdAt).toLocaleString()}\n`;
  message += `ID: ${alert._id}`;

  return message;
};

// Format email message
const formatEmailMessage = (alert) => {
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
  
  let location = 'Unknown location';
  if (alert.location.city && alert.location.state) {
    location = `${alert.location.city}, ${alert.location.state}`;
  } else if (alert.location.address) {
    location = alert.location.address;
  }

  const subject = `🚨 DISASTER ALERT: ${alert.title} - ${alert.severity.toUpperCase()}`;

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Disaster Alert</title>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: ${color}; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }
        .content { background: #f8f9fa; padding: 20px; border-radius: 0 0 8px 8px; }
        .alert-type { font-size: 24px; margin-bottom: 10px; }
        .severity { font-weight: bold; font-size: 18px; }
        .location { background: white; padding: 15px; margin: 15px 0; border-radius: 5px; border-left: 4px solid ${color}; }
        .description { background: white; padding: 15px; margin: 15px 0; border-radius: 5px; }
        .evacuation { background: #dc3545; color: white; padding: 15px; margin: 15px 0; border-radius: 5px; text-align: center; font-weight: bold; }
        .footer { text-align: center; margin-top: 20px; color: #666; font-size: 12px; }
        .details { background: white; padding: 15px; margin: 15px 0; border-radius: 5px; }
        .detail-row { display: flex; justify-content: space-between; margin: 5px 0; }
        .label { font-weight: bold; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <div class="alert-type">${icon} DISASTER ALERT</div>
          <div class="severity">${alert.severity.toUpperCase()}</div>
        </div>
        
        <div class="content">
          <h2>${alert.title}</h2>
          
          <div class="location">
            <strong>📍 Location:</strong> ${location}
          </div>
          
          <div class="description">
            <strong>📝 Description:</strong><br>
            ${alert.description}
          </div>
          
          ${alert.evacuation.required ? '<div class="evacuation">🚨 EVACUATION REQUIRED 🚨</div>' : ''}
          
          <div class="details">
            <div class="detail-row">
              <span class="label">Type:</span>
              <span>${alert.type.charAt(0).toUpperCase() + alert.type.slice(1)}</span>
            </div>
            <div class="detail-row">
              <span class="label">Severity:</span>
              <span>${alert.severity.charAt(0).toUpperCase() + alert.severity.slice(1)}</span>
            </div>
            <div class="detail-row">
              <span class="label">Reported:</span>
              <span>${new Date(alert.createdAt).toLocaleString()}</span>
            </div>
            ${alert.casualties.injured > 0 || alert.casualties.fatalities > 0 || alert.casualties.missing > 0 ? `
            <div class="detail-row">
              <span class="label">Casualties:</span>
              <span>Injured: ${alert.casualties.injured} | Fatalities: ${alert.casualties.fatalities} | Missing: ${alert.casualties.missing}</span>
            </div>
            ` : ''}
            ${alert.affectedArea.radius > 0 ? `
            <div class="detail-row">
              <span class="label">Affected Area:</span>
              <span>${alert.affectedArea.radius} ${alert.affectedArea.unit}</span>
            </div>
            ` : ''}
          </div>
          
          ${alert.resources.emergencyServices && alert.resources.emergencyServices.length > 0 ? `
          <div class="details">
            <strong>🚨 Emergency Services:</strong><br>
            ${alert.resources.emergencyServices.join(', ')}
          </div>
          ` : ''}
          
          ${alert.resources.contactNumbers && alert.resources.contactNumbers.length > 0 ? `
          <div class="details">
            <strong>📞 Emergency Contacts:</strong><br>
            ${alert.resources.contactNumbers.join(', ')}
          </div>
          ` : ''}
        </div>
        
        <div class="footer">
          <p>This is an automated alert from the Disaster Map System.</p>
          <p>Alert ID: ${alert._id}</p>
          <p>Please take appropriate action and stay safe.</p>
        </div>
      </div>
    </body>
    </html>
  `;

  const text = formatSMSMessage(alert);

  return { subject, html, text };
};

// Send notification to specific user
const sendUserNotification = async (userId, alert, notificationType = 'both') => {
  try {
    const user = await User.findById(userId);
    if (!user || !user.isActive) {
      return;
    }

    if (notificationType === 'sms' || notificationType === 'both') {
      if (user.preferences.notifications.sms && user.phone) {
        await sendSMSAlert(alert);
      }
    }

    if (notificationType === 'email' || notificationType === 'both') {
      if (user.preferences.notifications.email && user.email) {
        await sendEmailAlert(alert);
      }
    }

  } catch (error) {
    console.error('❌ User notification error:', error);
  }
};

// Send notification to users in specific area
const sendAreaNotification = async (alert, radius = 100) => {
  try {
    const users = await User.find({
      'preferences.notifications.email': true,
      isActive: true,
      location: {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: alert.location.coordinates
          },
          $maxDistance: radius * 1000 // Convert km to meters
        }
      }
    });

    console.log(`📢 Sending area notifications to ${users.length} users within ${radius}km...`);

    for (const user of users) {
      await sendUserNotification(user._id, alert, 'email');
    }

  } catch (error) {
    console.error('❌ Area notification error:', error);
  }
};

module.exports = {
  sendSMSAlert,
  sendEmailAlert,
  sendUserNotification,
  sendAreaNotification
}; 