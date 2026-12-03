import { Request, Response } from 'express';
import { FilterQuery, isValidObjectId } from 'mongoose';
import BirthdayBash, { IBirthdayBash } from './model';
import { AuthRequest } from '../../middlewares/auth';
import { createBirthdaySchema, updateBirthdaySchema } from './birthday.sanitize';
import { BIRTHDAY_DIR, removeFile } from '../../config/uploads';
import { escapeRegex, paginate } from '../../utils/pagination';
import { DATE_REGEX, todayString } from '../../utils/date';

const ok = (res: Response, message: string, extra: object = {}, status = 200) =>
  res.status(status).json({ success: true, message, ...extra });

const fail = (res: Response, status: number, message: string) =>
  res.status(status).json({ success: false, message });

const buildListFilter = (query: Request['query']): FilterQuery<IBirthdayBash> => {
  const filter: FilterQuery<IBirthdayBash> = {};
  const search = ((query.search as string) || '').trim();
  const startDate = query.startDate as string | undefined;
  const endDate = query.endDate as string | undefined;

  if (search) {
    const rx = { $regex: escapeRegex(search), $options: 'i' };
    filter.$or = [{ title: rx }, { department: rx }];
  }

  if (startDate && DATE_REGEX.test(startDate)) {
    if (endDate && DATE_REGEX.test(endDate)) {
      filter.date = { $gte: startDate, $lte: endDate };
    } else {
      filter.date = startDate;
    }
  }

  return filter;
};

// ---------------------------------------------------------------------------
// PUBLIC
// ---------------------------------------------------------------------------

// GET /birthday-bash/today
export const getTodayBirthdays = async (req: Request, res: Response) => {
  try {
    const { data, pagination } = await paginate(BirthdayBash, { date: todayString() }, req);
    return ok(res, 'Birthday Bash fetched successfully', { data, pagination });
  } catch (err: any) {
    console.error(err);
    return fail(res, 500, err.message || 'An error occurred while fetching birthday bash');
  }
};

// GET /birthday-bash  (search / date range)
export const listBirthdays = async (req: Request, res: Response) => {
  try {
    const { data, pagination } = await paginate(BirthdayBash, buildListFilter(req.query), req);
    return ok(res, 'Birthday Bash fetched successfully', { data, pagination });
  } catch (err: any) {
    console.error(err);
    return fail(res, 500, err.message || 'An error occurred while fetching Birthday Bash');
  }
};

// ---------------------------------------------------------------------------
// ADMIN (protected)
// ---------------------------------------------------------------------------

// GET /birthday-bash/admin
export const listBirthdaysAdmin = async (req: AuthRequest, res: Response) => {
  try {
    const { data, pagination } = await paginate(BirthdayBash, buildListFilter(req.query), req);
    return ok(res, 'Birthday Bash fetched successfully', { data, pagination });
  } catch (err: any) {
    console.error(err);
    return fail(res, 500, err.message || 'An error occurred while fetching Birthday Bash');
  }
};

// GET /birthday-bash/:id
export const getBirthday = async (req: AuthRequest, res: Response) => {
  if (!isValidObjectId(req.params.id)) return fail(res, 400, 'Valid ID is required');

  try {
    const birthday = await BirthdayBash.findById(req.params.id);
    if (!birthday) return fail(res, 404, 'No Birthday Bash found with the given ID');
    return ok(res, 'Birthday Bash fetched successfully', { data: birthday });
  } catch (err: any) {
    console.error(err);
    return fail(res, 500, err.message || 'An error occurred while fetching the Birthday Bash');
  }
};

// POST /birthday-bash
export const createBirthday = async (req: AuthRequest, res: Response) => {
  const file = req.file;
  const discard = () => file && removeFile(BIRTHDAY_DIR, file.filename);

  const { error, value } = createBirthdaySchema.validate(req.body);
  if (error) {
    discard();
    return fail(res, 400, error.message);
  }
  if (!file) return fail(res, 400, 'Circular file is required');

  try {
    const birthday = await BirthdayBash.create({ ...value, circularFile: file.filename });
    return ok(res, 'Birthday Bash created successfully', { data: birthday }, 201);
  } catch (err: any) {
    console.error(err);
    discard();
    return fail(res, 500, err.message || 'An error occurred while creating the Birthday Bash');
  }
};

// PUT /birthday-bash/:id
export const updateBirthday = async (req: AuthRequest, res: Response) => {
  const file = req.file;
  const discard = () => file && removeFile(BIRTHDAY_DIR, file.filename);

  if (!isValidObjectId(req.params.id)) {
    discard();
    return fail(res, 400, 'Valid ID is required');
  }

  const { error, value } = updateBirthdaySchema.validate(req.body);
  if (error) {
    discard();
    return fail(res, 400, error.message);
  }

  try {
    const birthday = await BirthdayBash.findById(req.params.id);
    if (!birthday) {
      discard();
      return fail(res, 404, 'Birthday Bash not found');
    }

    if (file) {
      removeFile(BIRTHDAY_DIR, birthday.circularFile);
      birthday.circularFile = file.filename;
    }

    Object.assign(birthday, value);
    await birthday.save();

    return ok(res, 'Birthday Bash updated successfully', { data: birthday });
  } catch (err: any) {
    console.error(err);
    discard();
    return fail(res, 500, err.message || 'An error occurred while updating the Birthday Bash');
  }
};

// DELETE /birthday-bash/:id
export const deleteBirthday = async (req: AuthRequest, res: Response) => {
  if (!isValidObjectId(req.params.id)) return fail(res, 400, 'Valid ID is required');

  try {
    const birthday = await BirthdayBash.findByIdAndDelete(req.params.id);
    if (!birthday) return fail(res, 404, 'Birthday Bash not found');

    removeFile(BIRTHDAY_DIR, birthday.circularFile);
    return ok(res, 'Birthday Bash deleted successfully');
  } catch (err: any) {
    console.error(err);
    return fail(res, 500, err.message || 'An error occurred while deleting the Birthday Bash');
  }
};
