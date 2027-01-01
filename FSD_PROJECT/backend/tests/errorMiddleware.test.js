import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { notFound, errorHandler } from '../middleware/errorMiddleware.js';

const createMockRes = (initialStatus = 200) => {
  const res = {
    statusCode: initialStatus,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
  return res;
};

describe('error middleware', () => {
  it('creates a 404 error in notFound', () => {
    const res = createMockRes();
    let passedError = null;
    notFound({ originalUrl: '/api/unknown' }, res, (err) => {
      passedError = err;
    });
    assert.equal(res.statusCode, 404);
    assert.equal(passedError.message, 'Route not found: /api/unknown');
  });

  it('maps CastError to 400', () => {
    const res = createMockRes();
    const err = Object.assign(new Error('bad id'), { name: 'CastError', kind: 'ObjectId' });
    errorHandler(err, {}, res, () => {});
    assert.equal(res.statusCode, 400);
    assert.equal(res.body.message, 'Invalid resource identifier.');
  });

  it('maps ValidationError messages to 400', () => {
    const res = createMockRes();
    const err = {
      name: 'ValidationError',
      errors: {
        email: { message: 'Valid email required.' },
        role: { message: 'Invalid role.' },
      },
    };
    errorHandler(err, {}, res, () => {});
    assert.equal(res.statusCode, 400);
    assert.equal(res.body.message, 'Valid email required. Invalid role.');
  });

  it('maps duplicate key 11000 errors to 409', () => {
    const res = createMockRes();
    const err = { code: 11000, keyPattern: { email: 1 } };
    errorHandler(err, {}, res, () => {});
    assert.equal(res.statusCode, 409);
    assert.equal(res.body.message, 'Duplicate value for email.');
  });

  it('maps expired JWT errors to 401', () => {
    const res = createMockRes();
    const err = Object.assign(new Error('jwt expired'), { name: 'TokenExpiredError' });
    errorHandler(err, {}, res, () => {});
    assert.equal(res.statusCode, 401);
    assert.equal(res.body.message, 'Token expired.');
  });

  it('maps malformed JSON SyntaxError to 400', () => {
    const res = createMockRes();
    const err = Object.assign(new SyntaxError('Unexpected token'), { status: 400, body: '{' });
    errorHandler(err, {}, res, () => {});
    assert.equal(res.statusCode, 400);
    assert.equal(res.body.message, 'Invalid JSON payload.');
  });
});
