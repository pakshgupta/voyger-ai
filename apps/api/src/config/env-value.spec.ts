import { envValue, isPlaceholder, suspectKeys } from './env-value';

describe('env-value', () => {
  const saved = { ...process.env };
  afterEach(() => {
    process.env = { ...saved };
  });

  it('treats empty values and template placeholders as not set', () => {
    for (const value of [
      undefined,
      '',
      '  ',
      'YOUR_MODEL',
      'your-api-key',
      '<key>',
      'changeme',
      'xxxx',
    ]) {
      expect(isPlaceholder(value)).toBe(true);
    }
    for (const value of ['gpt-4o', 'claude-sonnet-4-20250514', 'sk-proj-abc']) {
      expect(isPlaceholder(value)).toBe(false);
    }
  });

  it('envValue ignores placeholders so defaults apply', () => {
    process.env.ANTHROPIC_MODEL = 'YOUR_MODEL';
    expect(envValue('ANTHROPIC_MODEL')).toBeUndefined();
    process.env.ANTHROPIC_MODEL = ' claude-sonnet-4-20250514 ';
    expect(envValue('ANTHROPIC_MODEL')).toBe('claude-sonnet-4-20250514');
  });

  it('flags missing, placeholder and too-short keys but not real-looking ones', () => {
    process.env.GOOD_KEY = 'sk-proj-' + 'a'.repeat(60);
    process.env.SHORT_KEY = 'abcdefghijkl';
    process.env.PLACEHOLDER_KEY = 'YOUR_API_KEY';
    delete process.env.MISSING_KEY;

    expect(
      suspectKeys(['GOOD_KEY', 'SHORT_KEY', 'PLACEHOLDER_KEY', 'MISSING_KEY']),
    ).toEqual(['SHORT_KEY', 'PLACEHOLDER_KEY', 'MISSING_KEY']);
  });
});
