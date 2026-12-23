const Professional = require('../models/Professional');
const Booking = require('../models/Booking');
const moment = require('moment-timezone');

exports.getAvailableSlots = async (req, res) => {
  try {
    const { id } = req.params; // Professional ID
    const { date, duration } = req.query; // date: YYYY-MM-DD, duration: minutes

    if (!date) {
      return res.status(400).json({ success: false, message: 'Date is required' });
    }

    const professional = await Professional.findById(id);

    if (!professional) {
      return res.status(404).json({ success: false, message: 'Professional not found' });
    }
    
    // The business timezone (where we interpret dates and hours)
    const timezone = professional.availability?.timezone || 'Asia/Kolkata';

    const durationMins = parseInt(duration) || professional.availability?.defaultDuration || 30;
    const bufferMins = professional.availability?.bufferMinutes || 0;

    // 1. Get requested date bounds in the professional's timezone
    const requestedDateLocal = moment.tz(date, 'YYYY-MM-DD', timezone);
    const todayLocal = moment.tz(timezone).startOf('day');

    if (requestedDateLocal.isBefore(todayLocal)) {
      return res.status(200).json({ success: true, slots: [] }); // Past date
    }

    // 2. Get Day of Week
    const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const dayOfWeek = days[requestedDateLocal.day()];

    // 3. Get Working Hours for that day
    let workingHours = professional.availability?.workingHours?.[dayOfWeek];
    if (!workingHours) {
        workingHours = { start: '09:00', end: '17:00', isWorking: true };
    }

    if (!workingHours.isWorking) {
      return res.status(200).json({ success: true, slots: [] });
    }

    // Create absolute moment objects for work bounds
    const startWork = moment.tz(`${date}T${workingHours.start}:00`, 'YYYY-MM-DDTHH:mm:ss', timezone);
    const endWork = moment.tz(`${date}T${workingHours.end}:00`, 'YYYY-MM-DDTHH:mm:ss', timezone);

    // 4. Get Existing Bookings spanning this day (in UTC queries)
    const dayStartUTC = startWork.clone().utc().toDate();
    const dayEndUTC = endWork.clone().utc().toDate();

    const existingBookings = await Booking.find({
      professional: id,
      status: { $in: ['PENDING_CONFIRMATION', 'CONFIRMED'] },
      $or: [
        { startTime: { $lt: dayEndUTC, $gte: dayStartUTC } },
        { endTime: { $gt: dayStartUTC, $lte: dayEndUTC } }
      ]
    });

    // Extract overlapping intervals as moment objects
    const bookedIntervals = existingBookings.map(b => ({
      start: moment(b.startTime),
      end: moment(b.endTime)
    }));

    // Add breaks
    if (professional.availability?.breaks) {
      professional.availability.breaks.forEach(b => {
        if (b.day === dayOfWeek || b.day === 'all') {
          const breakStart = moment.tz(`${date}T${b.start}:00`, 'YYYY-MM-DDTHH:mm:ss', timezone);
          const breakEnd = moment.tz(`${date}T${b.end}:00`, 'YYYY-MM-DDTHH:mm:ss', timezone);
          bookedIntervals.push({ start: breakStart, end: breakEnd });
        }
      });
    }

    // 5. Generate slots
    const availableSlots = [];
    let currentSlotStart = moment(startWork);
    const now = moment(); // current time
    const isToday = requestedDateLocal.isSame(todayLocal, 'day');

    while (currentSlotStart.isBefore(endWork)) {
      const slotEnd = currentSlotStart.clone().add(durationMins, 'minutes');

      if (slotEnd.isAfter(endWork)) {
        break; // Doesn't fit in working hours
      }

      // Check if slot is in the past (if today)
      if (isToday && currentSlotStart.isBefore(now)) {
        currentSlotStart.add(Math.max(15, durationMins + bufferMins), 'minutes');
        continue;
      }

      // Check overlaps
      let isOverlapping = false;
      for (let interval of bookedIntervals) {
        // Overlap condition: start < interval.end && end > interval.start
        if (currentSlotStart.isBefore(interval.end) && slotEnd.isAfter(interval.start)) {
          isOverlapping = true;
          break;
        }
      }

      if (!isOverlapping) {
        availableSlots.push(currentSlotStart.format('HH:mm')); // Will format to timezone mapped local time
      }

      currentSlotStart.add(Math.max(15, durationMins + bufferMins), 'minutes');
    }

    res.status(200).json({ success: true, slots: availableSlots });
  } catch (error) {
    console.error('getAvailableSlots Error:', error);
    res.status(500).json({ success: false, message: 'Server error fetching slots' });
  }
};
