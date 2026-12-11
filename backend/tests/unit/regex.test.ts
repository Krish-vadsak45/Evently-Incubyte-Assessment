import { describe, expect, it } from 'vitest';
import { escapeRegex } from '../../src/utils/regex.js';

describe('escapeRegex utility', () => {
  it('leaves plain alphanumeric and space strings unchanged', () => {
    expect(escapeRegex('National Auditorium 2027')).toBe('National Auditorium 2027');
  });

  it('escapes regex metacharacters so untrusted search terms match literally without throwing', () => {
    const raw = 'Rock (Live) [Day-1] + $50.00?^*\\|';
    const escaped = escapeRegex(raw);
    const pattern = new RegExp(escaped, 'i');

    expect(pattern.test('Special: rock (live) [day-1] + $50.00?^*\\| Night')).toBe(true);
    expect(pattern.test('Rock Live Day-1')).toBe(false);
  });
});
