import { TimeOfDay } from '../../models/activity/activity.enums';
import {
  reflowDay,
  releaseReordered,
  slotOf,
  type LayoutItem,
} from './day-layout';

const loose = (
  id: string,
  timeOfDay: TimeOfDay,
  duration = 60,
): LayoutItem => ({
  id,
  timeOfDay,
  pinnedAt: null,
  duration,
  anchor: null,
  active: true,
  start: 0,
});

const pinned = (id: string, at: number, duration = 60): LayoutItem => ({
  id,
  timeOfDay: slotOf(at),
  pinnedAt: at,
  duration,
  anchor: null,
  active: true,
  start: at,
});

const times = (items: LayoutItem[], notBefore?: number) =>
  reflowDay(items, notBefore).map(
    (p) =>
      `${p.id} ${p.start / 60}-${p.end / 60}${p.clashesWith ? ` x${p.clashesWith}` : ''}`,
  );

describe('reflowDay', () => {
  it('flows loose plans one after another from the start of their part of the day', () => {
    expect(
      times([
        loose('castle', TimeOfDay.MORNING, 90),
        loose('coffee', TimeOfDay.MORNING, 45),
        loose('cathedral', TimeOfDay.AFTERNOON),
        loose('sunset', TimeOfDay.EVENING, 45),
      ]),
    ).toEqual([
      'castle 9-10.5',
      'coffee 10.75-11.5',
      'cathedral 13-14',
      'sunset 18-18.75',
    ]);
  });

  it('keeps pinned plans at their time and flows loose ones after them', () => {
    expect(
      times([
        loose('castle', TimeOfDay.MORNING, 90),
        pinned('lunch', 13 * 60),
        loose('cathedral', TimeOfDay.AFTERNOON),
      ]),
    ).toEqual(['castle 9-10.5', 'lunch 13-14', 'cathedral 14.25-15.25']);
  });

  it('flags a loose plan that runs into a pinned one', () => {
    expect(
      times([
        loose('castle', TimeOfDay.MORNING, 180),
        loose('museum', TimeOfDay.MORNING, 120),
        pinned('lunch', 13 * 60),
      ]),
    ).toEqual(['castle 9-12', 'museum 12.25-14.25', 'lunch 13-14 xmuseum']);
  });

  it('holds loose plans back when running late, leaving pins alone', () => {
    expect(
      times(
        [
          loose('gallery', TimeOfDay.MORNING),
          pinned('lunch', 12 * 60 + 30),
          loose('walk', TimeOfDay.AFTERNOON),
        ],
        11 * 60,
      ),
    ).toEqual(['gallery 11-12', 'lunch 12.5-13.5', 'walk 13.75-14.75']);
  });

  it('gives skipped plans no time', () => {
    expect(
      times([
        loose('castle', TimeOfDay.MORNING),
        { ...loose('coffee', TimeOfDay.MORNING), active: false, start: 600 },
        loose('market', TimeOfDay.MORNING),
      ]),
    ).toEqual(['castle 9-10', 'coffee 10-11', 'market 10.25-11.25']);
  });

  it('moves a pinned plan into the part of the day its time falls in', () => {
    const [placed] = reflowDay([
      { ...pinned('dinner', 19 * 60), timeOfDay: TimeOfDay.MORNING },
    ]);

    expect(placed.timeOfDay).toBe(TimeOfDay.EVENING);
  });

  it('knows the parts of the day', () => {
    expect(slotOf(8 * 60)).toBe(TimeOfDay.MORNING);
    expect(slotOf(12 * 60)).toBe(TimeOfDay.AFTERNOON);
    expect(slotOf(17 * 60 + 30)).toBe(TimeOfDay.EVENING);
    expect(slotOf(22 * 60)).toBe(TimeOfDay.NIGHT);
  });

  it('keeps a loose plan at its time unless something runs into it', () => {
    expect(
      times([
        { ...loose('castle', TimeOfDay.MORNING, 60), anchor: 9 * 60 },
        { ...loose('market', TimeOfDay.AFTERNOON), anchor: 15 * 60 },
        { ...loose('walk', TimeOfDay.AFTERNOON, 90), anchor: 16 * 60 },
      ]),
    ).toEqual(['castle 9-10', 'market 15-16', 'walk 16.25-17.75']);
  });

  it('releases anchors only in the parts of the day that were reordered', () => {
    const before = [
      { id: 'castle', timeOfDay: TimeOfDay.MORNING },
      { id: 'coffee', timeOfDay: TimeOfDay.MORNING },
      { id: 'market', timeOfDay: TimeOfDay.AFTERNOON },
    ];
    const after = releaseReordered(before, [
      { ...loose('coffee', TimeOfDay.MORNING), anchor: 600 },
      { ...loose('castle', TimeOfDay.MORNING), anchor: 540 },
      { ...loose('market', TimeOfDay.AFTERNOON), anchor: 900 },
    ]);

    expect(after.map((i) => i.anchor)).toEqual([null, null, 900]);
  });
});
