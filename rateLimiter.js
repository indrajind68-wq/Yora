const rateLimit = require('express-rate-limit');

/**
 * Rate limiter for Stream token generation
 * Prevents abuse by limiting token requests
 */
const tokenRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20, // Limit each user to 20 requests per windowMs
  message: {
    success: false,
    message: 'Too many token requests. Please try again later.'
  },
  standardHeaders: true,
  legacyHeaders: false,
  // Use user ID if authenticated
  skip: (req) => !req.user, // Skip rate limiting if no user
  keyGenerator: (req) => req.user._id.toString()
});

/**
 * Rate limiter for consultation initialization
 * Prevents spam consultation creation
 */
const consultationInitRateLimiter = rateLimit({
  windowMs: 5 * 60 * 1000, // 5 minutes
  max: 10, // Limit each user to 10 consultation initializations per 5 minutes
  message: {
    success: false,
    message: 'Too many consultation requests. Please try again later.'
  },
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => !req.user,
  keyGenerator: (req) => req.user._id.toString()
});

/**
 * General API rate limiter
 * Prevents abuse of consultation endpoints
 */
const consultationRateLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 30, // Limit each user to 30 requests per minute
  message: {
    success: false,
    message: 'Too many requests. Please try again later.'
  },
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => !req.user,
  keyGenerator: (req) => req.user._id.toString()
});

/**
 * Strict rate limiter for sensitive operations
 */
const strictRateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 50, // Limit to 50 requests per hour
  message: {
    success: false,
    message: 'Rate limit exceeded. Please try again later.'
  },
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => !req.user,
  keyGenerator: (req) => req.user._id.toString()
});

module.exports = {
  tokenRateLimiter,
  consultationInitRateLimiter,
  consultationRateLimiter,
  strictRateLimiter
};
