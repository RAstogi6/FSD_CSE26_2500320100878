import mongoose from 'mongoose';
import { EMAIL_REGEX, ALLOWED_ROLES } from '../utils/validation.js';

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required.'],
      trim: true,
      maxlength: 120,
    },
    email: {
      type: String,
      required: [true, 'Email is required.'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [EMAIL_REGEX, 'Please provide a valid email address.'],
    },
    password: {
      type: String,
      required: [true, 'Password is required.'],
      minlength: [6, 'Password must be at least 6 characters.'],
      select: false,
    },
    role: {
      type: String,
      enum: {
        values: ALLOWED_ROLES,
        message: 'Role must be either student or recruiter.',
      },
      required: true,
    },
    // Student-specific fields
    college: { type: String, trim: true },
    course: { type: String, trim: true },
    graduationYear: { type: String, trim: true },
    resumeUrl: { type: String, trim: true },
    savedJobs: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Job' }],
    // Recruiter-specific fields
    companyName: { type: String, trim: true },
    companyDescription: { type: String, trim: true },
    companyLocation: { type: String, trim: true },
  },
  { timestamps: true }
);

const User = mongoose.model('User', userSchema);
export default User;
