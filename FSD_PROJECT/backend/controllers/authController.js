import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  ALLOWED_ROLES,
  isValidEmail,
  pickAllowedFields,
  sanitizeUser,
} from '../utils/validation.js';

const STUDENT_PROFILE_FIELDS = ['name', 'college', 'course', 'graduationYear', 'resumeUrl'];
const RECRUITER_PROFILE_FIELDS = ['name', 'companyName', 'companyDescription', 'companyLocation'];

const signToken = (user) => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    const error = new Error('Server authentication secret is not configured.');
    error.statusCode = 500;
    throw error;
  }

  return jwt.sign(
    { id: user._id.toString(), role: user.role },
    secret,
    { expiresIn: process.env.JWT_EXPIRE || '7d' }
  );
};

export const registerUser = asyncHandler(async (req, res) => {
  const { name, email, password, role } = req.body || {};

  if (!name || typeof name !== 'string' || !name.trim()) {
    res.status(400);
    throw new Error('Name is required.');
  }

  if (!isValidEmail(email)) {
    res.status(400);
    throw new Error('A valid email address is required.');
  }

  if (typeof password !== 'string' || password.length < 6) {
    res.status(400);
    throw new Error('Password must be at least 6 characters.');
  }

  if (!ALLOWED_ROLES.includes(role)) {
    res.status(400);
    throw new Error(`Role must be one of: ${ALLOWED_ROLES.join(', ')}.`);
  }

  const normalizedEmail = email.trim().toLowerCase();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    res.status(409);
    throw new Error('An account with this email already exists.');
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  const roleFields =
    role === 'recruiter'
      ? pickAllowedFields(req.body, RECRUITER_PROFILE_FIELDS)
      : pickAllowedFields(req.body, STUDENT_PROFILE_FIELDS);

  const user = await User.create({
    ...roleFields,
    name: name.trim(),
    email: normalizedEmail,
    password: hashedPassword,
    role,
  });

  const token = signToken(user);
  res.status(201).json({
    token,
    user: sanitizeUser(user),
  });
});

export const loginUser = asyncHandler(async (req, res) => {
  const { email, password, role } = req.body || {};

  if (!isValidEmail(email) || typeof password !== 'string' || !password) {
    res.status(400);
    throw new Error('Valid email and password are required.');
  }

  const normalizedEmail = email.trim().toLowerCase();
  const query = { email: normalizedEmail };
  if (role) {
    if (!ALLOWED_ROLES.includes(role)) {
      res.status(400);
      throw new Error(`Role must be one of: ${ALLOWED_ROLES.join(', ')}.`);
    }
    query.role = role;
  }

  const user = await User.findOne(query).select('+password');
  if (!user) {
    res.status(401);
    throw new Error('Invalid credentials.');
  }

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    res.status(401);
    throw new Error('Invalid credentials.');
  }

  const token = signToken(user);
  res.json({
    token,
    user: sanitizeUser(user),
  });
});

export const getCurrentUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) {
    res.status(404);
    throw new Error('User not found.');
  }
  res.json({ user: sanitizeUser(user) });
});

export const updateCurrentUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) {
    res.status(404);
    throw new Error('User not found.');
  }

  const allowedFields =
    user.role === 'recruiter' ? RECRUITER_PROFILE_FIELDS : STUDENT_PROFILE_FIELDS;
  const updates = pickAllowedFields(req.body, allowedFields);

  Object.assign(user, updates);
  const saved = await user.save();

  res.json({ user: sanitizeUser(saved) });
});
