/**
 * City ("metropolitan") codes group several airports: LON is Heathrow,
 * Gatwick, Stansted... Search sites accept them, but timetables list real
 * airports, so a metro code is expanded before matching. The first airport
 * is the main one.
 */
const METRO_AIRPORTS: Record<string, string[]> = {
  LON: ['LHR', 'LGW', 'STN', 'LTN', 'LCY', 'SEN'],
  PAR: ['CDG', 'ORY', 'BVA'],
  NYC: ['JFK', 'EWR', 'LGA'],
  TYO: ['HND', 'NRT'],
  OSA: ['KIX', 'ITM', 'UKB'],
  SEL: ['ICN', 'GMP'],
  BJS: ['PEK', 'PKX'],
  SHA: ['PVG', 'SHA'],
  MIL: ['MXP', 'LIN', 'BGY'],
  ROM: ['FCO', 'CIA'],
  STO: ['ARN', 'BMA', 'NYO'],
  MOW: ['SVO', 'DME', 'VKO'],
  IST: ['IST', 'SAW'],
  CHI: ['ORD', 'MDW'],
  WAS: ['IAD', 'DCA', 'BWI'],
  YTO: ['YYZ', 'YTZ'],
  YMQ: ['YUL'],
  BUE: ['EZE', 'AEP'],
  SAO: ['GRU', 'CGH', 'VCP'],
  RIO: ['GIG', 'SDU'],
  JKT: ['CGK', 'HLP'],
  BKK: ['BKK', 'DMK'],
  DXB: ['DXB', 'DWC'],
};

/** The airports a code stands for (itself when it isn't a metro code). */
export function airportsFor(code: string): string[] {
  const upper = code.toUpperCase();

  return METRO_AIRPORTS[upper] ?? [upper];
}
