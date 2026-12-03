import { Request, Response } from 'express';
import { FilterQuery, isValidObjectId } from 'mongoose';
import WorkAnniversary, { IWorkAnniversary } from './model';
import { AuthRequest } from '../../middlewares/auth';
import { createAnniversarySchema, updateAnniversarySchema } from './anniversary.sanitize';
import { ANNIVERSARY_DIR, removeFile } from '../../config/uploads';
import { escapeRegex, paginate } from '../../utils/pagination';
import { DATE_REGEX, todayString } from '../../utils/date';

const ok = (res: Response, message: string, extra: object = {}, status = 200) =>
  res.status(status).json({ success: true, message, ...extra });

const fail = (res: Response, status: number, message: string) =>
  res.status(status).json({ success: false, message });

/** "" / null from a form -> undefined (field is cleared) */
const normalizeYears = (value: any) =>
  value === '' || value === null || value === undefined ? undefined : Number(value);

const buildListFilter = (query: Request['query']): FilterQuery<IWorkAnniversary> => {
  const filter: FilterQuery<IWorkAnniversary> = {};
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

// GET /work-anniversaries/today -> everyone celebrating today (no pagination: the popup shows all)
export const getTodayAnniversaries = async (req: Request, res: Response) => {
  try {
    const data = await WorkAnniversary.find({ date: todayString() }).sort({ createdAt: 1 });
    return ok(res, 'Work anniversaries fetched successfully', { data, date: todayString() });
  } catch (err: any) {
    console.error(err);
    return fail(res, 500, err.message || 'An error occurred while fetching work anniversaries');
  }
};

// GET /work-anniversaries (search / date range, paginated)
export const listAnniversaries = async (req: Request, res: Response) => {
  try {
    const { data, pagination } = await paginate(WorkAnniversary, buildListFilter(req.query), req);
    return ok(res, 'Work anniversaries fetched successfully', { data, pagination });
  } catch (err: any) {
    console.error(err);
    return fail(res, 500, err.message || 'An error occurred while fetching work anniversaries');
  }
};

// ---------------------------------------------------------------------------
// ADMIN (protected)
// ---------------------------------------------------------------------------

// GET /work-anniversaries/admin
export const listAnniversariesAdmin = async (req: AuthRequest, res: Response) => {
  try {
    const { data, pagination } = await paginate(WorkAnniversary, buildListFilter(req.query), req);
    return ok(res, 'Work anniversaries fetched successfully', { data, pagination });
  } catch (err: any) {
    console.error(err);
    return fail(res, 500, err.message || 'An error occurred while fetching work anniversaries');
  }
};

// GET /work-anniversaries/:id
export const getAnniversary = async (req: AuthRequest, res: Response) => {
  if (!isValidObjectId(req.params.id)) return fail(res, 400, 'Valid ID is required');

  try {
    const item = await WorkAnniversary.findById(req.params.id);
    if (!item) return fail(res, 404, 'Work anniversary not found');
    return ok(res, 'Work anniversary fetched successfully', { data: item });
  } catch (err: any) {
    console.error(err);
    return fail(res, 500, err.message || 'An error occurred while fetching the work anniversary');
  }
};

// POST /work-anniversaries (photo optional)
export const createAnniversary = async (req: AuthRequest, res: Response) => {
  const file = req.file;
  const discard = () => file && removeFile(ANNIVERSARY_DIR, file.filename);

  const { error, value } = createAnniversarySchema.validate(req.body);
  if (error) {
    discard();
    return fail(res, 400, error.message);
  }

  try {
    const item = await WorkAnniversary.create({
      ...value,
      years: normalizeYears(value.years),
      photo: file?.filename || '',
    });
    return ok(res, 'Work anniversary created successfully', { data: item }, 201);
  } catch (err: any) {
    console.error(err);
    discard();
    return fail(res, 500, err.message || 'An error occurred while creating the work anniversary');
  }
};

// PUT /work-anniversaries/:id (add / replace photo, or removePhoto=true)
export const updateAnniversary = async (req: AuthRequest, res: Response) => {
  const file = req.file;
  const discard = () => file && removeFile(ANNIVERSARY_DIR, file.filename);

  if (!isValidObjectId(req.params.id)) {
    discard();
    return fail(res, 400, 'Valid ID is required');
  }

  const { error, value } = updateAnniversarySchema.validate(req.body);
  if (error) {
    discard();
    return fail(res, 400, error.message);
  }

  try {
    const item = await WorkAnniversary.findById(req.params.id);
    if (!item) {
      discard();
      return fail(res, 404, 'Work anniversary not found');
    }

    const { removePhoto, years, ...fields } = value;

    if (file) {
      removeFile(ANNIVERSARY_DIR, item.photo);
      item.photo = file.filename;
    } else if (removePhoto) {
      removeFile(ANNIVERSARY_DIR, item.photo);
      item.photo = '';
    }

    if ('years' in value) item.years = normalizeYears(years);

    Object.assign(item, fields);
    await item.save();

    return ok(res, 'Work anniversary updated successfully', { data: item });
  } catch (err: any) {
    console.error(err);
    discard();
    return fail(res, 500, err.message || 'An error occurred while updating the work anniversary');
  }
};

// DELETE /work-anniversaries/:id
export const deleteAnniversary = async (req: AuthRequest, res: Response) => {
  if (!isValidObjectId(req.params.id)) return fail(res, 400, 'Valid ID is required');

  try {
    const item = await WorkAnniversary.findByIdAndDelete(req.params.id);
    if (!item) return fail(res, 404, 'Work anniversary not found');

    removeFile(ANNIVERSARY_DIR, item.photo);
    return ok(res, 'Work anniversary deleted successfully');
  } catch (err: any) {
    console.error(err);
    return fail(res, 500, err.message || 'An error occurred while deleting the work anniversary');
  }
};
