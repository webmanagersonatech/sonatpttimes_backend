import { env } from '../config/env';

/** Today's date as YYYY-MM-DD in the configured timezone (default Asia/Kolkata). */
export const todayString = (): string =>
  new Date().toLocaleDateString('en-CA', { timeZone: env.timezone });

export const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
