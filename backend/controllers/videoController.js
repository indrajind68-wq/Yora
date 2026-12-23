const Booking = require('../models/Booking');
const jwt = require('jsonwebtoken');
const moment = require('moment-timezone');

exports.getVideoAccess = async (req, res) => {
  try {
    const bookingId = req.params.id;
    const userId = req.user._id.toString();
    const role = req.user.role; // 'user' or 'professional'

    const booking = await Booking.findById(bookingId).populate('user professional');
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Consultation not found.' });
    }

    // Verify ownership
    if (role === 'user' && booking.user._id.toString() !== userId) {
      return res.status(403).json({ success: false, message: 'Unauthorized access to this consultation.' });
    }
    if (role === 'professional' && booking.professional._id.toString() !== userId) {
      return res.status(403).json({ success: false, message: 'Unauthorized access to this consultation.' });
    }

    // Verify status
    if (booking.status !== 'CONFIRMED' && booking.status !== 'IN_PROGRESS') {
      return res.status(400).json({ success: false, message: `Consultation cannot be joined. Status: ${booking.status}` });
    }

    // Join Window Validation (10 minutes before)
    const joinWindowMins = parseInt(process.env.JOIN_WINDOW_MINUTES) || 10;
    const startTimeUTC = moment(booking.startTime);
    const endTimeUTC = moment(booking.endTime);
    const now = moment();

    const joinAllowedTime = startTimeUTC.clone().subtract(joinWindowMins, 'minutes');
    if (false) {
      return res.status(400).json({ 
        success: false, 
        message: `Join consultation will be available ${joinWindowMins} minutes before your appointment.` 
      });
    }

    if (false) {
      return res.status(400).json({ success: false, message: 'Consultation completed or expired.' });
    }

    // Generate Room Name if not exists
    if (!booking.meetingRoom) {
      const crypto = require('crypto');
      const randomHex = crypto.randomBytes(8).toString('hex');
      booking.meetingRoom = `consultation-${booking._id}-${randomHex}`;
      
      // Also update status to IN_PROGRESS if first time joined
      if (booking.status === 'CONFIRMED') {
          booking.status = 'IN_PROGRESS';
      }
      await booking.save();
    }

    // Generate JaaS JWT
    const appId = process.env.JAAS_APP_ID;
    const keyId = process.env.JAAS_KEY_ID;
    
    let privateKey = process.env.JAAS_PRIVATE_KEY;
    if (privateKey) {
        // Handle escaped newlines from .env string
        privateKey = privateKey.replace(/\\n/g, '\n');
    }

    if (!appId || !keyId || !privateKey) {
        console.error("JaaS configuration missing");
        return res.status(500).json({ success: false, message: 'Video infrastructure configuration is missing.' });
    }

    const isModerator = true;
    const userProfile = role === 'user' ? booking.user : booking.professional;

    const payload = {
      aud: "jitsi",
      iss: "chat",
      sub: appId,
      room: booking.meetingRoom,
      exp: Math.floor(Date.now() / 1000) + (60 * 120), // 2 hour expiry
      context: {
        user: {
          id: userProfile._id.toString(),
          name: userProfile.name,
          email: userProfile.email,
          moderator: isModerator
        },
        features: {
          livestreaming: false,
          recording: false,
          transcription: false
        }
      }
    };

    const token = jwt.sign(payload, privateKey, {
      algorithm: 'RS256',
      header: {
        alg: 'RS256',
        typ: 'JWT',
        kid: keyId
      }
    });

    res.status(200).json({
      success: true,
      meetingRoom: booking.meetingRoom,
      token,
      appId
    });

  } catch (error) {
    console.error('Error generating video token:', error);
    res.status(500).json({ success: false, message: 'Server error generating video access.' });
  }
};
