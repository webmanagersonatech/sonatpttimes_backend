import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from '../config/db';
import User from '../modules/auth/auth.model';

/**
 * Creates the first admin user (registration is protected, so this is how you bootstrap).
 *   npm run seed:admin
 * Reads ADMIN_USERNAME / ADMIN_EMAIL / ADMIN_PASSWORD from .env
 */
const run = async () => {
  const username = process.env.ADMIN_USERNAME || 'tptadmin';
  const email = (process.env.ADMIN_EMAIL || '').toLowerCase();
  const password = process.env.ADMIN_PASSWORD || '';

  if (!email || password.length < 6) {
    console.error('Set ADMIN_EMAIL and ADMIN_PASSWORD (min 6 chars) in .env first.');
    process.exit(1);
  }

  await connectDB();

  const existing = await User.findOne({ email });
  if (existing) {
    console.log(`Admin ${email} already exists - nothing to do.`);
  } else {
    await User.create({ username, email, password });
    console.log(`Admin created: ${email}`);
  }

  await mongoose.disconnect();
};

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
