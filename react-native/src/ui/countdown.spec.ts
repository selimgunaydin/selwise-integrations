import { countdownUnits } from './countdown';

describe('countdownUnits', () => {
  const NOW = Date.UTC(2026, 10, 25, 10, 0, 0);

  it('draws no days box while less than a whole day is left', () => {
    const units = countdownUnits(NOW + 18 * 3_600_000 + 42 * 60_000 + 51_000, NOW);
    expect(units?.drawn).toEqual(['hours', 'minutes', 'seconds']);
    expect(units).toMatchObject({ days: '00', hours: '18', minutes: '42', seconds: '51' });
  });

  it('draws the days box from a whole day on', () => {
    expect(countdownUnits(NOW + 25 * 3_600_000, NOW)?.drawn).toEqual(['days', 'hours', 'minutes', 'seconds']);
  });

  it('is null once the deadline has passed', () => {
    expect(countdownUnits(NOW - 1, NOW)).toBeNull();
  });
});
