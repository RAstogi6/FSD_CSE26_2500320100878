export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const OBJECT_ID_REGEX = /^[a-fA-F0-9]{24}$/;

export const ALLOWED_ROLES = ['student', 'recruiter'];
export const ALLOWED_JOB_TYPES = ['Full-time', 'Part-time', 'Internship'];
export const ALLOWED_JOB_STATUSES = ['Active', 'Closed'];
export const ALLOWED_APPLICATION_STATUSES = ['Pending', 'Shortlisted', 'Rejected'];

export const isValidEmail = (value) =>
  typeof value === 'string' && EMAIL_REGEX.test(value.trim());

export const isValidObjectId = (value) =>
  typeof value === 'string' && OBJECT_ID_REGEX.test(value.trim());

export const escapeRegex = (value) =>
  String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const normalizeSkills = (skills) => {
  if (Array.isArray(skills)) {
    return skills
      .map((s) => (typeof s === 'string' ? s.trim() : ''))
      .filter(Boolean);
  }
  if (typeof skills === 'string') {
    return skills
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
};

export const pickAllowedFields = (source, allowedKeys) => {
  const result = {};
  if (!source || typeof source !== 'object') return result;
  for (const key of allowedKeys) {
    if (Object.prototype.hasOwnProperty.call(source, key) && source[key] !== undefined) {
      result[key] = typeof source[key] === 'string' ? source[key].trim() : source[key];
    }
  }
  return result;
};

export const validateJobPayload = (payload, { partial = false } = {}) => {
  const errors = [];
  const data = payload && typeof payload === 'object' ? payload : {};
  const requiredFields = ['title', 'company', 'description', 'location', 'salary', 'type'];

  if (!partial) {
    for (const field of requiredFields) {
      if (typeof data[field] !== 'string' || !data[field].trim()) {
        errors.push(`${field} is required.`);
      }
    }
  }

  if (data.type !== undefined && !ALLOWED_JOB_TYPES.includes(data.type)) {
    errors.push(`type must be one of: ${ALLOWED_JOB_TYPES.join(', ')}.`);
  }

  if (data.status !== undefined && !ALLOWED_JOB_STATUSES.includes(data.status)) {
    errors.push(`status must be one of: ${ALLOWED_JOB_STATUSES.join(', ')}.`);
  }

  if (data.skills !== undefined) {
    const normalized = normalizeSkills(data.skills);
    if (!partial && normalized.length === 0) {
      errors.push('At least one skill is required.');
    }
  }

  return errors;
};

export const sanitizeUser = (userDoc) => {
  const obj = typeof userDoc?.toObject === 'function' ? userDoc.toObject() : { ...userDoc };
  delete obj.password;
  return obj;
};
