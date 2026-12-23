const crypto = require('crypto');
const OtpVerification = require('../models/OtpVerification');
const { getTransporter } = require('./sendEmail');

const generateOtp = () => Math.floor(100000 + Math.random() * 900000).toString();

const hashOtp = (otp) => crypto.createHash('sha256').update(String(otp)).digest('hex');

const sendOtpEmail = async ({ email, otp }) => {
  const from = process.env.SMTP_FROM || `"MyCarePe" <${process.env.SMTP_USER || 'info@mycarepe.com'}>`;

  if (!process.env.SMTP_HOST || !process.env.SMTP_USER) {
    console.warn(`[otp] SMTP credentials missing. Falling back to local OTP delivery for ${email}`);
    return { success: true, fallback: true };
  }

  try {
    const transporter = getTransporter();
    await transporter.sendMail({
      from,
      to: email,
      subject: 'MyCarePe - Your Verification Code',
      text: `Your MyCarePe verification code is ${otp}. It expires in 10 minutes.`,
      html: `<p>Your MyCarePe verification code is <strong>${otp}</strong>. It expires in 10 minutes.</p>`
    });

    return { success: true, fallback: false };
  } catch (error) {
    console.error('[otp] SMTP send failed:', error.message);
    return { success: true, fallback: true };
  }
};

exports.sendOtpToEmail = async ({ email, role }) => {
  const normalizedEmail = (email || '').toString().toLowerCase().trim();
  const otp = generateOtp();
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

  if (!normalizedEmail) {
    throw new Error('Email is required');
  }

  await OtpVerification.deleteMany({ email: normalizedEmail, role });
  await OtpVerification.create({
    email: normalizedEmail,
    role,
    otpHash: hashOtp(otp),
    expiresAt,
    verified: false,
  });

  const sendingResult = await sendOtpEmail({ email: normalizedEmail, otp });

  return {
    success: true,
    message: sendingResult.fallback
      ? 'OTP generated successfully. Please use the code from the server logs in local mode.'
      : 'OTP sent to your email successfully.',
    otp: process.env.NODE_ENV !== 'production' ? otp : undefined,
    expiresInMinutes: 10,
  };
};

exports.verifyOtpCodeByEmail = async ({ email, role, otp }) => {
  const normalizedEmail = (email || '').toString().toLowerCase().trim();
  const normalizedOtp = (otp || '').toString().trim();

  if (!normalizedEmail || !normalizedOtp) {
    throw new Error('Email and OTP are required');
  }

  const otpRecord = await OtpVerification.findOne({
    email: normalizedEmail,
    role,
    verified: false,
    expiresAt: { $gt: new Date() },
  }).sort({ createdAt: -1 });

  if (!otpRecord) {
    throw new Error('No active OTP found for this email address');
  }

  if (otpRecord.attempts >= 5) {
    throw new Error('Too many OTP attempts. Please request a new code.');
  }

  const submittedHash = hashOtp(normalizedOtp);
  if (submittedHash !== otpRecord.otpHash) {
    otpRecord.attempts += 1;
    await otpRecord.save();
    throw new Error('Invalid OTP. Please try again.');
  }

  otpRecord.verified = true;
  otpRecord.attempts = 0;
  await otpRecord.save();

  return {
    success: true,
    message: 'Email verified successfully.',
  };
};
