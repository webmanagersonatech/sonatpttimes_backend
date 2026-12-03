import Joi from 'joi';
import { DATE_REGEX } from '../../utils/date';

const date = Joi.string().pattern(DATE_REGEX).messages({
  'string.pattern.base': '{{#label}} must be in YYYY-MM-DD format',
});

export const createWishSchema = Joi.object({
  name: Joi.string().trim().required(),
  department: Joi.string().trim().required(),
  date: date.required(),
});

export const updateWishSchema = Joi.object({
  name: Joi.string().trim(),
  department: Joi.string().trim(),
  date,
  // send "true" to delete the current cake photo without uploading a new one
  removePhoto: Joi.boolean().truthy('true').falsy('false'),
});
