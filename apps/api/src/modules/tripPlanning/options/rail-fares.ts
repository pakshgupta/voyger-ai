/**
 * Indian Railways fares, calculated from the official fare table instead of
 * guessed. Source: Railway Board Commercial Circular No. 1 of 2025 (basic
 * fares of Mail/Express trains from 1 July 2025, with reservation fees and
 * superfast charges), plus the revision of 26 December 2025, which added
 * 2 paise per km to every Mail/Express class (PIB release 2208532).
 *
 * The circular's table has one row per distance slab. It's stored here as
 * anchor points (the slab ending at each distance) with straight lines
 * between them, which stays within about 3% of the exact slab. Where the
 * table jumps (AC classes above 300 km, every class above 500 km) there are
 * anchors on both sides of the jump.
 *
 * Premium trains (Rajdhani, Vande Bharat, Shatabdi) and Tatkal cost more and
 * are not modelled; the high end of the range leaves room for them.
 */

export type RailClass = 'SL' | 'CC' | '3A' | '2A' | '1A';

export const RAIL_CLASS_NAMES: Record<RailClass, string> = {
  SL: 'Sleeper',
  CC: 'AC Chair Car',
  '3A': 'AC 3-tier',
  '2A': 'AC 2-tier',
  '1A': 'AC First',
};

type Anchors = [km: number, fare: number][];

/** Basic fare (₹, per person) at the end of each anchor slab, from 01.07.2025. */
const BASIC: Record<RailClass, Anchors> = {
  // The table charges at least 200 km in Sleeper, 150 km in AC Chair Car.
  SL: [
    [200, 126],
    [250, 163],
    [300, 186],
    [400, 229],
    [500, 276],
    [510, 291],
    [600, 325],
    [700, 365],
    [800, 401],
    [900, 436],
    [1000, 469],
    [1250, 541],
    [1500, 611],
    [1750, 682],
    [2000, 752],
    [2250, 801],
    [2500, 849],
    [3000, 945],
    [3500, 1040],
    [4000, 1136],
    [5000, 1327],
  ],
  CC: [
    [150, 214],
    [200, 290],
    [250, 342],
    [300, 388],
    [400, 482],
    [500, 575],
    [510, 607],
    [600, 681],
    [700, 763],
    [800, 837],
    [900, 908],
    [1000, 976],
    [1250, 1123],
    [1500, 1266],
    [1750, 1410],
    [2000, 1553],
    [2500, 1744],
    [3000, 1931],
    [3500, 2120],
    [4000, 2308],
    [5000, 2778],
  ],
  // AC sleeper classes charge at least 300 km.
  '3A': [
    [300, 446],
    [310, 498],
    [400, 604],
    [500, 718],
    [510, 763],
    [600, 854],
    [700, 954],
    [800, 1046],
    [900, 1131],
    [1000, 1216],
    [1250, 1388],
    [1500, 1562],
    [1750, 1735],
    [2000, 1908],
    [2500, 2125],
    [3000, 2342],
    [3500, 2559],
    [4000, 2777],
    [5000, 3313],
  ],
  // Peak-season fares: the circular applies them to popular trains all year.
  '2A': [
    [300, 631],
    [310, 710],
    [400, 860],
    [500, 1026],
    [510, 1088],
    [600, 1217],
    [700, 1363],
    [800, 1497],
    [900, 1621],
    [1000, 1743],
    [1250, 2000],
    [1500, 2255],
    [1750, 2509],
    [2000, 2764],
    [2500, 3095],
    [3000, 3427],
    [3500, 3759],
    [4000, 4089],
    [5000, 4753],
  ],
  '1A': [
    [300, 1065],
    [310, 1196],
    [400, 1455],
    [500, 1741],
    [510, 1824],
    [600, 2049],
    [700, 2298],
    [800, 2531],
    [900, 2743],
    [1000, 2955],
    [1250, 3394],
    [1500, 3833],
    [1750, 4272],
    [2000, 4712],
    [2500, 5283],
    [3000, 5853],
    [3500, 6425],
    [4000, 6996],
    [5000, 8136],
  ],
};

/** Per journey, per person (₹), from the same circular. */
const RESERVATION_FEE: Record<RailClass, number> = {
  SL: 20,
  CC: 40,
  '3A': 40,
  '2A': 50,
  '1A': 60,
};
const SUPERFAST_CHARGE: Record<RailClass, number> = {
  SL: 30,
  CC: 45,
  '3A': 45,
  '2A': 45,
  '1A': 75,
};
/** GST on AC classes. */
const AC_GST = 0.05;
/** 26 Dec 2025: +2 paise per km in every Mail/Express class. */
const REVISION_PER_KM = 0.02;

/** Rail routes wind more than roads: this times the straight line. */
export const RAIL_CIRCUITY = { low: 1.18, high: 1.32 } as const;
/** Premium trains and late (Tatkal) bookings, at the high end. */
const PREMIUM_MARGIN = 0.15;

function basicFare(cls: RailClass, km: number): number {
  const anchors = BASIC[cls];
  const [firstKm, firstFare] = anchors[0];
  if (km <= firstKm) return firstFare;

  for (let i = 1; i < anchors.length; i++) {
    const [toKm, toFare] = anchors[i];
    if (km <= toKm) {
      const [fromKm, fromFare] = anchors[i - 1];
      return fromFare + ((toFare - fromFare) * (km - fromKm)) / (toKm - fromKm);
    }
  }

  // Beyond the table: carry on at its last rate.
  const [lastKm, lastFare] = anchors[anchors.length - 1];
  const [prevKm, prevFare] = anchors[anchors.length - 2];
  return lastFare + ((lastFare - prevFare) * (km - lastKm)) / (lastKm - prevKm);
}

/** Railways round fares up to the next ₹5. */
const roundUpTo5 = (n: number) => Math.ceil(n / 5) * 5;

/** One ticket, one way, for a rail distance (₹). */
export function railFare(
  cls: RailClass,
  railKm: number,
  { superfast = false } = {},
): number {
  const km = Math.max(1, Math.round(railKm));
  const fare =
    basicFare(cls, km) +
    km * REVISION_PER_KM +
    RESERVATION_FEE[cls] +
    (superfast ? SUPERFAST_CHARGE[cls] : 0);

  return roundUpTo5(cls === 'SL' ? fare : fare * (1 + AC_GST));
}

/**
 * What one person pays one way, from a straight-line distance: low is an
 * ordinary Mail/Express on a direct route; high is a superfast on a longer
 * route, with room for premium trains and Tatkal.
 */
export function railFareRange(
  cls: RailClass,
  straightKm: number,
): { low: number; high: number; railKm: { low: number; high: number } } {
  const lowKm = straightKm * RAIL_CIRCUITY.low;
  const highKm = straightKm * RAIL_CIRCUITY.high;

  return {
    low: railFare(cls, lowKm),
    high: roundUpTo5(
      railFare(cls, highKm, { superfast: true }) * (1 + PREMIUM_MARGIN),
    ),
    railKm: { low: Math.round(lowKm), high: Math.round(highKm) },
  };
}

/** "Book 3AC", "sleeper class", "2A" -> the class meant; 3AC when unclear. */
export function railClassOf(text: string | null | undefined): RailClass {
  const t = (text ?? '').toLowerCase();
  if (/\b(1a|1ac|first ac|ac first)\b/.test(t)) return '1A';
  if (/\b(2a|2ac|2-tier|two tier|ac 2)\b/.test(t)) return '2A';
  if (/\b(cc|chair car|chair-car)\b/.test(t)) return 'CC';
  if (/\b(sl|sleeper)\b/.test(t) && !/\bac\b/.test(t)) return 'SL';
  return '3A';
}
