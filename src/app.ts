import express, { NextFunction, Request, Response } from 'express';
import cors from 'cors';
import path from 'path';
import { env } from './config/env';
import { connectDB } from './config/db';
import { logger } from './middlewares/logger';
import authRoutes from './modules/auth/auth.routes';
import circularRoutes from './modules/circular/routes';
import birthdayRoutes from './modules/birthday-wishes/routes';
import anniversaryRoutes from './modules/work-anniversaries/routes';
import { UPLOAD_ROOT } from './config/uploads';

const app = express();

connectDB();

app.use(
  cors({
    origin: env.frontendOrigins,
    credentials: true,
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(logger);

// Uploaded circulars, attachments and birthday posters
app.use('/uploads', express.static(UPLOAD_ROOT));

app.use('/api/auth', authRoutes);
app.use('/api/circular', circularRoutes);
app.use('/api/birthday-wishes', birthdayRoutes);
app.use('/api/work-anniversaries', anniversaryRoutes);

app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'TPT Times API is running',
    uptime: Math.floor(process.uptime()),
    environment: process.env.NODE_ENV || 'development',
  });
});

// 404
app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
});

// Error handler
app.use((err: any, req: Request, res: Response, next: NextFunction) => {
  console.error(err);
  res.status(err.status || 500).json({ success: false, message: err.message || 'Server error' });
});

export default app;
