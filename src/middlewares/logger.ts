import { Request, Response, NextFunction } from 'express';

// Logs method, url, status and duration. Bodies are intentionally NOT logged (passwords).
export const logger = (req: Request, res: Response, next: NextFunction) => {
  const start = Date.now();
  res.on('finish', () => {
    console.log(
      `[${new Date().toISOString()}] ${req.method} ${req.originalUrl} ${res.statusCode} - ${Date.now() - start}ms`
    );
  });
  next();
};
