import Application from '../models/Application.js';
import Job from '../models/Job.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  ALLOWED_APPLICATION_STATUSES,
  isValidObjectId,
} from '../utils/validation.js';

export const applyForJob = asyncHandler(async (req, res) => {
  const { jobId, resumeName } = req.body || {};

  if (!isValidObjectId(jobId)) {
    res.status(400);
    throw new Error('A valid jobId is required.');
  }

  const job = await Job.findById(jobId);
  if (!job) {
    res.status(404);
    throw new Error('Job not found.');
  }

  if (job.status !== 'Active') {
    res.status(400);
    throw new Error('This job is no longer accepting applications.');
  }

  const existing = await Application.findOne({ job: jobId, student: req.user.id });
  if (existing) {
    res.status(409);
    throw new Error('You have already applied for this job.');
  }

  const application = await Application.create({
    job: jobId,
    student: req.user.id,
    resumeName: typeof resumeName === 'string' && resumeName.trim() ? resumeName.trim() : undefined,
  });

  res.status(201).json({ application });
});

export const getMyApplications = asyncHandler(async (req, res) => {
  const applications = await Application.find({ student: req.user.id })
    .populate('job', 'title company location salary type status deadline')
    .sort({ createdAt: -1 });

  res.json({ count: applications.length, applications });
});

export const getRecruiterApplications = asyncHandler(async (req, res) => {
  const recruiterJobs = await Job.find({ postedBy: req.user.id }).select('_id');
  const jobIds = recruiterJobs.map((job) => job._id);

  const applications = await Application.find({ job: { $in: jobIds } })
    .populate('job', 'title company location type')
    .populate('student', 'name email college course graduationYear resumeUrl')
    .sort({ createdAt: -1 });

  res.json({ count: applications.length, applications });
});

export const updateApplicationStatus = asyncHandler(async (req, res) => {
  if (!isValidObjectId(req.params.id)) {
    res.status(400);
    throw new Error('Invalid application identifier.');
  }

  const { status } = req.body || {};
  if (!ALLOWED_APPLICATION_STATUSES.includes(status)) {
    res.status(400);
    throw new Error(`Status must be one of: ${ALLOWED_APPLICATION_STATUSES.join(', ')}.`);
  }

  const application = await Application.findById(req.params.id).populate('job', 'postedBy');
  if (!application) {
    res.status(404);
    throw new Error('Application not found.');
  }

  if (application.job?.postedBy?.toString() !== req.user.id) {
    res.status(403);
    throw new Error('Forbidden: you can only update applications for your own job postings.');
  }

  application.status = status;
  const updated = await application.save();

  res.json({ application: updated });
});
