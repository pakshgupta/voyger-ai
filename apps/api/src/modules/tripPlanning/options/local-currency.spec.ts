jest.mock('./trip-weather', () => ({
  destinationCountry: jest.fn((d: string) =>
    Promise.resolve(
      (
        {
          Kyoto: 'JP',
          Mussoorie: 'IN',
          Sofia: 'BG',
          Marrakesh: 'MA',
        } as Record<string, string>
      )[d] ?? null,
    ),
  ),
}));
jest.mock('./fx', () => ({
  exchangeRate: jest.fn((from: string, to: string) =>
    Promise.resolve(
      from === 'INR' && to === 'JPY'
        ? 1.78
        : from === 'INR' && to === 'EUR'
          ? 0.0107
          : null,
    ),
  ),
}));

import { currencyOfCountry, localCurrencyFor } from './local-currency';

describe('localCurrencyFor', () => {
  it("gives the destination's currency and rate when it differs", async () => {
    await expect(localCurrencyFor('Kyoto', 'INR')).resolves.toEqual({
      currency: 'JPY',
      rate: 1.78,
    });
  });

  it('gives nothing when the traveler plans in the local currency', async () => {
    await expect(localCurrencyFor('Mussoorie', 'INR')).resolves.toBeUndefined();
  });

  it('knows Bulgaria uses the euro now', async () => {
    expect(currencyOfCountry('BG')).toBe('EUR');
    await expect(localCurrencyFor('Sofia', 'INR')).resolves.toEqual({
      currency: 'EUR',
      rate: 0.0107,
    });
  });

  it('gives nothing rather than guessing when there is no published rate', async () => {
    // Morocco's dirham has no ECB reference rate.
    await expect(localCurrencyFor('Marrakesh', 'INR')).resolves.toBeUndefined();
    await expect(localCurrencyFor('Atlantis', 'INR')).resolves.toBeUndefined();
  });
});
