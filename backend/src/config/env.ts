import dotenv from 'dotenv';
dotenv.config();

export const isPlaceholderValue = (value?: string): boolean => {
  if (!value) return true;
  const normalized = value.trim().toLowerCase();
  return (
    normalized.length === 0 ||
    normalized.includes('your_') ||
    normalized.includes('dev_only') ||
    normalized.includes('example')
  );
};

const frontendUrls = (process.env.FRONTEND_URLS || process.env.FRONTEND_URL || 'http://localhost:5173')
  .split(',')
  .map((url) => url.trim())
  .filter(Boolean);

const ensureSecret = (value: string | undefined, envKey: string): string => {
  const fallback = `${envKey.toLowerCase()}_dev_only`;
  const resolved = value || fallback;

  if (process.env.NODE_ENV === 'production' && (!value || value.includes('dev_only') || value.includes('your_'))) {
    throw new Error(`${envKey} must be set to a strong non-placeholder value in production`);
  }

  return resolved;
};

export const config = {
  port: process.env.PORT || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongoUri: process.env.MONGODB_URI || 'mongodb://localhost:27017/rural-education',
  jwt: {
    accessSecret: ensureSecret(process.env.JWT_ACCESS_SECRET, 'JWT_ACCESS_SECRET'),
    refreshSecret: ensureSecret(process.env.JWT_REFRESH_SECRET, 'JWT_REFRESH_SECRET'),
    accessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '30d',
  },
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
  },
  resend: {
    apiKey: process.env.RESEND_API_KEY || '',
    fromEmail: process.env.FROM_EMAIL || 'noreply@example.com',
  },
  groqApiKey: process.env.GROQ_API_KEY || '',
  frontendUrl: frontendUrls[0] || 'http://localhost:5173',
  frontendUrls,
};

export const hasRealCloudinaryConfig = (): boolean =>
  !isPlaceholderValue(config.cloudinary.cloudName) &&
  !isPlaceholderValue(config.cloudinary.apiKey) &&
  !isPlaceholderValue(config.cloudinary.apiSecret);
