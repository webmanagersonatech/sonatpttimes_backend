import { Request } from 'express';
import { FilterQuery, Model } from 'mongoose';

export const escapeRegex = (value: string) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const getPageParams = (req: Request) => {
  const page = Math.max(parseInt(req.query.page as string) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit as string) || 10, 1), 100);
  return { page, limit };
};

export const paginate = async <T>(
  model: Model<T>,
  filter: FilterQuery<T>,
  req: Request,
  sort: Record<string, 1 | -1> = { date: -1, createdAt: -1 }
) => {
  const { page, limit } = getPageParams(req);

  const [totalItems, data] = await Promise.all([
    model.countDocuments(filter),
    model
      .find(filter)
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit),
  ]);

  return {
    data,
    pagination: {
      totalItems,
      totalPages: Math.ceil(totalItems / limit),
      currentPage: page,
      pageSize: limit,
    },
  };
};
