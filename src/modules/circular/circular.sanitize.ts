import Joi from 'joi';
import { DATE_REGEX } from '../../utils/date';

const date = Joi.string().pattern(DATE_REGEX).messages({
  'string.pattern.base': '{{#label}} must be in YYYY-MM-DD format',
});

export const createCircularSchema = Joi.object({
  title: Joi.string().trim().required(),
  department: Joi.string().trim().required(),
  date: date.required(),
  endDate: date.required(),
});

export const updateCircularSchema = Joi.object({
  title: Joi.string().trim(),
  department: Joi.string().trim(),
  date,
  endDate: date,
});
