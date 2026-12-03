import Joi from 'joi';

export const registerSchema = Joi.object({
  username: Joi.string().trim().required(),
  email: Joi.string().trim().email({ tlds: { allow: false } }).required(),
  password: Joi.string().min(6).required(),
});

export const loginSchema = Joi.object({
  email: Joi.string().trim().email({ tlds: { allow: false } }).required(),
  password: Joi.string().required(),
});

export const updateProfileSchema = Joi.object({
  username: Joi.string().trim(),
  email: Joi.string().trim().email({ tlds: { allow: false } }),
  password: Joi.string().min(6),
}).min(1);
