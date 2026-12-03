import Joi from 'joi';
import { DATE_REGEX } from '../../utils/date';

const date = Joi.string().pattern(DATE_REGEX).messages({
  'string.pattern.base': '{{#label}} must be in YYYY-MM-DD format',
});

// multipart sends "" for an empty field -> treated as "not provided / clear"
const years = Joi.number().integer().min(1).max(60).allow('', null);

export const createAnniversarySchema = Joi.object({
  name: Joi.string().trim().required(),
  department: Joi.string().trim().required(),
  date: date.required(),
  years,
});

export const updateAnniversarySchema = Joi.object({
  name: Joi.string().trim(),
  department: Joi.string().trim(),
  date,
  years,
  // send "true" to delete the current photo without uploading a new one
  removePhoto: Joi.boolean().truthy('true').falsy('false'),
});
