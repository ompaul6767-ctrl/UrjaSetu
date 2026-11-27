import jwt from 'jsonwebtoken';
import User from '../models/User.model.js';
import { AppError, asyncHandler } from './error.middleware.js';

/**
 * Verify JWT bearer token and attach authenticated user to req.user.
 */
export const protect = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new AppError('Authentication required. Please log in.', 401);
  }

  const token = authHeader.split(' ')[1];
  if (!token) {
    throw new AppError('Authentication token missing.', 401);
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new AppError('Server JWT configuration is missing.', 500);
  }

  const decoded = jwt.verify(token, secret);
  const user = await User.findById(decoded.sub);

  if (!user) {
    throw new AppError('User belonging to this token no longer exists.', 401);
  }

  req.user = user;
  next();
});

/**
 * Restrict route access to one or more specified roles.
 */
export const authorize = (...allowedRoles) => (req, _res, next) => {
  if (!req.user) {
    return next(new AppError('Authentication required.', 401));
  }

  if (!allowedRoles.includes(req.user.role)) {
    return next(
      new AppError('You do not have permission to perform this action.', 403)
    );
  }

  return next();
};
