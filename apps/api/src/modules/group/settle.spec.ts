import { balancesOf, settleUp, upiPayLink } from './settle';

const net = (balances: ReturnType<typeof balancesOf>) =>
  Object.fromEntries(balances.map((b) => [b.travelerId, b.net]));

describe('balancesOf', () => {
  it('splits evenly: Asha pays ₹3,000 for three, so the others owe ₹1,000 each', () => {
    const balances = balancesOf(
      ['asha', 'ravi', 'meera'],
      [
        {
          paidBy: 'asha',
          amount: 3000,
          splitBetween: ['asha', 'ravi', 'meera'],
        },
      ],
    );

    expect(net(balances)).toEqual({ asha: 2000, ravi: -1000, meera: -1000 });
    expect(balances.find((b) => b.travelerId === 'asha')).toMatchObject({
      paid: 3000,
      share: 1000,
    });
  });

  it('never loses a paisa on an uneven split', () => {
    const balances = balancesOf(
      ['a', 'b', 'c'],
      [{ paidBy: 'a', amount: 100, splitBetween: ['a', 'b', 'c'] }],
    );

    // 33.34 + 33.33 + 33.33 = 100.00
    expect(balances.reduce((sum, b) => sum + b.share, 0)).toBeCloseTo(100, 10);
    expect(balances.reduce((sum, b) => sum + b.net, 0)).toBeCloseTo(0, 10);
  });

  it('only charges the people in the split', () => {
    const balances = balancesOf(
      ['asha', 'ravi', 'meera'],
      [{ paidBy: 'ravi', amount: 800, splitBetween: ['ravi', 'meera'] }],
    );

    expect(net(balances)).toEqual({ asha: 0, ravi: 400, meera: -400 });
  });

  it('treats an empty split as the payer alone', () => {
    expect(
      net(
        balancesOf(
          ['a', 'b'],
          [{ paidBy: 'a', amount: 500, splitBetween: [] }],
        ),
      ),
    ).toEqual({ a: 0, b: 0 });
  });

  it('settles: paying someone back moves balances, not spending', () => {
    const balances = balancesOf(
      ['asha', 'ravi'],
      [
        { paidBy: 'asha', amount: 2000, splitBetween: ['asha', 'ravi'] },
        { paidBy: 'ravi', amount: 1000, splitBetween: [], settledTo: 'asha' },
      ],
    );

    expect(net(balances)).toEqual({ asha: 0, ravi: 0 });
    expect(balances.find((b) => b.travelerId === 'ravi')?.share).toBe(1000);
  });
});

describe('settleUp', () => {
  it('needs at most one payment fewer than the people owing or owed', () => {
    const balances = balancesOf(
      ['a', 'b', 'c', 'd'],
      [
        { paidBy: 'a', amount: 4000, splitBetween: ['a', 'b', 'c', 'd'] },
        { paidBy: 'b', amount: 2000, splitBetween: ['a', 'b', 'c', 'd'] },
      ],
    );
    const transfers = settleUp(balances);

    expect(transfers.length).toBeLessThanOrEqual(3);
    // Applying the payments clears every balance.
    const after = net(
      balancesOf(
        ['a', 'b', 'c', 'd'],
        [
          { paidBy: 'a', amount: 4000, splitBetween: ['a', 'b', 'c', 'd'] },
          { paidBy: 'b', amount: 2000, splitBetween: ['a', 'b', 'c', 'd'] },
          ...transfers.map((t) => ({
            paidBy: t.from,
            amount: t.amount,
            splitBetween: [],
            settledTo: t.to,
          })),
        ],
      ),
    );
    expect(Object.values(after).every((v) => Math.abs(v) < 0.005)).toBe(true);
  });

  it('has nothing to do when everyone is even', () => {
    expect(settleUp(balancesOf(['a', 'b'], []))).toEqual([]);
  });
});

describe('upiPayLink', () => {
  it('fills in who, how much and what for', () => {
    const link = new URL(
      upiPayLink({
        upiId: 'asha@okicici',
        name: 'Asha',
        amount: 1000,
        note: 'Mussoorie',
      }),
    );

    expect(link.protocol).toBe('upi:');
    expect(Object.fromEntries(link.searchParams)).toEqual({
      pa: 'asha@okicici',
      pn: 'Asha',
      am: '1000.00',
      cu: 'INR',
      tn: 'Mussoorie',
    });
  });
});
