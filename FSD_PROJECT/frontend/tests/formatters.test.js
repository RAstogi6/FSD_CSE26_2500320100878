import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { getInitials } from '../src/utils/formatters.js';

describe('getInitials', () => {
  it('returns uppercase initials for standard names', () => {
    assert.equal(getInitials('Puneet Rastogi'), 'PR');
    assert.equal(getInitials('Google'), 'G');
    assert.equal(getInitials('Tech Mahindra Ltd'), 'TM');
  });

  it('handles extra whitespace and empty or invalid input', () => {
    assert.equal(getInitials('   Asha   Verma  '), 'AV');
    assert.equal(getInitials('   ', 'ST'), 'ST');
    assert.equal(getInitials('', 'RC'), 'RC');
    assert.equal(getInitials(null), 'CC');
  });
});
