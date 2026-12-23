
const cron = require('node-cron');
const Booking = require('../models/Booking');
const { sendEmail, getConsultationReminderEmailTemplate } = require('./sendEmail');
const moment = require('moment-timezone');

const scheduleReminderCheck = () => {
  cron.schedule('* * * * *', async () => {
    try {
      const now = moment();
      const tenMinutesFromNow = moment().add(10, 'minutes');
      const twelveMinutesFromNow = moment().add(12, 'minutes'); 

      const upcomingBookings = await Booking.find({
        status: 'CONFIRMED',
        startTime: {
            $gte: tenMinutesFromNow.toDate(),
            $lte: twelveMinutesFromNow.toDate()
        },
        reminder10MinutesSent: false,
        serviceType: 'videoCall'
      }).populate('user', 'name email').populate('professional', 'name email');

      for (const booking of upcomingBookings) {
        if (!booking.user || !booking.professional) continue;

        try {
          const userName = booking.user.name;
          const proName = booking.professional.name;
          
          const appUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
          const userJoinUrl = `${appUrl}/user/bookings`;
          const proJoinUrl = `${appUrl}/professional/bookings`;

          await sendEmail({
            email: booking.user.email,
            subject: `Your consultation with ${proName} starts in 10 minutes`,
            html: getConsultationReminderEmailTemplate(userName, proName, userJoinUrl, false)
          });

          await sendEmail({
            email: booking.professional.email,
            subject: `Your consultation with ${userName} starts in 10 minutes`,
            html: getConsultationReminderEmailTemplate(userName, proName, proJoinUrl, true)
          });

          booking.reminder10MinutesSent = true;
          await booking.save();
          console.log(`[CRON] Reminders sent for booking ${booking._id}`);
        } catch (emailErr) {
          console.error(`Failed to send reminder for booking ${booking._id}`, emailErr);
        }
      }
    } catch (error) {
      console.error('Error checking for reminders:', error);
    }
  });
};

const initializeScheduledJobs = () => {
  console.log('Starting scheduled jobs (Cron)...');
  scheduleReminderCheck();
};

module.exports = {
  initializeScheduledJobs,
  scheduleReminderCheck
};
