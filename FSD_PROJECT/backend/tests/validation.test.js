import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  isValidEmail,
  isValidObjectId,
  escapeRegex,
  normalizeSkills,
  pickAllowedFields,
  validateJobPayload,
  sanitizeUser,
} from '../utils/validation.js';
import { asyncHandler } from '../utils/asyncHandler.js';

describe('validation utilities', () => {
  it('validates email addresses accurately', () => {
    assert.equal(isValidEmail('student@careerconnect.in'), true);
    assert.equal(isValidEmail('  USER@Example.com  '), true);
    assert.equal(isValidEmail('not-an-email'), false);
    assert.equal(isValidEmail('missing@domain'), false);
    assert.equal(isValidEmail(''), false);
    assert.equal(isValidEmail(null), false);
  });

  it('validates MongoDB ObjectId strings', () => {
    assert.equal(isValidObjectId('507f1f77bcf86cd799439011'), true);
    assert.equal(isValidObjectId('507F1F77BCF86CD799439011'), true);
    assert.equal(isValidObjectId('507f1f77bcf86cd79943901'), false);
    assert.equal(isValidObjectId('not-an-object-id-123456'), false);
    assert.equal(isValidObjectId(undefined), false);
  });

  it('escapes regex metacharacters safely', () => {
    assert.equal(escapeRegex('C++ (React) [2026].*'), 'C\\+\\+ \\(React\\) \\[2026\\]\\.\\*');
    assert.equal(escapeRegex('Node.js'), 'Node\\.js');
  });

  it('normalizes skills from arrays, CSV strings, and invalid values', () => {
    assert.deepEqual(normalizeSkills(' React, Node.js , , MongoDB '), [
      'React',
      'Node.js',
      'MongoDB',
    ]);
    assert.deepEqual(normalizeSkills(['  Python ', '', null, 'SQL']), ['Python', 'SQL']);
    assert.deepEqual(normalizeSkills(undefined), []);
    assert.deepEqual(normalizeSkills(42), []);
  });

  it('picks only allow-listed fields and trims strings', () => {
    const picked = pickAllowedFields(
      { name: '  Asha  ', role: 'admin', password: 'secret', college: 'ABES' },
      ['name', 'college']
    );
    assert.deepEqual(picked, { name: 'Asha', college: 'ABES' });
  });

  it('validates full and partial job payloads', () => {
    assert.deepEqual(
      validateJobPayload({
        title: 'Backend Intern',
        company: 'Acme',
        description: 'Build APIs',
        location: 'Remote',
        salary: '20000/month',
        type: 'Internship',
        skills: ['Node.js'],
      }),
      []
    );

    const missingErrors = validateJobPayload({ type: 'Contract', skills: [] });
    assert.ok(missingErrors.some((e) => e.includes('title is required')));
    assert.ok(missingErrors.some((e) => e.includes('type must be one of')));
    assert.ok(missingErrors.some((e) => e.includes('At least one skill')));

    assert.deepEqual(validateJobPayload({ status: 'Closed' }, { partial: true }), []);
    assert.equal(
      validateJobPayload({ status: 'Archived' }, { partial: true }).length,
      1
    );
  });

  it('removes password in sanitizeUser without mutating input', () => {
    const raw = { _id: '1', name: 'Riya', password: 'hashed-password', role: 'student' };
    const safe = sanitizeUser(raw);
    assert.equal('password' in safe, false);
    assert.equal(raw.password, 'hashed-password');
    assert.equal(safe.name, 'Riya');
  });

  it('forwards rejected promises via asyncHandler', async () => {
    const boom = new Error('async failure');
    let caught = null;
    const wrapped = asyncHandler(async () => {
      throw boom;
    });
    await wrapped({}, {}, (err) => {
      caught = err;
    });
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(caught, boom);
  });
});
