import { Request, Response } from 'express';
import { FilterQuery, isValidObjectId } from 'mongoose';
import BirthdayWish, { IBirthdayWish } from './model';
import { AuthRequest } from '../../middlewares/auth';
import { createWishSchema, updateWishSchema } from './birthday.sanitize';
import { BIRTHDAY_DIR, removeFile } from '../../config/uploads';
import { escapeRegex, paginate } from '../../utils/pagination';
import { DATE_REGEX, todayString } from '../../utils/date';

const ok = (res: Response, message: string, extra: object = {}, status = 200) =>
  res.status(status).json({ success: true, message, ...extra });

const fail = (res: Response, status: number, message: string) =>
  res.status(status).json({ success: false, message });

const buildListFilter = (query: Request['query']): FilterQuery<IBirthdayWish> => {
  const filter: FilterQuery<IBirthdayWish> = {};
  const search = ((query.search as string) || '').trim();
  const startDate = query.startDate as string | undefined;
  const endDate = query.endDate as string | undefined;

  if (search) {
    const rx = { $regex: escapeRegex(search), $options: 'i' };
    filter.$or = [{ name: rx }, { department: rx }];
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

// GET /birthday-wishes/today -> everyone whose birthday is today (no pagination: the popup shows all)
export const getTodayWishes = async (req: Request, res: Response) => {
  try {
    const data = await BirthdayWish.find({ date: todayString() }).sort({ createdAt: 1 });
    return ok(res, 'Birthday wishes fetched successfully', { data, date: todayString() });
  } catch (err: any) {
    console.error(err);
    return fail(res, 500, err.message || 'An error occurred while fetching birthday wishes');
  }
};

// GET /birthday-wishes  (search / date range, paginated)
export const listWishes = async (req: Request, res: Response) => {
  try {
    const { data, pagination } = await paginate(BirthdayWish, buildListFilter(req.query), req);
    return ok(res, 'Birthday wishes fetched successfully', { data, pagination });
  } catch (err: any) {
    console.error(err);
    return fail(res, 500, err.message || 'An error occurred while fetching birthday wishes');
  }
};

// ---------------------------------------------------------------------------
// ADMIN (protected)
// ---------------------------------------------------------------------------

// GET /birthday-wishes/admin
export const listWishesAdmin = async (req: AuthRequest, res: Response) => {
  try {
    const { data, pagination } = await paginate(BirthdayWish, buildListFilter(req.query), req);
    return ok(res, 'Birthday wishes fetched successfully', { data, pagination });
  } catch (err: any) {
    console.error(err);
    return fail(res, 500, err.message || 'An error occurred while fetching birthday wishes');
  }
};

// GET /birthday-wishes/:id
export const getWish = async (req: AuthRequest, res: Response) => {
  if (!isValidObjectId(req.params.id)) return fail(res, 400, 'Valid ID is required');

  try {
    const wish = await BirthdayWish.findById(req.params.id);
    if (!wish) return fail(res, 404, 'Birthday wish not found');
    return ok(res, 'Birthday wish fetched successfully', { data: wish });
  } catch (err: any) {
    console.error(err);
    return fail(res, 500, err.message || 'An error occurred while fetching the birthday wish');
  }
};

// POST /birthday-wishes   (cakePhoto optional)
export const createWish = async (req: AuthRequest, res: Response) => {
  const file = req.file;
  const discard = () => file && removeFile(BIRTHDAY_DIR, file.filename);

  const { error, value } = createWishSchema.validate(req.body);
  if (error) {
    discard();
    return fail(res, 400, error.message);
  }

  try {
    const wish = await BirthdayWish.create({ ...value, cakePhoto: file?.filename || '' });
    return ok(res, 'Birthday wish created successfully', { data: wish }, 201);
  } catch (err: any) {
    console.error(err);
    discard();
    return fail(res, 500, err.message || 'An error occurred while creating the birthday wish');
  }
};

// PUT /birthday-wishes/:id   (add / replace cake photo, or removePhoto=true)
export const updateWish = async (req: AuthRequest, res: Response) => {
  const file = req.file;
  const discard = () => file && removeFile(BIRTHDAY_DIR, file.filename);

  if (!isValidObjectId(req.params.id)) {
    discard();
    return fail(res, 400, 'Valid ID is required');
  }

  const { error, value } = updateWishSchema.validate(req.body);
  if (error) {
    discard();
    return fail(res, 400, error.message);
  }

  try {
    const wish = await BirthdayWish.findById(req.params.id);
    if (!wish) {
      discard();
      return fail(res, 404, 'Birthday wish not found');
    }

    const { removePhoto, ...fields } = value;

    if (file) {
      removeFile(BIRTHDAY_DIR, wish.cakePhoto);
      wish.cakePhoto = file.filename;
    } else if (removePhoto) {
      removeFile(BIRTHDAY_DIR, wish.cakePhoto);
      wish.cakePhoto = '';
    }

    Object.assign(wish, fields);
    await wish.save();

    return ok(res, 'Birthday wish updated successfully', { data: wish });
  } catch (err: any) {
    console.error(err);
    discard();
    return fail(res, 500, err.message || 'An error occurred while updating the birthday wish');
  }
};

// DELETE /birthday-wishes/:id
export const deleteWish = async (req: AuthRequest, res: Response) => {
  if (!isValidObjectId(req.params.id)) return fail(res, 400, 'Valid ID is required');

  try {
    const wish = await BirthdayWish.findByIdAndDelete(req.params.id);
    if (!wish) return fail(res, 404, 'Birthday wish not found');

    removeFile(BIRTHDAY_DIR, wish.cakePhoto);
    return ok(res, 'Birthday wish deleted successfully');
  } catch (err: any) {
    console.error(err);
    return fail(res, 500, err.message || 'An error occurred while deleting the birthday wish');
  }
};
