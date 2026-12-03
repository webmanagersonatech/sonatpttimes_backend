import { Request, Response } from 'express';
import jwt, { Secret, SignOptions } from 'jsonwebtoken';
import User, { IUser } from './auth.model';
import { env } from '../../config/env';
import { AuthRequest } from '../../middlewares/auth';
import { loginSchema, registerSchema, updateProfileSchema } from './auth.sanitize';

const generateToken = (user: IUser): string => {
  const secret: Secret = env.jwtSecret;
  const options: SignOptions = {
    expiresIn: env.jwtExpires as SignOptions['expiresIn'],
  };
  return jwt.sign({ id: user._id, username: user.username, email: user.email }, secret, options);
};

const publicUser = (user: IUser) => ({
  _id: user._id,
  username: user.username,
  email: user.email,
});

// REGISTER (admin only - route is protected; use `npm run seed:admin` for the first admin)
export const register = async (req: Request, res: Response) => {
  const { error, value } = registerSchema.validate(req.body);
  if (error) return res.status(400).json({ success: false, message: error.message });

  try {
    const existing = await User.findOne({ email: value.email.toLowerCase() });
    if (existing) {
      return res.status(409).json({ success: false, message: 'Email already in use' });
    }

    const user = await User.create(value);

    return res.status(201).json({
      success: true,
      message: 'User created successfully',
      user: publicUser(user),
    });
  } catch (err: any) {
    console.error('Register error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

// LOGIN
export const login = async (req: Request, res: Response) => {
  const { error, value } = loginSchema.validate(req.body);
  if (error) return res.status(400).json({ success: false, message: error.message });

  try {
    const user = await User.findOne({ email: value.email.toLowerCase() });
    const isMatch = user ? await user.comparePassword(value.password) : false;

    if (!user || !isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    return res.json({
      success: true,
      message: 'Login successful',
      token: generateToken(user),
      user: publicUser(user),
    });
  } catch (err: any) {
    console.error('Login error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

// GET PROFILE
export const getProfile = async (req: AuthRequest, res: Response) => {
  try {
    const user = await User.findById(req.user!.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    return res.json({ success: true, user: publicUser(user) });
  } catch (err: any) {
    console.error('Profile error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

// UPDATE OWN PROFILE
export const updateProfile = async (req: AuthRequest, res: Response) => {
  const { error, value } = updateProfileSchema.validate(req.body);
  if (error) return res.status(400).json({ success: false, message: error.message });

  try {
    const user = await User.findById(req.user!.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    if (value.email && value.email.toLowerCase() !== user.email) {
      const taken = await User.exists({ email: value.email.toLowerCase() });
      if (taken) return res.status(409).json({ success: false, message: 'Email already in use' });
    }

    if (value.username) user.username = value.username;
    if (value.email) user.email = value.email;
    if (value.password) user.password = value.password; // hashed by pre-save hook

    await user.save();

    return res.json({
      success: true,
      message: 'User updated successfully',
      user: publicUser(user),
    });
  } catch (err: any) {
    console.error('Update profile error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

// DELETE OWN ACCOUNT (the last remaining admin cannot be deleted)
export const deleteAccount = async (req: AuthRequest, res: Response) => {
  try {
    if ((await User.countDocuments()) <= 1) {
      return res
        .status(400)
        .json({ success: false, message: 'Cannot delete the only remaining admin account' });
    }

    const deleted = await User.findByIdAndDelete(req.user!.id);
    if (!deleted) return res.status(404).json({ success: false, message: 'User not found' });

    return res.json({ success: true, message: 'User deleted successfully' });
  } catch (err: any) {
    console.error('Delete account error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};
