import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { AppError, asyncHandler } from '../utils/AppError.js';

export function getJwtSecret() {
  return process.env.JWT_SECRET || 'dev-ledger-jwt-secret-change-in-production';
}

export function signAuthToken(userId) {
  return jwt.sign({ userId: String(userId) }, getJwtSecret(), {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

export const requireAuth = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    throw new AppError('Authentication required', 401);
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    throw new AppError('Authentication token missing', 401);
  }

  let payload;
  try {
    payload = jwt.verify(token, getJwtSecret());
  } catch {
    throw new AppError('Invalid or expired authentication token', 401);
  }

  const user = await User.findById(payload.userId);
  if (!user) {
    throw new AppError('User account no longer exists', 401);
  }

  req.user = user;
  req.userId = user._id;
  next();
});
