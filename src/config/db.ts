import mongoose from 'mongoose';
import { env } from './env';

export const connectDB = async () => {
  try {
    await mongoose.connect(env.mongoUri);
    console.log('DB connected Successfully ✅✅✅');
  } catch (err) {
    console.error('DB connection error:', err);
    process.exit(1);
  }
};
