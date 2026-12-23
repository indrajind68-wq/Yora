const nodemailer = require('nodemailer');

const getTransporter = () => {
  const port = Number(process.env.SMTP_PORT) || 465;
  const isSecure = port === 465;

  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.hostinger.com',
    port: port,
    secure: isSecure, // true for 465 (SSL), false for 587 (TLS/STARTTLS)
    auth: {
      user: process.env.SMTP_USER || 'info@mycarepe.com',
      pass: process.env.SMTP_PASS,
    },
    tls: {
      rejectUnauthorized: false
    }
  });
};

const sendEmail = async (options) => {
  const from = process.env.SMTP_FROM || `"MyCarePe Support" <${process.env.SMTP_USER || 'info@mycarepe.com'}>`;

  const transporter = getTransporter();

  const message = {
    from,
    to: options.email,
    subject: options.subject,
    html: options.html,
  };

  const info = await transporter.sendMail(message);

  console.log('Message sent: %s', info.messageId);
};

// Premium Email Template for Password Reset
const getPasswordResetEmailTemplate = (resetUrl, userName = 'User') => {
  return `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <style>
        body { margin: 0; padding: 0; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; background-color: #050505; color: #FFFFFF; }
        .container { max-width: 600px; margin: 40px auto; background-color: #141414; border-radius: 12px; overflow: hidden; border: 1px solid #D4AF37; box-shadow: 0 4px 20px rgba(212, 175, 55, 0.15); }
        .header { background: linear-gradient(135deg, #050505 0%, #1a1a1a 100%); padding: 30px 20px; text-align: center; border-bottom: 1px solid rgba(212, 175, 55, 0.3); }
        .logo { font-size: 28px; font-weight: bold; color: #D4AF37; margin: 0; letter-spacing: 1px; text-transform: uppercase; }
        .content { padding: 40px 30px; text-align: center; }
        h1 { color: #FFFFFF; font-size: 24px; margin-top: 0; margin-bottom: 20px; font-weight: 600; }
        p { color: #A0A0A0; font-size: 16px; line-height: 1.6; margin-bottom: 25px; }
        .btn-container { margin: 35px 0; }
        .btn { display: inline-block; padding: 14px 30px; background: linear-gradient(135deg, #D4AF37 0%, #B8860B 100%); color: #050505 !important; text-decoration: none; font-weight: bold; font-size: 16px; border-radius: 8px; text-transform: uppercase; letter-spacing: 1px; }
        .footer { padding: 20px; text-align: center; background-color: #050505; color: #666666; font-size: 12px; border-top: 1px solid rgba(255, 255, 255, 0.1); }
        .link-text { color: #D4AF37; word-break: break-all; font-size: 14px; margin-top: 20px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1 class="logo">MyCarepe</h1>
        </div>
        <div class="content">
          <h1>Password Reset Request</h1>
          <p>Hello ${userName},</p>
          <p>We received a request to reset the password associated with this email address. If you made this request, please click the button below to set a new password.</p>
          
          <div class="btn-container">
            <a href="${resetUrl}" class="btn">Reset Password</a>
          </div>
          
          <p>If you did not request a password reset, you can safely ignore this email. Your password will remain unchanged.</p>
          <p>For security reasons, this link will expire in <strong>10 minutes</strong>.</p>
          
          <p class="link-text">If the button doesn't work, copy and paste this link into your browser:<br>
          <a href="${resetUrl}" style="color: #D4AF37;">${resetUrl}</a></p>
        </div>
        <div class="footer">
          <p>&copy; ${new Date().getFullYear()} MyCarepe. All rights reserved.</p>
          <p>This is an automated message, please do not reply to this email.</p>
        </div>
      </div>
    </body>
    </html>
  `;
};

// Email Template for Consultation Reminder
const getConsultationReminderEmailTemplate = (userName, professionalName, joinUrl, isProfessional = false) => {
  const roleText = isProfessional ? `with your client, ${userName},` : `with ${professionalName}`;
  
  return `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <style>
        body { margin: 0; padding: 0; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; background-color: #050505; color: #FFFFFF; }
        .container { max-width: 600px; margin: 40px auto; background-color: #141414; border-radius: 12px; overflow: hidden; border: 1px solid #D4AF37; box-shadow: 0 4px 20px rgba(212, 175, 55, 0.15); }
        .header { background: linear-gradient(135deg, #050505 0%, #1a1a1a 100%); padding: 30px 20px; text-align: center; border-bottom: 1px solid rgba(212, 175, 55, 0.3); }
        .logo { font-size: 28px; font-weight: bold; color: #D4AF37; margin: 0; letter-spacing: 1px; text-transform: uppercase; }
        .content { padding: 40px 30px; text-align: center; }
        h1 { color: #FFFFFF; font-size: 24px; margin-top: 0; margin-bottom: 20px; font-weight: 600; }
        p { color: #A0A0A0; font-size: 16px; line-height: 1.6; margin-bottom: 25px; }
        .btn-container { margin: 35px 0; }
        .btn { display: inline-block; padding: 14px 30px; background: linear-gradient(135deg, #22c55e 0%, #16a34a 100%); color: #ffffff !important; text-decoration: none; font-weight: bold; font-size: 16px; border-radius: 8px; text-transform: uppercase; letter-spacing: 1px; }
        .footer { padding: 20px; text-align: center; background-color: #050505; color: #666666; font-size: 12px; border-top: 1px solid rgba(255, 255, 255, 0.1); }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1 class="logo">MyCarepe</h1>
        </div>
        <div class="content">
          <h1>Your Consultation is Starting!</h1>
          <p>Hello ${isProfessional ? professionalName : userName},</p>
          <p>Your scheduled video consultation ${roleText} is starting in a few minutes.</p>
          <p>Please log in to your dashboard and join the room now.</p>
          
          <div class="btn-container">
            <a href="${joinUrl}" class="btn">Join Video Call</a>
          </div>
          
          <p>Make sure you have a stable internet connection and your camera/microphone are allowed.</p>
        </div>
        <div class="footer">
          <p>&copy; ${new Date().getFullYear()} MyCarepe. All rights reserved.</p>
        </div>
      </div>
    </body>
    </html>
  `;
};

module.exports = {
  getTransporter,
  sendEmail,
  getPasswordResetEmailTemplate,
  getConsultationReminderEmailTemplate
};

