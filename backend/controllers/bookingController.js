const Booking = require('../models/Booking');
const Professional = require('../models/Professional');
const User = require('../models/User');
const Transaction = require('../models/Transaction');
const mongoose = require('mongoose');
const { generateOrderId, initiatePayIn, checkPayInStatus } = require('../utils/dhankubera');
const { normalizeGatewayStatus } = require('../utils/paymentService');
const { sendEmail } = require('../utils/sendEmail');

// @desc    Create a new booking with payment
// @route   POST /api/bookings/create
// @access  Private (User)
exports.createBooking = async (req, res) => {
  try {
    const { professional: professionalId, serviceType, scheduledDate, scheduledTime, duration: reqDuration, amount: reqAmount, description } = req.body;

    // Find professional
    const professional = await Professional.findById(professionalId);
    if (!professional) {
      return res.status(404).json({
        success: false,
        message: 'Professional not found'
      });
    }

    if (!professional.isVerified || !professional.isActive || !professional.isAvailable) {
      return res.status(400).json({
        success: false,
        message: 'Professional is not available for bookings'
      });
    }

    // Handle additional services (format: "additional_serviceId")
    // NOTE: Do not trust client-provided amount; compute server-side.
    let amount = 0;
    let duration = parseInt(reqDuration) || 15;
    let actualServiceType = serviceType;

    if (serviceType.startsWith('additional_')) {
      const serviceId = serviceType.replace('additional_', '');
      const additionalService = professional.additionalServices?.find(s => s._id.toString() === serviceId);
      if (!additionalService || !additionalService.enabled) {
        return res.status(400).json({ success: false, message: 'Selected service is not available' });
      }
      amount = additionalService.price;
      duration = additionalService.duration || 30;
      actualServiceType = 'additional';
    } else {
      if (!professional.services[serviceType]?.enabled) {
        return res.status(400).json({ success: false, message: `${serviceType} service is not available` });
      }
      switch (serviceType) {
        case 'videoCall':
          amount = (professional.services.videoCall.pricePerMinute || 10) * duration;
          break;
        case 'messaging':
          amount = professional.services.messaging.pricePerMonth || 0;
          break;
        case 'phoneCall':
          amount = (professional.services.phoneCall.pricePerMinute || 0) * duration;
          break;
      }
    }

    if (amount <= 0 && serviceType !== 'messaging') {
      return res.status(400).json({ success: false, message: 'Invalid service selected or missing price' });
    }

    // Date/Time generation and Double Booking Check
    const moment = require('moment-timezone');
    let startTime, endTime;
    if (serviceType !== 'messaging') {
      startTime = moment.tz(`${scheduledDate}T${scheduledTime}:00`, 'YYYY-MM-DDTHH:mm:ss', 'Asia/Kolkata').toDate();
      endTime = moment(startTime).add(duration, 'minutes').toDate();

      const overlappingBooking = await Booking.findOne({
        professional: professionalId,
        status: { $in: ['PENDING_CONFIRMATION', 'CONFIRMED'] },
        $or: [
          { startTime: { $lt: endTime }, endTime: { $gt: startTime } },
          // Fallback check for old data
          { scheduledDate: new Date(scheduledDate), scheduledTime }
        ]
      });

      if (overlappingBooking) {
        return res.status(400).json({
          success: false,
          message: 'This time slot is no longer available. Please select another time.'
        });
      }
    }

    if (amount <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid amount'
      });
    }

    // Create booking
    const booking = await Booking.create({
      user: req.user._id,
      professional: professionalId,
      serviceType: actualServiceType,
      scheduledDate: actualServiceType !== 'messaging' ? scheduledDate : undefined,
      scheduledTime: actualServiceType !== 'messaging' ? scheduledTime : undefined,
      startTime: actualServiceType !== 'messaging' ? startTime : undefined,
      endTime: actualServiceType !== 'messaging' ? endTime : undefined,
      timezone: 'Asia/Kolkata',
      duration,
      amount,
      notes: description,
      status: 'PENDING_CONFIRMATION',
      paymentStatus: 'PENDING_CONFIRMATION'
    });

    // Create Dhankubera PayIn order
    const orderid = generateOrderId('BOOK');
    const callbackUrl = process.env.PAYIN_CALLBACK_URL || `https://mycarepe.com/api/payments/payin-callback`;

    let dhankuberaResponse;
    try {
      dhankuberaResponse = await initiatePayIn({
        amount,
        mobile: String(req.user.phone || '').trim(),
        name: String(req.user.name || 'Customer').trim(),
        orderid,
        callbackUrl,
      });
    } catch (err) {
      console.error('Dhankubera PayIn initiation error:', err.message);
      booking.paymentStatus = 'failed';
      await booking.save();
      return res.status(502).json({
        success: false,
        message: 'Payment gateway error. Please try again later.'
      });
    }

    if (!dhankuberaResponse.success) {
      console.error('Dhankubera PayIn failed:', JSON.stringify(dhankuberaResponse.responseData));
      booking.paymentStatus = 'failed';
      await booking.save();
      return res.status(502).json({
        success: false,
        message: 'Payment initiation failed. Please try again later.'
      });
    }

    const paymentUrl = dhankuberaResponse.paymentUrl || dhankuberaResponse.shortLink;
    if (!paymentUrl) {
      console.error('Dhankubera returned no payment URL:', JSON.stringify(dhankuberaResponse.responseData));
      booking.paymentStatus = 'failed';
      await booking.save();
      return res.status(502).json({
        success: false,
        message: 'Payment URL not received from gateway. Please try again.'
      });
    }

    // Create transaction record
    const transaction = await Transaction.create({
      user: req.user._id,
      professional: professionalId,
      booking: booking._id,
      amount: amount,
      type: 'booking',
      paymentMethod: 'upi',
      status: 'PENDING_CONFIRMATION',
      paymentGatewayResponse: {
        orderId: orderid,
        rawResponse: dhankuberaResponse.responseData,
      },
      metadata: {
        gateway: 'dhankubera',
        bookingId: booking._id,
        professionalId: professionalId,
        serviceType: serviceType,
        callbackUrl,
      }
    });

    // Update booking with payment info
    booking.paymentId = orderid;
    booking.transaction = transaction._id;
    await booking.save();

    // Update user bookings
    await User.findByIdAndUpdate(req.user._id, {
      $push: { bookings: booking._id }
    });

    res.status(201).json({
      success: true,
      message: 'Booking created, proceed with payment',
      orderId: orderid,
      bookingId: booking._id,
      amount: amount,
      paymentUrl: paymentUrl,
      qrCode: dhankuberaResponse.qrCode || null,
    });
  } catch (error) {
    console.error('Booking creation error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to create booking'
    });
  }
};

// @desc    Create booking via Wallet (instant, no payment gateway)
// @route   POST /api/bookings/create-wallet
// @access  Private (User)
exports.createBookingWithWallet = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const {
      professional: professionalId,
      serviceType,
      scheduledDate,
      scheduledTime,
      duration: reqDuration,
      description
    } = req.body;

    // ── 1. Validate professional ──────────────────────────────────────────
    const professional = await Professional.findById(professionalId).session(session);
    if (!professional) {
      await session.abortTransaction();
      return res.status(404).json({ success: false, message: 'Professional not found' });
    }
    if (!professional.isVerified || !professional.isActive || !professional.isAvailable) {
      await session.abortTransaction();
      return res.status(400).json({ success: false, message: 'Professional is not available for bookings' });
    }

    // "?"? 2. Compute amount server-side (never trust client) "?"?"?"?"?"?"?"?"?"?"?"?"?"?"?"?
    let amount = 0;
    let duration = parseInt(reqDuration) || 15;
    let actualServiceType = serviceType;

    if (serviceType.startsWith('additional_')) {
      const serviceId = serviceType.replace('additional_', '');
      const additionalService = professional.additionalServices?.find(
        s => s._id.toString() === serviceId
      );
      if (!additionalService || !additionalService.enabled) {
        await session.abortTransaction();
        return res.status(400).json({ success: false, message: 'Selected service is not available' });
      }
      amount = additionalService.price;
      duration = additionalService.duration || 30;
      actualServiceType = 'additional';
    } else {
      if (!professional.services[serviceType]?.enabled) {
        await session.abortTransaction();
        return res.status(400).json({ success: false, message: `${serviceType} service is not available` });
      }
      switch (serviceType) {
        case 'videoCall':
          amount = (professional.services.videoCall.pricePerMinute || 10) * duration;
          break;
        case 'messaging':
          amount = professional.services.messaging.pricePerMonth || 0;
          break;
        case 'phoneCall':
          amount = (professional.services.phoneCall.pricePerMinute || 0) * duration;
          break;
      }
    }

    if (amount <= 0 && serviceType !== 'messaging') {
      await session.abortTransaction();
      return res.status(400).json({ success: false, message: 'Invalid service amount' });
    }

    // 1.5 Date/Time generation and Double Booking Check
    const moment = require('moment-timezone');
    let startTime, endTime;
    if (serviceType !== 'messaging') {
      startTime = moment.tz(`${scheduledDate}T${scheduledTime}:00`, 'YYYY-MM-DDTHH:mm:ss', 'Asia/Kolkata').toDate();
      endTime = moment(startTime).add(duration, 'minutes').toDate();

      const existingBooking = await Booking.findOne({
        professional: professionalId,
        status: { $in: ['PENDING_CONFIRMATION', 'CONFIRMED'] },
        $or: [
          { startTime: { $lt: endTime }, endTime: { $gt: startTime } },
          { scheduledDate: new Date(scheduledDate), scheduledTime }
        ]
      }).session(session);
      
      if (existingBooking) {
        await session.abortTransaction();
        return res.status(400).json({ success: false, message: 'This slot is already booked. Please choose a different time.' });
      }
    }



    // ── 3. Check user wallet balance ──────────────────────────────────────
    const user = await User.findById(req.user._id).session(session);
    if (!user) {
      await session.abortTransaction();
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (user.wallet.balance < amount) {
      await session.abortTransaction();
      return res.status(402).json({
        success: false,
        message: `Insufficient wallet balance. You need ₹${amount} but have ₹${user.wallet.balance.toFixed(2)}. Please recharge your wallet.`,
        required: amount,
        available: user.wallet.balance
      });
    }

    // ── 4. Calculate commission and professional earnings ─────────────────
    const COMMISSION_RATE = 0.20;                        // 20% platform fee
    const commissionAmount = Math.round(amount * COMMISSION_RATE * 100) / 100;
    const professionalEarning = amount - commissionAmount; // 80% to professional

    const balanceBefore = user.wallet.balance;

    // ── 5. Deduct from user wallet ────────────────────────────────────────
    user.wallet.balance = Math.round((user.wallet.balance - amount) * 100) / 100;
    await user.save({ session });

    // ── 6. Create booking (confirmed instantly) ───────────────────────────
    const [booking] = await Booking.create([{
      user: req.user._id,
      professional: professionalId,
      serviceType: actualServiceType,
      scheduledDate: actualServiceType !== 'messaging' ? scheduledDate : undefined,
      scheduledTime: actualServiceType !== 'messaging' ? scheduledTime : undefined,
      startTime: actualServiceType !== 'messaging' ? startTime : undefined,
      endTime: actualServiceType !== 'messaging' ? endTime : undefined,
      timezone: 'Asia/Kolkata',
      duration,
      amount,
      notes: description,
      status: 'CONFIRMED',        // Instant confirmation!
      paymentStatus: 'paid',
      paymentId: `WALLET_${Date.now()}`,
    }], { session });

    // ── 7. Create USER debit transaction ──────────────────────────────────
    const [userTransaction] = await Transaction.create([{
      user: req.user._id,
      professional: professionalId,
      booking: booking._id,
      type: 'booking',
      amount,
      balanceAfter: user.wallet.balance,
      commissionAmount,
      status: 'success',
      paymentMethod: 'mock',
      description: `Booking payment to ${professional.name} for ${actualServiceType}`,
      metadata: {
        paymentMethod: 'wallet',
        bookingId: booking._id,
        professionalId,
        serviceType: actualServiceType,
        duration,
        balanceBefore,
        commissionAmount,
        professionalEarning,
      }
    }], { session });

    // ── 8. Credit professional wallet (80%) ───────────────────────────────
    const profBalanceBefore = professional.wallet?.balance || 0;
    professional.wallet.balance = Math.round((profBalanceBefore + professionalEarning) * 100) / 100;
    professional.earnings.total  = Math.round((professional.earnings.total  + professionalEarning) * 100) / 100;
    professional.earnings.pending = Math.round((professional.earnings.pending + professionalEarning) * 100) / 100;
    await professional.save({ session });

    // ── 9. Create PROFESSIONAL earning transaction ─────────────────────────
    await Transaction.create([{
      user: req.user._id,           // who paid
      professional: professionalId, // who received
      booking: booking._id,
      type: 'earning',
      amount: professionalEarning,
      commissionAmount,
      balanceAfter: professional.wallet.balance,
      status: 'success',
      paymentMethod: 'mock',
      description: `Earning from booking by ${user.name} for ${actualServiceType}`,
      metadata: {
        paymentMethod: 'wallet',
        bookingId: booking._id,
        userId: req.user._id,
        serviceType: actualServiceType,
        duration,
        grossAmount: amount,
        commissionAmount,
        netEarning: professionalEarning,
        profBalanceBefore,
      }
    }], { session });

    // ── 10. Link transaction to booking ───────────────────────────────────
    booking.transaction = userTransaction._id;
    await booking.save({ session });

    // ── 11. Add booking to user's list ────────────────────────────────────
    await User.findByIdAndUpdate(
      req.user._id,
      { $push: { bookings: booking._id } },
      { session }
    );
    await Professional.findByIdAndUpdate(
      professionalId,
      { $addToSet: { bookings: booking._id } },
      { session }
    );

    // ── 12. Commit transaction ────────────────────────────────────────────
    await session.commitTransaction();

    console.log(`[WalletBooking] Booking ${booking._id} confirmed. User deducted: ₹${amount}, Pro credited: ₹${professionalEarning}, Commission: ₹${commissionAmount}`);

    return res.status(201).json({
      success: true,
      message: 'Booking confirmed! Payment deducted from wallet.',
      booking,
      payment: {
        method: 'wallet',
        amountPaid: amount,
        commissionAmount,
        professionalEarning,
        userBalanceBefore: balanceBefore,
        userBalanceAfter: user.wallet.balance,
        transactionId: userTransaction._id,
      }
    });

  } catch (error) {
    await session.abortTransaction();
    console.error('[WalletBooking] Error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Wallet booking failed'
    });
  } finally {
    session.endSession();
  }
};

// @desc    Get all bookings for user
// @route   GET /api/bookings/my
// @access  Private (User)
exports.getMyBookings = async (req, res) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;

    let query = { user: req.user._id };
    if (status) {
      query.status = status;
    }

    const skip = (page - 1) * limit;

    const bookings = await Booking.find(query)
      .populate('professional', 'name profileImage profession specialization rating')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip(skip);

    const total = await Booking.countDocuments(query);

    res.status(200).json({
      success: true,
      count: bookings.length,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / limit),
      bookings
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get all bookings for professional
// @route   GET /api/bookings/professional
// @access  Private (Professional)
exports.getProfessionalBookings = async (req, res) => {
  try {
    const { status, date, page = 1, limit = 10 } = req.query;

    let query = { professional: req.user._id };
    if (status) {
      query.status = status;
    }

    if (date) {
      const startDate = new Date(date);
      startDate.setHours(0, 0, 0, 0);
      const endDate = new Date(date);
      endDate.setHours(23, 59, 59, 999);

      query.scheduledDate = {
        $gte: startDate,
        $lte: endDate
      };
    }

    const skip = (page - 1) * limit;

    const bookings = await Booking.find(query)
      .populate('user', 'name profileImage phone email')
      .sort({ scheduledDate: 1, scheduledTime: 1 })
      .limit(parseInt(limit))
      .skip(skip);

    const total = await Booking.countDocuments(query);

    res.status(200).json({
      success: true,
      count: bookings.length,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / limit),
      bookings
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get booking by ID
// @route   GET /api/bookings/:id
// @access  Private
exports.getBookingById = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('user', 'name profileImage phone email')
      .populate('professional', 'name profileImage profession specialization phone email');

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    // Check if user is authorized
    if (
      booking.user._id.toString() !== req.user._id.toString() &&
      booking.professional._id.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to access this booking'
      });
    }

    res.status(200).json({
      success: true,
      booking
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Update booking status
// @route   PUT /api/bookings/:id/status
// @access  Private (Professional)
exports.updateBookingStatus = async (req, res) => {
  try {
    const { status } = req.body;

    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    // Check if professional owns this booking
    if (booking.professional.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this booking'
      });
    }

    // Validate status transitions
    const validTransitions = {
      'PENDING_CONFIRMATION': ['CONFIRMED', 'CANCELLED_BY_CUSTOMER', 'CANCELLED_BY_PROFESSIONAL'],
      'CONFIRMED': ['IN_PROGRESS', 'CANCELLED_BY_CUSTOMER', 'CANCELLED_BY_PROFESSIONAL', 'COMPLETED', 'NO_SHOW'],
      'IN_PROGRESS': ['COMPLETED'],
      'COMPLETED': [],
      'CANCELLED_BY_CUSTOMER': [],
      'refunded': []
    };

    if (!validTransitions[booking.status].includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot change status from ${booking.status} to ${status}`
      });
    }

    const oldStatus = booking.status;
    booking.status = status;

    // If completed, update earnings (only if not already counted)
    if (status === 'COMPLETED' && booking.paymentStatus === 'paid' && oldStatus !== 'COMPLETED') {
      const professional = await Professional.findById(booking.professional);
      const commission = booking.amount * 0.2;
      const professionalEarnings = booking.amount - commission;
      professional.earnings.total += professionalEarnings;
      professional.earnings.pending += professionalEarnings;
      await professional.save();
    }

    await booking.save();

    // Send email notification to user
    try {
      const user = await User.findById(booking.user);
      if (user && user.email) {
        if (status === 'CONFIRMED') {
          await sendEmail({
            email: user.email,
            subject: 'Booking Confirmed - MyCarePe',
            html: `<p>Hi ${user.name},</p><p>Your booking for ${booking.scheduledDate} at ${booking.scheduledTime} has been <strong>confirmed</strong> by the professional.</p><p>You can join the session from your dashboard 15 minutes before the scheduled time.</p>`
          });
        } else if (status === 'COMPLETED') {
          await sendEmail({
            email: user.email,
            subject: 'Session Completed - MyCarePe',
            html: `<p>Hi ${user.name},</p><p>Your consultation session has been marked as completed. Thank you for using MyCarePe!</p>`
          });
        }
      }
    } catch (err) {
      console.error('Email notification failed:', err);
    }

    res.status(200).json({
      success: true,
      message: 'Booking status updated',
      booking
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Cancel booking
// @route   PUT /api/bookings/:id/cancel
// @access  Private
exports.cancelBooking = async (req, res) => {
  try {
    const { reason } = req.body;

    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    // Check if user is authorized
    const isUser = booking.user.toString() === req.user._id.toString();
    const isProfessional = booking.professional.toString() === req.user._id.toString();

    if (!isUser && !isProfessional) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to cancel this booking'
      });
    }

    if (booking.status === 'COMPLETED' || booking.status === 'CANCELLED_BY_CUSTOMER' || booking.status === 'refunded') {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel booking with status: ${booking.status}`
      });
    }

    if (booking.status === 'IN_PROGRESS') {
      return res.status(400).json({
        success: false,
        message: 'Cannot cancel an ongoing session. Please end the session first.'
      });
    }

    booking.status = 'CANCELLED_BY_CUSTOMER';
    booking.cancellationReason = reason || 'No reason provided';
    booking.cancelledBy = req.user.role;

    // ── Handle refund if payment was made via wallet ──────────────────────
    if (booking.paymentStatus === 'paid') {
      const isWalletPayment = booking.paymentId?.startsWith('WALLET_');

      if (isWalletPayment) {
        // Refund to user wallet
        const refundUser = await User.findById(booking.user);
        if (refundUser) {
          const refundBalanceBefore = refundUser.wallet.balance;
          refundUser.wallet.balance = Math.round((refundUser.wallet.balance + booking.amount) * 100) / 100;
          await refundUser.save();

          // Deduct from professional wallet
          const refundProfessional = await Professional.findById(booking.professional);
          const COMMISSION_RATE = 0.20;
          const professionalEarning = booking.amount * (1 - COMMISSION_RATE);
          if (refundProfessional) {
            refundProfessional.wallet.balance = Math.max(0, Math.round((refundProfessional.wallet.balance - professionalEarning) * 100) / 100);
            refundProfessional.earnings.total = Math.max(0, Math.round((refundProfessional.earnings.total - professionalEarning) * 100) / 100);
            refundProfessional.earnings.pending = Math.max(0, Math.round((refundProfessional.earnings.pending - professionalEarning) * 100) / 100);
            await refundProfessional.save();
          }

          // Create refund transaction
          await Transaction.create({
            user: booking.user,
            professional: booking.professional,
            booking: booking._id,
            type: 'refund',
            amount: booking.amount,
            balanceAfter: refundUser.wallet.balance,
            status: 'success',
            paymentMethod: 'mock',
            description: `Refund for cancelled booking #${String(booking._id).slice(-8)}`,
            metadata: {
              paymentMethod: 'wallet',
              bookingId: booking._id,
              refundBalanceBefore,
              cancelledBy: req.user.role,
              reason: reason || 'No reason provided'
            }
          });

          // Mark original transaction as refunded
          if (booking.transaction) {
            await Transaction.findByIdAndUpdate(booking.transaction, { status: 'refunded' });
          }
        }
      } else {
        // Legacy: non-wallet payment — mark as refunded (manual process)
        booking.paymentStatus = 'refunded';
        if (booking.transaction) {
          await Transaction.findByIdAndUpdate(booking.transaction, { status: 'refunded' });
        }
      }

      booking.paymentStatus = 'refunded';
      booking.status = 'refunded';
    }

    await booking.save();

    res.status(200).json({
      success: true,
      message: booking.paymentId?.startsWith('WALLET_')
        ? `Booking cancelled. ₹${booking.amount} refunded to your wallet.`
        : 'Booking cancelled successfully',
      booking
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Start session (video/phone call)
// @route   POST /api/bookings/:id/start
// @access  Private (Professional)
exports.startSession = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    if (booking.professional.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized'
      });
    }

    if (booking.status !== 'CONFIRMED') {
      return res.status(400).json({
        success: false,
        message: 'Booking is not confirmed'
      });
    }

    booking.status = 'IN_PROGRESS';
    booking.meetingDetails = {
      ...booking.meetingDetails,
      startedAt: new Date(),
      roomId: `room_${booking._id}_${Date.now()}`
    };

    await booking.save();

    // Notify user via Socket.IO if available
    const io = req.app.get('io');
    if (io) {
      io.to(booking.user.toString()).emit('sessionStarted', {
        bookingId: booking._id,
        roomId: booking.meetingDetails.roomId
      });
    }

    res.status(200).json({
      success: true,
      message: 'Session started',
      booking
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    End session
// @route   POST /api/bookings/:id/end
// @access  Private (Professional)
exports.endSession = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    if (booking.professional.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized'
      });
    }

    if (booking.status !== 'IN_PROGRESS') {
      return res.status(400).json({
        success: false,
        message: 'Session is not active'
      });
    }

    const endTime = new Date();
    const startTime = new Date(booking.meetingDetails.startedAt);
    const actualDuration = Math.round((endTime - startTime) / (1000 * 60)); // in minutes

    booking.status = 'COMPLETED';
    booking.meetingDetails = {
      ...booking.meetingDetails,
      endedAt: endTime,
      actualDuration
    };

    await booking.save();

    // Update professional earnings
    const professional = await Professional.findById(booking.professional);
    const commission = booking.amount * 0.2;
    const professionalEarnings = booking.amount - commission;
    professional.earnings.total += professionalEarnings;
    professional.earnings.pending += professionalEarnings;
    await professional.save();

    // Notify user via Socket.IO if available
    const io = req.app.get('io');
    if (io) {
      io.to(booking.user.toString()).emit('sessionEnded', {
        bookingId: booking._id,
        actualDuration
      });
    }

    res.status(200).json({
      success: true,
      message: 'Session ended',
      booking
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Handle payment webhook for Dhankubera (legacy route kept for compatibility)
// @route   POST /api/bookings/webhook/payment
// @access  Public
exports.handlePaymentWebhook = async (req, res) => {
  // Dhankubera callbacks are handled by /api/payments/payin-callback
  // This route is kept for backwards compatibility but is a no-op.
  console.log('🔵 /api/bookings/webhook/payment hit (no-op, use /api/payments/payin-callback)');
  return res.status(200).send('OK');
};

// @desc    Verify payment status with Dhankubera
// @route   POST /api/bookings/:id/verify-payment
// @access  Private
exports.verifyPayment = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    // Check if user is authorized
    if (booking.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized'
      });
    }

    // paymentId stores our Dhankubera orderid
    const orderid = booking.paymentId;

    if (!orderid) {
      return res.status(400).json({
        success: false,
        message: 'Payment ID not found for this booking'
      });
    }

    try {
      const statusResp = await checkPayInStatus({
        userid: process.env.DHANKUBERA_USER_ID,
        orderid,
      });
      const gatewayStatus = normalizeGatewayStatus(statusResp?.responseData || {});

      if (gatewayStatus === 'success') {
        booking.paymentStatus = 'paid';
        booking.status = 'CONFIRMED';

        const transaction = await Transaction.findOne({ 'paymentGatewayResponse.orderId': orderid });
        if (transaction && transaction.status !== 'success') {
          transaction.status = 'success';
          transaction.paymentGatewayResponse = {
            ...(transaction.paymentGatewayResponse || {}),
            rawResponse: statusResp.responseData,
          };
          await transaction.save();
        }

        await booking.save();

        await Professional.findByIdAndUpdate(booking.professional, {
          $addToSet: { bookings: booking._id }
        });

        return res.status(200).json({
          success: true,
          message: 'Payment verified successfully',
          booking,
          paymentGateway: { provider: 'dhankubera', orderStatus: gatewayStatus }
        });
      } else if (['PENDING_CONFIRMATION', 'processing', 'initiated', 'created'].includes(gatewayStatus)) {
        return res.status(200).json({
          success: true,
          message: 'Payment is still pending',
          booking,
          paymentGateway: { provider: 'dhankubera', orderStatus: gatewayStatus }
        });
      } else {
        booking.paymentStatus = 'failed';
        booking.status = 'CANCELLED_BY_CUSTOMER';

        const transaction = await Transaction.findOne({ 'paymentGatewayResponse.orderId': orderid });
        if (transaction && transaction.status !== 'failed') {
          transaction.status = 'failed';
          transaction.paymentGatewayResponse = {
            ...(transaction.paymentGatewayResponse || {}),
            rawResponse: statusResp.responseData,
          };
          await transaction.save();
        }

        await booking.save();

        return res.status(200).json({
          success: false,
          message: 'Payment failed or expired',
          booking,
          paymentGateway: { provider: 'dhankubera', orderStatus: gatewayStatus }
        });
      }
    } catch (gatewayError) {
      console.error('Dhankubera status check error:', gatewayError.message);
      // Return current booking status if gateway check fails
      return res.status(200).json({
        success: true,
        message: 'Could not verify with payment gateway, returning current status',
        booking,
        paymentGateway: { provider: 'dhankubera' }
      });
    }
  } catch (error) {
    console.error('Payment verification error:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get booking statistics for professional
// @route   GET /api/bookings/professional/stats
// @access  Private (Professional)
exports.getProfessionalStats = async (req, res) => {
  try {
    const professionalId = req.user._id;

    // Get all bookings count by status
    const stats = await Booking.aggregate([
      { $match: { professional: professionalId } },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          totalAmount: { $sum: '$amount' }
        }
      }
    ]);

    // Get today's bookings
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const todayBookings = await Booking.countDocuments({
      professional: professionalId,
      scheduledDate: { $gte: today, $lt: tomorrow }
    });

    // Get upcoming bookings (next 7 days)
    const nextWeek = new Date(today);
    nextWeek.setDate(nextWeek.getDate() + 7);

    const upcomingBookings = await Booking.countDocuments({
      professional: professionalId,
      status: { $in: ['PENDING_CONFIRMATION', 'CONFIRMED'] },
      scheduledDate: { $gte: today, $lte: nextWeek }
    });

    // Format stats
    const formattedStats = {
      total: 0,
      pending: 0,
      confirmed: 0,
      ongoing: 0,
      completed: 0,
      cancelled: 0,
      refunded: 0,
      todayBookings,
      upcomingBookings,
      totalRevenue: 0
    };

    stats.forEach(stat => {
      formattedStats[stat._id] = stat.count;
      formattedStats.total += stat.count;
      if (stat._id === 'COMPLETED') {
        formattedStats.totalRevenue = stat.totalAmount;
      }
    });

    res.status(200).json({
      success: true,
      stats: formattedStats
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get booking receipt with full payment proof
// @route   GET /api/bookings/:id/receipt
// @access  Private
exports.getBookingReceipt = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('user', 'name email phone')
      .populate('professional', 'name email phone specialization profession');

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    // Authorize: only the user or professional involved
    if (
      booking.user._id.toString() !== req.user._id.toString() &&
      booking.professional._id.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    // Fetch the associated transaction
    const transaction = booking.transaction
      ? await Transaction.findById(booking.transaction)
      : await Transaction.findOne({ booking: booking._id, type: 'booking' });

    // Fetch professional earning transaction
    const earningTx = await Transaction.findOne({ booking: booking._id, type: 'earning' });

    const COMMISSION_RATE = 0.20;
    const commissionAmount = transaction?.commissionAmount || Math.round(booking.amount * COMMISSION_RATE * 100) / 100;
    const professionalEarning = transaction?.metadata?.professionalEarning || (booking.amount - commissionAmount);

    const receipt = {
      receiptId: `RCP-${String(booking._id).slice(-8).toUpperCase()}`,
      bookingId: booking._id,
      generatedAt: new Date().toISOString(),

      // Booking details
      booking: {
        id: booking._id,
        serviceType: booking.serviceType,
        scheduledDate: booking.scheduledDate,
        scheduledTime: booking.scheduledTime,
        duration: booking.duration,
        status: booking.status,
        paymentStatus: booking.paymentStatus,
        notes: booking.notes,
        createdAt: booking.createdAt,
      },

      // Parties
      user: {
        id: booking.user._id,
        name: booking.user.name,
        email: booking.user.email,
        phone: booking.user.phone,
      },
      professional: {
        id: booking.professional._id,
        name: booking.professional.name,
        email: booking.professional.email,
        specialization: booking.professional.specialization,
        profession: booking.professional.profession,
      },

      // Payment breakdown
      payment: {
        method: booking.paymentId?.startsWith('WALLET_') ? 'Wallet' : 'Payment Gateway',
        totalPaid: booking.amount,
        commissionAmount,
        professionalEarning,
        commissionRate: `${COMMISSION_RATE * 100}%`,
        currency: 'INR',
        transactionId: transaction?._id || null,
        balanceAfter: transaction?.balanceAfter ?? null,
        processedAt: transaction?.createdAt || booking.createdAt,
      },

      // Professional earning proof
      professionalPayment: earningTx ? {
        transactionId: earningTx._id,
        amountCredited: earningTx.amount,
        balanceAfter: earningTx.balanceAfter,
        creditedAt: earningTx.createdAt,
      } : null,
    };

    res.status(200).json({ success: true, receipt });
  } catch (error) {
    console.error('Receipt error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get professional's wallet transactions (earnings history)
// @route   GET /api/bookings/professional/earnings-history
// @access  Private (Professional)
exports.getProfessionalEarningsHistory = async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const skip = (page - 1) * limit;

    const transactions = await Transaction.find({
      professional: req.user._id,
      type: { $in: ['earning', 'withdrawal'] }
    })
      .populate('user', 'name email profileImage')
      .populate('booking', 'serviceType scheduledDate scheduledTime duration amount')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Transaction.countDocuments({
      professional: req.user._id,
      type: { $in: ['earning', 'withdrawal'] }
    });

    // Summary stats
    const stats = await Transaction.aggregate([
      { $match: { professional: req.user._id, type: 'earning', status: 'success' } },
      {
        $group: {
          _id: null,
          totalEarned: { $sum: '$amount' },
          totalCommission: { $sum: '$commissionAmount' },
          totalGross: { $sum: { $add: ['$amount', '$commissionAmount'] } },
          count: { $sum: 1 }
        }
      }
    ]);

    const summary = stats[0] || { totalEarned: 0, totalCommission: 0, totalGross: 0, count: 0 };

    res.status(200).json({
      success: true,
      summary,
      transactions,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / limit),
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
