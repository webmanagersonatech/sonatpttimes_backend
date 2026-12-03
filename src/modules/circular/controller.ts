import { Request, Response } from 'express';
import { FilterQuery, isValidObjectId } from 'mongoose';
import Circular, { ICircular } from './model';
import { AuthRequest } from '../../middlewares/auth';
import { createCircularSchema, updateCircularSchema } from './circular.sanitize';
import { ATTACHMENT_DIR, CIRCULAR_DIR, removeFile } from '../../config/uploads';
import { escapeRegex, paginate } from '../../utils/pagination';
import { nextSequence } from '../../utils/counter';
import { DATE_REGEX, MONTH_NAMES, todayString } from '../../utils/date';

type UploadedFiles = { [field: string]: Express.Multer.File[] } | undefined;

const ok = (res: Response, message: string, extra: object = {}, status = 200) =>
  res.status(status).json({ success: true, message, ...extra });

const fail = (res: Response, status: number, message: string) =>
  res.status(status).json({ success: false, message });

/** Remove files uploaded for a request that ended up failing. */
const discardUploads = (files: UploadedFiles) => {
  files?.circularFile?.forEach((f) => removeFile(CIRCULAR_DIR, f.filename));
  files?.attachments?.forEach((f) => removeFile(ATTACHMENT_DIR, f.filename));
};

/** search + startDate/endDate filter shared by the public and admin lists */
const buildListFilter = (query: Request['query']): FilterQuery<ICircular> => {
  const filter: FilterQuery<ICircular> = {};
  const search = ((query.search as string) || '').trim();
  const startDate = query.startDate as string | undefined;
  const endDate = query.endDate as string | undefined;

  if (search) {
    const rx = { $regex: escapeRegex(search), $options: 'i' };
    filter.$or = [{ title: rx }, { department: rx }, { circularId: rx }];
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

// GET /circular/latest  -> circulars that are still active (end date not passed)
export const getLatestCirculars = async (req: Request, res: Response) => {
  try {
    const { data, pagination } = await paginate(
      Circular,
      { endDate: { $gte: todayString() } },
      req
    );
    return ok(res, 'Circulars fetched successfully', { data, pagination });
  } catch (err: any) {
    console.error(err);
    return fail(res, 500, err.message || 'An error occurred while fetching circulars');
  }
};

// GET /circular  -> search / date range across all circulars
export const listCirculars = async (req: Request, res: Response) => {
  try {
    const { data, pagination } = await paginate(Circular, buildListFilter(req.query), req);
    return ok(res, 'Circulars fetched successfully', { data, pagination });
  } catch (err: any) {
    console.error(err);
    return fail(res, 500, err.message || 'An error occurred while fetching circulars');
  }
};

// GET /circular/archive?year=2026&month=03[&day=14][&search=...]
export const getArchive = async (req: Request, res: Response) => {
  const year = String(req.query.year || '');
  const month = String(req.query.month || '').padStart(2, '0');
  const day = req.query.day ? String(req.query.day).padStart(2, '0') : '';

  if (!/^\d{4}$/.test(year) || !/^(0[1-9]|1[0-2])$/.test(month)) {
    return fail(res, 400, 'Valid year and month are required');
  }
  if (day && !/^(0[1-9]|[12]\d|3[01])$/.test(day)) {
    return fail(res, 400, 'Invalid day');
  }

  try {
    const filter: FilterQuery<ICircular> = day
      ? { date: `${year}-${month}-${day}` }
      : { date: { $gte: `${year}-${month}-01`, $lte: `${year}-${month}-31` } };

    const search = ((req.query.search as string) || '').trim();
    if (search) {
      const rx = { $regex: escapeRegex(search), $options: 'i' };
      filter.$or = [{ title: rx }, { department: rx }, { circularId: rx }];
    }

    const { data, pagination } = await paginate(Circular, filter, req);
    return ok(res, 'Circulars fetched successfully', { data, pagination });
  } catch (err: any) {
    console.error(err);
    return fail(res, 500, err.message || 'An error occurred while fetching circulars');
  }
};

// GET /circular/archive/years -> [{ year: "2026", months: [{ id: "03", name: "March" }] }]
export const getArchiveYears = async (req: Request, res: Response) => {
  try {
    // distinct YYYY-MM-DD strings -> unique (year, month) pairs, newest first
    const dates: string[] = await Circular.distinct('date');
    const periods = Array.from(
      new Set(dates.filter((d) => DATE_REGEX.test(d)).map((d) => d.slice(0, 7)))
    ).sort((a, b) => b.localeCompare(a));

    const result: { year: string; months: { id: string; name: string }[] }[] = [];
    for (const period of periods) {
      const [year, month] = period.split('-');
      const name = MONTH_NAMES[parseInt(month, 10) - 1];
      if (!name) continue;
      let entry = result.find((r) => r.year === year);
      if (!entry) {
        entry = { year, months: [] };
        result.push(entry);
      }
      entry.months.push({ id: month, name });
    }

    return res.json(result);
  } catch (err: any) {
    console.error(err);
    return fail(res, 500, 'An error occurred while fetching circular years and months.');
  }
};

// ---------------------------------------------------------------------------
// ADMIN (protected)
// ---------------------------------------------------------------------------

// GET /circular/admin
export const listCircularsAdmin = async (req: AuthRequest, res: Response) => {
  try {
    const { data, pagination } = await paginate(Circular, buildListFilter(req.query), req);
    return ok(res, 'Circulars fetched successfully', { data, pagination });
  } catch (err: any) {
    console.error(err);
    return fail(res, 500, err.message || 'An error occurred while fetching circulars');
  }
};

// GET /circular/:id
export const getCircular = async (req: AuthRequest, res: Response) => {
  if (!isValidObjectId(req.params.id)) return fail(res, 400, 'Valid circular ID is required');

  try {
    const circular = await Circular.findById(req.params.id);
    if (!circular) return fail(res, 404, 'No circular found with the given ID');
    return ok(res, 'Circular fetched successfully', { data: circular });
  } catch (err: any) {
    console.error(err);
    return fail(res, 500, err.message || 'An error occurred while fetching the circular');
  }
};

// POST /circular
export const createCircular = async (req: AuthRequest, res: Response) => {
  const files = req.files as UploadedFiles;
  const { error, value } = createCircularSchema.validate(req.body);

  if (error) {
    discardUploads(files);
    return fail(res, 400, error.message);
  }
  if (value.endDate < value.date) {
    discardUploads(files);
    return fail(res, 400, 'End date cannot be before the circular date');
  }

  const circularFile = files?.circularFile?.[0];
  if (!circularFile) {
    discardUploads(files);
    return fail(res, 400, 'Circular file is required');
  }

  try {
    const year = new Date().getFullYear();
    const seq = await nextSequence('circular');

    const circular = await Circular.create({
      ...value,
      circularId: `TPT/CIRCULAR/${year}-${year + 1}/${seq}`,
      circularFile: circularFile.filename,
      attachments: (files?.attachments || []).map((f) => ({ filename: f.filename })),
    });

    return ok(res, 'Circular created successfully', { data: circular }, 201);
  } catch (err: any) {
    console.error(err);
    discardUploads(files);
    return fail(res, 500, err.message || 'An error occurred while creating the circular');
  }
};

// PUT /circular/:id
export const updateCircular = async (req: AuthRequest, res: Response) => {
  const files = req.files as UploadedFiles;

  if (!isValidObjectId(req.params.id)) {
    discardUploads(files);
    return fail(res, 400, 'Valid circular ID is required');
  }

  const { error, value } = updateCircularSchema.validate(req.body);
  if (error) {
    discardUploads(files);
    return fail(res, 400, error.message);
  }

  try {
    const circular = await Circular.findById(req.params.id);
    if (!circular) {
      discardUploads(files);
      return fail(res, 404, 'Circular not found');
    }

    const date = value.date ?? circular.date;
    const endDate = value.endDate ?? circular.endDate;
    if (endDate < date) {
      discardUploads(files);
      return fail(res, 400, 'End date cannot be before the circular date');
    }

    const newFile = files?.circularFile?.[0];
    if (newFile) {
      removeFile(CIRCULAR_DIR, circular.circularFile);
      circular.circularFile = newFile.filename;
    }

    // Attachments sent along with an update are appended
    files?.attachments?.forEach((f) => circular.attachments.push({ filename: f.filename } as any));

    Object.assign(circular, value);
    await circular.save();

    return ok(res, 'Circular updated successfully', { data: circular });
  } catch (err: any) {
    console.error(err);
    discardUploads(files);
    return fail(res, 500, err.message || 'An error occurred while updating the circular');
  }
};

// DELETE /circular/:id
export const deleteCircular = async (req: AuthRequest, res: Response) => {
  if (!isValidObjectId(req.params.id)) return fail(res, 400, 'Valid circular ID is required');

  try {
    const circular = await Circular.findByIdAndDelete(req.params.id);
    if (!circular) return fail(res, 404, 'Circular not found');

    removeFile(CIRCULAR_DIR, circular.circularFile);
    circular.attachments.forEach((a) => removeFile(ATTACHMENT_DIR, a.filename));

    return ok(res, 'Circular and associated attachments deleted successfully');
  } catch (err: any) {
    console.error(err);
    return fail(res, 500, err.message || 'An error occurred while deleting the circular');
  }
};

// POST /circular/:id/attachments
export const addAttachments = async (req: AuthRequest, res: Response) => {
  const uploaded = (req.files as Express.Multer.File[]) || [];
  const discard = () => uploaded.forEach((f) => removeFile(ATTACHMENT_DIR, f.filename));

  if (!isValidObjectId(req.params.id)) {
    discard();
    return fail(res, 400, 'Valid circular ID is required');
  }
  if (!uploaded.length) return fail(res, 400, 'No attachments provided');

  try {
    const circular = await Circular.findById(req.params.id);
    if (!circular) {
      discard();
      return fail(res, 404, 'Circular not found');
    }

    uploaded.forEach((f) => circular.attachments.push({ filename: f.filename } as any));
    await circular.save();

    return ok(res, 'Attachments added successfully', { data: circular });
  } catch (err: any) {
    console.error(err);
    discard();
    return fail(res, 500, err.message || 'An error occurred while adding attachments');
  }
};

// DELETE /circular/:id/attachments/:attachmentId
export const deleteAttachment = async (req: AuthRequest, res: Response) => {
  const { id, attachmentId } = req.params;
  if (!isValidObjectId(id) || !isValidObjectId(attachmentId)) {
    return fail(res, 400, 'Valid circular and attachment IDs are required');
  }

  try {
    const circular = await Circular.findById(id);
    if (!circular) return fail(res, 404, 'Circular not found');

    const attachment = circular.attachments.id(attachmentId);
    if (!attachment) return fail(res, 404, 'Attachment not found or already deleted');

    const filename = attachment.filename;
    circular.attachments.pull({ _id: attachmentId });
    await circular.save();
    removeFile(ATTACHMENT_DIR, filename);

    return ok(res, 'Attachment deleted successfully', { data: circular });
  } catch (err: any) {
    console.error(err);
    return fail(res, 500, err.message || 'Failed to delete attachment');
  }
};
