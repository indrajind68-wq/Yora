const axios = require('axios');

const getBaseUrl = () => {
  const baseUrl = (process.env.DHANKUBERA_BASE_URL || 'https://merchant.dhankubera.com/api').toString().trim();
  return baseUrl.replace(/\/+$/, '');
};

const normalizePath = (path) => {
  const trimmedPath = (path || '').toString().trim();
  if (!trimmedPath) return '';
  return trimmedPath.startsWith('/') ? trimmedPath : `/${trimmedPath}`;
};

const buildUrl = (path) => `${getBaseUrl()}${normalizePath(path)}`;

const getAuthPayload = () => ({
  token: process.env.DHANKUBERA_TOKEN,
  userid: process.env.DHANKUBERA_USER_ID,
});

const generateOrderId = (prefix = 'ORD') => {
  const cleanPrefix = (prefix || 'ORD').toString().replace(/[^A-Za-z0-9]/g, '').slice(0, 4).toUpperCase();
  const timestamp = Date.now().toString(36).toUpperCase();
  const randomPart = Math.random().toString(36).slice(2, 10).toUpperCase();
  let orderId = `${cleanPrefix}${timestamp}${randomPart}`.slice(0, 20);
  while (orderId.length < 20) {
    orderId += 'X';
  }
  return orderId;
};

const getCallbackUrl = (req, path = '/api/payments/webhook') => {
  if (process.env.BACKEND_PUBLIC_URL) {
    return `${process.env.BACKEND_PUBLIC_URL}${path}`;
  }
  if (req?.protocol && req?.get) {
    return `${req.protocol}://${req.get('host')}${path}`;
  }
  return path;
};

const initiatePayIn = async ({ amount, mobile, name, orderid, callbackUrl }) => {
  const payload = {
    ...getAuthPayload(),
    amount: String(amount),
    mobile: String(mobile || '').trim(),
    name: String(name || '').trim(),
    orderid: String(orderid || '').trim(),
    callback_url: callbackUrl,
    qr_required: true,
  };

  const response = await axios.post(buildUrl('/pg/urbanpay/initiate'), payload, {
    headers: { 'Content-Type': 'application/json' },
    timeout: 30000,
  });

  const responseData = response?.data || {};
  return {
    responseData,
    paymentUrl: responseData?.url || responseData?.payment_link || responseData?.short_link || responseData?.shortLink || '',
    shortLink: responseData?.short_link || responseData?.shortLink || responseData?.url || '',
    qrCode: responseData?.qr_code || responseData?.qrCode || '',
    success: responseData?.status === true || responseData?.success === true,
    payload,
  };
};

const checkPayInStatus = async ({ userid, orderid }) => {
  const payload = {
    ...getAuthPayload(),
    userid: String(userid || '').trim(),
    orderid: String(orderid || '').trim(),
  };

  const response = await axios.post(buildUrl('/pg/urbanpay/checkstatus'), payload, {
    headers: { 'Content-Type': 'application/json' },
    timeout: 30000,
  });

  return { responseData: response?.data || {}, payload };
};

const initiatePayout = async ({ amount, name, accountNumber, ifsc, mobile, orderid }) => {
  const payload = {
    ...getAuthPayload(),
    amount: Number(amount),
    name: String(name || '').trim(),
    number: String(accountNumber || '').trim(),
    ifsc: String(ifsc || '').trim(),
    mobile: String(mobile || '').trim(),
    orderid: String(orderid || '').trim(),
  };

  const response = await axios.post(buildUrl('/payout/initiate'), payload, {
    headers: { 'Content-Type': 'application/json' },
    timeout: 30000,
  });

  return { responseData: response?.data || {}, payload };
};

const checkPayoutStatus = async ({ userid, orderid }) => {
  const payload = {
    ...getAuthPayload(),
    userid: String(userid || '').trim(),
    orderid: String(orderid || '').trim(),
  };

  const response = await axios.post(buildUrl('/payout/checkstatus'), payload, {
    headers: { 'Content-Type': 'application/json' },
    timeout: 30000,
  });

  return { responseData: response?.data || {}, payload };
};

module.exports = {
  buildUrl,
  generateOrderId,
  getCallbackUrl,
  initiatePayIn,
  checkPayInStatus,
  initiatePayout,
  checkPayoutStatus,
};
