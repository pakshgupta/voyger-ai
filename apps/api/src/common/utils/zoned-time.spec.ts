import {
  addDays,
  daysBetween,
  formatMinutes,
  isValidTimeZone,
  storedWallClock,
  wallClockIn,
  zonedToUtc,
} from './zoned-time';

describe('zoned-time', () => {
  it('reads the wall clock in another zone', () => {
    const at = new Date('2026-10-15T23:30:00Z');

    expect(wallClockIn('Asia/Tokyo', at)).toEqual({
      date: '2026-10-16',
      minutes: 8 * 60 + 30,
    });
    expect(wallClockIn('America/New_York', at)).toEqual({
      date: '2026-10-15',
      minutes: 19 * 60 + 30,
    });
  });

  it('turns destination wall time into the real instant', () => {
    expect(zonedToUtc('2026-10-16', 8 * 60, 'Asia/Tokyo').toISOString()).toBe(
      '2026-10-15T23:00:00.000Z',
    );
    // Summer time in Edinburgh is UTC+1 ...
    expect(
      zonedToUtc('2026-07-01', 8 * 60, 'Europe/London').toISOString(),
    ).toBe('2026-07-01T07:00:00.000Z');
    // ... and winter time is UTC+0.
    expect(
      zonedToUtc('2026-12-01', 8 * 60, 'Europe/London').toISOString(),
    ).toBe('2026-12-01T08:00:00.000Z');
    // Half-hour zones.
    expect(zonedToUtc('2026-10-16', 9 * 60, 'Asia/Kolkata').toISOString()).toBe(
      '2026-10-16T03:30:00.000Z',
    );
  });

  it('handles the day clocks go back', () => {
    // 25 Oct 2026: London leaves BST at 02:00. 18:00 that day is GMT.
    expect(
      zonedToUtc('2026-10-25', 18 * 60, 'Europe/London').toISOString(),
    ).toBe('2026-10-25T18:00:00.000Z');
    // The evening before is still BST.
    expect(
      zonedToUtc('2026-10-24', 18 * 60, 'Europe/London').toISOString(),
    ).toBe('2026-10-24T17:00:00.000Z');
  });

  it('round-trips through the wall clock', () => {
    const instant = zonedToUtc('2027-03-10', 7 * 60 + 45, 'America/Denver');

    expect(wallClockIn('America/Denver', instant)).toEqual({
      date: '2027-03-10',
      minutes: 7 * 60 + 45,
    });
  });

  it('does date arithmetic on calendar dates', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(daysBetween('2026-10-15', '2026-10-20')).toBe(5);
    expect(daysBetween('2026-10-20', '2026-10-15')).toBe(-5);
  });

  it('formats and reads stored wall-clock times', () => {
    expect(formatMinutes(545)).toBe('09:05');
    expect(storedWallClock(new Date('2026-10-16T13:30:00Z'))).toEqual({
      date: '2026-10-16',
      minutes: 13 * 60 + 30,
    });
  });

  it('validates zone names', () => {
    expect(isValidTimeZone('Europe/London')).toBe(true);
    expect(isValidTimeZone('Mars/Olympus')).toBe(false);
  });
});
