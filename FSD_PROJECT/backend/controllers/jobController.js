import Job from '../models/Job.js';
import Application from '../models/Application.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  ALLOWED_JOB_STATUSES,
  ALLOWED_JOB_TYPES,
  escapeRegex,
  isValidObjectId,
  normalizeSkills,
  pickAllowedFields,
  validateJobPayload,
} from '../utils/validation.js';

const JOB_WRITE_FIELDS = [
  'title',
  'company',
  'description',
  'location',
  'salary',
  'type',
  'experience',
  'deadline',
  'status',
];

export const getJobs = asyncHandler(async (req, res) => {
  const { q, location, type, status } = req.query;
  const filter = {};

  if (typeof status === 'string' && status.trim()) {
    if (!ALLOWED_JOB_STATUSES.includes(status)) {
      res.status(400);
      throw new Error(`status must be one of: ${ALLOWED_JOB_STATUSES.join(', ')}.`);
    }
    filter.status = status;
  }

  if (typeof type === 'string' && type.trim() && type !== 'All') {
    if (!ALLOWED_JOB_TYPES.includes(type)) {
      res.status(400);
      throw new Error(`type must be one of: ${ALLOWED_JOB_TYPES.join(', ')}.`);
    }
    filter.type = type;
  }

  if (typeof location === 'string' && location.trim()) {
    filter.location = { $regex: escapeRegex(location.trim()), $options: 'i' };
  }

  if (typeof q === 'string' && q.trim()) {
    const pattern = escapeRegex(q.trim());
    filter.$or = [
      { title: { $regex: pattern, $options: 'i' } },
      { company: { $regex: pattern, $options: 'i' } },
      { skills: { $regex: pattern, $options: 'i' } },
    ];
  }

  const jobs = await Job.find(filter)
    .populate('postedBy', 'name companyName email')
    .sort({ createdAt: -1 });

  res.json({ count: jobs.length, jobs });
});

export const getJobById = asyncHandler(async (req, res) => {
  if (!isValidObjectId(req.params.id)) {
    res.status(400);
    throw new Error('Invalid job identifier.');
  }

  const job = await Job.findById(req.params.id).populate('postedBy', 'name companyName email');
  if (!job) {
    res.status(404);
    throw new Error('Job not found.');
  }

  res.json({ job });
});

export const createJob = asyncHandler(async (req, res) => {
  const errors = validateJobPayload(req.body);
  if (errors.length > 0) {
    res.status(400);
    throw new Error(errors.join(' '));
  }

  const payload = pickAllowedFields(req.body, JOB_WRITE_FIELDS);
  payload.skills = normalizeSkills(req.body?.skills);
  payload.postedBy = req.user.id;

  const job = await Job.create(payload);
  res.status(201).json({ job });
});

export const updateJob = asyncHandler(async (req, res) => {
  if (!isValidObjectId(req.params.id)) {
    res.status(400);
    throw new Error('Invalid job identifier.');
  }

  const job = await Job.findById(req.params.id);
  if (!job) {
    res.status(404);
    throw new Error('Job not found.');
  }

  if (job.postedBy?.toString() !== req.user.id) {
    res.status(403);
    throw new Error('Forbidden: you can only edit your own job postings.');
  }

  const errors = validateJobPayload(req.body, { partial: true });
  if (errors.length > 0) {
    res.status(400);
    throw new Error(errors.join(' '));
  }

  const updates = pickAllowedFields(req.body, JOB_WRITE_FIELDS);
  if (req.body?.skills !== undefined) {
    updates.skills = normalizeSkills(req.body.skills);
  }

  Object.assign(job, updates);
  const updated = await job.save();
  res.json({ job: updated });
});

export const deleteJob = asyncHandler(async (req, res) => {
  if (!isValidObjectId(req.params.id)) {
    res.status(400);
    throw new Error('Invalid job identifier.');
  }

  const job = await Job.findById(req.params.id);
  if (!job) {
    res.status(404);
    throw new Error('Job not found.');
  }

  if (job.postedBy?.toString() !== req.user.id) {
    res.status(403);
    throw new Error('Forbidden: you can only delete your own job postings.');
  }

  await Application.deleteMany({ job: job._id });
  await job.deleteOne();

  res.json({ message: 'Job and associated applications deleted.' });
});
