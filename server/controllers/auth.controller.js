
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.model.js';
import { AppError, asyncHandler } from '../middleware/error.middleware.js';

const ALLOWED_ROLES = ['operator', 'manager'];

const NAME_REGEX =
  /^(?!.*(.)\1{2})[\p{L}\p{M}]+(?:[ .'-][\p{L}\p{M}]+)*$/u;

function validateName(name) {
  if (typeof name !== 'string') return false;

  const normalized = name.trim();

  return (
    normalized.length >= 2 &&
    normalized.length <= 80 &&
    NAME_REGEX.test(normalized)
  );
}

function signToken(user) {
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    throw new AppError('JWT_SECRET is not configured on the server.', 500);
  }

  return jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
    },
    secret,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

/**
 * POST /api/auth/register
 */
export const register = asyncHandler(async (req, res) => {
  const { name, email, password, role } = req.body;

  if (
    typeof name !== 'string' ||
    typeof email !== 'string' ||
    typeof password !== 'string' ||
    !name.trim() ||
    !email.trim() ||
    !password
  ) {
    throw new AppError('Name, email, password and role are required.', 400);
  }

  if (!validateName(name)) {
    throw new AppError('Please enter a valid name.', 400);
  }

  if (password.length < 8) {
    throw new AppError('Password must be at least 8 characters long.', 400);
  }

  if (password.length > 128) {
    throw new AppError('Password must not exceed 128 characters.', 400);
  }

  if (typeof role !== 'string' || !ALLOWED_ROLES.includes(role)) {
    throw new AppError('Please select a valid role.', 400);
  }

  const normalizedEmail = email.trim().toLowerCase();

  if (!/^\S+@\S+\.\S+$/.test(normalizedEmail)) {
    throw new AppError('Please provide a valid email address.', 400);
  }

  const existingUser = await User.findOne({ email: normalizedEmail });

  if (existingUser) {
    throw new AppError('An account with this email already exists.', 409);
  }

  const salt = await bcrypt.genSalt(10);
  const passwordHash = await bcrypt.hash(password, salt);

  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    passwordHash,
    role,
  });

  const token = signToken(user);

  res.status(201).json({
    success: true,
    message: 'Account created successfully.',
    token,
    user: user.toJSON(),
  });
});

/**
 * POST /api/auth/login
 */
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (
    typeof email !== 'string' ||
    typeof password !== 'string' ||
    !email.trim() ||
    !password
  ) {
    throw new AppError('Email and password are required.', 400);
  }

  const normalizedEmail = email.trim().toLowerCase();

  const user = await User.findOne({
    email: normalizedEmail,
  }).select('+passwordHash');

  if (!user) {
    throw new AppError('Invalid email or password.', 401);
  }

  const isPasswordValid = await bcrypt.compare(
    password,
    user.passwordHash
  );

  if (!isPasswordValid) {
    throw new AppError('Invalid email or password.', 401);
  }

  const token = signToken(user);

  res.status(200).json({
    success: true,
    message: 'Signed in successfully.',
    token,
    user: user.toJSON(),
  });
});

/**
 * GET /api/auth/me
 */
export const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    user: req.user.toJSON(),
  });
});

/**
 * PATCH /api/auth/me
 */
export const updateProfile = asyncHandler(async (req, res) => {
  const { name } = req.body;

  if (!validateName(name)) {
    throw new AppError('Please enter a valid name.', 400);
  }

  req.user.name = name.trim();

  await req.user.save();

  res.status(200).json({
    success: true,
    message: 'Profile updated successfully.',
    user: req.user.toJSON(),
  });
});
