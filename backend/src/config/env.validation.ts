import * as Joi from 'joi';

export const envValidationSchema = Joi.object({
  NODE_ENV: Joi.string().valid('development', 'production', 'test').default('development'),
  PORT: Joi.number().default(3000),
  DATABASE_URL: Joi.string().required(),
  JWT_ACCESS_SECRET: Joi.string().min(32).required(),
  JWT_REFRESH_SECRET: Joi.string().min(32).required(),
  JWT_ACCESS_TTL: Joi.string().default('15m'),
  JWT_REFRESH_TTL: Joi.string().default('7d'),
  COOKIE_SECRET: Joi.string().min(16).required(),
  FRONTEND_URL: Joi.string().uri().default('http://localhost:5173'),
  LIBRE_TRANSLATE_URL: Joi.string().uri().default('http://localhost:5000'),
  LIBRE_TRANSLATE_API_KEY: Joi.string().allow('').default(''),
});
