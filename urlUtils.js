const normalizeBaseUrl = (value) => (value || '').toString().trim().replace(/\/+$/, '');

const isHttpsUrl = (value) => /^https:\/\//i.test((value || '').toString().trim());

const deriveBaseUrlFromRequest = (req) => {
  if (!req) return '';
  const protocol = (req.protocol || '').toString().trim();
  const host = (req.get && req.get('host')) ? req.get('host').toString().trim() : '';
  if (!protocol || !host) return '';
  return normalizeBaseUrl(`${protocol}://${host}`);
};

const getFrontendUrl = () => normalizeBaseUrl(process.env.FRONTEND_URL);

const getBackendPublicUrl = (req) => {
  const envUrl = normalizeBaseUrl(process.env.BACKEND_PUBLIC_URL);
  if (envUrl) return envUrl;
  return deriveBaseUrlFromRequest(req);
};

module.exports = {
  normalizeBaseUrl,
  isHttpsUrl,
  deriveBaseUrlFromRequest,
  getFrontendUrl,
  getBackendPublicUrl
};

