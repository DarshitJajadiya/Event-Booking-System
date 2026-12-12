const { parseDuration } = require('../../src/utils/duration');

describe('parseDuration', () => {
  it.each([
    ['30s', 30 * 1000],
    ['15m', 15 * 60 * 1000],
    ['1h', 60 * 60 * 1000],
    ['7d', 7 * 24 * 60 * 60 * 1000],
    [' 2h ', 2 * 60 * 60 * 1000],
  ])('converts "%s" to %d milliseconds', (input, expected) => {
    expect(parseDuration(input)).toBe(expected);
  });

  it.each(['', '15', 'm', '15x', '-5m', '0m', '1.5h', 'fifteen minutes', undefined, 900])(
    'rejects %p with a clear error',
    (input) => {
      expect(() => parseDuration(input)).toThrow(/duration/i);
    },
  );
});
