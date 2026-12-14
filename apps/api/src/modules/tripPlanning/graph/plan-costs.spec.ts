import type { PlannerResponse } from 'src/modules/ai/agents/planner/planner.schema';
import { clearDoubleCounts } from './plan-costs';

const act = (time: string, title: string, estimatedCost: number | null) => ({
  time,
  title,
  description: '',
  estimatedCost,
  venueId: null,
});

// The live Mumbai to Mussoorie draft that counted the fare and the stay twice.
const plan: PlannerResponse = {
  tripTitle: 'Hills',
  destination: 'Mussoorie',
  summary: '',
  stay: { name: 'The Hosteller', reason: '', estimatedNightly: null },
  itinerary: [
    {
      day: 1,
      title: 'Arrive',
      summary: '',
      activities: [
        act('06:30', 'Train Arrival at Dehradun Railway Station', 8500),
        act('08:00', 'Check-in at The Hosteller Mussoorie', 6210),
        act('11:30', 'Cab to Kempty Falls from Mussoorie', 1200),
        act('19:00', 'Dinner at BabaGz', 500),
      ],
    },
    {
      day: 2,
      title: 'Hills',
      summary: '',
      activities: [act('09:00', 'Cab to Dehradun for the zoo', 1500)],
    },
    {
      day: 3,
      title: 'Leave',
      summary: '',
      activities: [
        act('10:00', 'Check-out', 0),
        act('11:00', 'Cab Ride to Dehradun Railway Station', 500),
        act('14:30', 'Train Departure from Dehradun', 8500),
      ],
    },
  ],
  estimatedBudget: null,
  travelTips: [],
  packingHighlights: [],
};

const travel = {
  legs: [
    {
      mode: 'train' as const,
      from: 'Mumbai',
      to: 'Dehradun (DDN)',
      hubCode: 'DDN',
      hours: 26,
    },
    { mode: 'cab' as const, from: 'Dehradun', to: 'Mussoorie', hours: 1.5 },
  ],
};

const costs = (p: PlannerResponse) =>
  p.itinerary.map((d) => d.activities.map((a) => a.estimatedCost));

describe('clearDoubleCounts', () => {
  it('clears the fare and the stay from activities, and keeps local trips', () => {
    expect(costs(clearDoubleCounts(plan, travel, 'Mussoorie'))).toEqual([
      [null, null, 1200, 500],
      // A day trip mid-stay is sightseeing, even towards a hub.
      [1500],
      [0, null, null],
    ]);
  });

  it('only clears check-in and check-out without a chosen way there', () => {
    expect(costs(clearDoubleCounts(plan, undefined, 'Mussoorie'))).toEqual([
      [8500, null, 1200, 500],
      [1500],
      [0, 500, 8500],
    ]);
  });
});
