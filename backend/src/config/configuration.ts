export default () => ({
  NODE_ENV: process.env.NODE_ENV ?? 'development',
  PORT: parseInt(process.env.PORT ?? '3000', 10),
  DATABASE_URL: process.env.DATABASE_URL,
  JWT_ACCESS_SECRET: process.env.JWT_ACCESS_SECRET,
  JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET,
  JWT_ACCESS_TTL: process.env.JWT_ACCESS_TTL ?? '15m',
  JWT_REFRESH_TTL: process.env.JWT_REFRESH_TTL ?? '7d',
  COOKIE_SECRET: process.env.COOKIE_SECRET,
  FRONTEND_URL: process.env.FRONTEND_URL ?? 'http://localhost:5173',
  LIBRE_TRANSLATE_URL: process.env.LIBRE_TRANSLATE_URL ?? 'http://localhost:5000',
  LIBRE_TRANSLATE_API_KEY: process.env.LIBRE_TRANSLATE_API_KEY ?? '',
});
