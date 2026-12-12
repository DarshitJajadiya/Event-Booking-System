const { parseIsoDate } = require('../../src/utils/dates');

describe('parseIsoDate', () => {
  it('parses a date-only value as midnight UTC', () => {
    const result = parseIsoDate('2027-03-01');

    expect(result.dateOnly).toBe(true);
    expect(result.date.toISOString()).toBe('2027-03-01T00:00:00.000Z');
  });

  it.each([
    ['2027-03-01T18:30:00Z', '2027-03-01T18:30:00.000Z'],
    ['2027-03-01T18:30Z', '2027-03-01T18:30:00.000Z'],
    ['2027-03-01T18:30:00.123Z', '2027-03-01T18:30:00.123Z'],
    ['2027-03-01T18:30:00+05:30', '2027-03-01T13:00:00.000Z'],
  ])('parses the date-time %s', (input, expected) => {
    const result = parseIsoDate(input);

    expect(result.dateOnly).toBe(false);
    expect(result.date.toISOString()).toBe(expected);
  });

  it.each([
    ['a day that does not exist', '2027-02-30'],
    ['a month that does not exist', '2027-13-01'],
    ['a date-time without a timezone', '2027-03-01T18:30:00'],
    ['a bare number', '1'],
    ['free text', 'next friday'],
    ['a non-string', 20270301],
    ['an empty string', ''],
  ])('returns null for %s', (_case, input) => {
    expect(parseIsoDate(input)).toBeNull();
  });
});
