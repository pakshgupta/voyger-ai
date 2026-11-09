import { expect, test, type Page, type Route } from "@playwright/test";
import { addDays } from "date-fns";

import type {
  Group,
  GroupExpenses,
  InvitePreview,
  Poll,
} from "../features/group/types";

/**
 * A friend opens an invite link, joins, adds what they paid and votes. The
 * API is answered here (the real maths is tested in the API's group specs),
 * so this checks the screens and the requests they send.
 */

const ok = (data: unknown) => ({
  status: 200,
  contentType: "application/json",
  body: JSON.stringify({ success: true, message: "ok", data }),
});

const TRIP = "t1";
const ASHA = "a".repeat(24);
const RAVI = "b".repeat(24);
const start = addDays(new Date(), 20).toISOString();
const end = addDays(new Date(), 24).toISOString();

const group: Group = {
  trip: { id: TRIP, title: "Hills with friends", destination: "Mussoorie", startDate: start, endDate: end },
  role: "member",
  you: RAVI,
  members: [
    { id: ASHA, name: "Asha", role: "owner", you: false, upiId: "asha@okicici" },
    { id: RAVI, name: "Ravi", role: "member", you: true, upiId: null },
  ],
};

const preview: InvitePreview = {
  tripId: TRIP,
  title: group.trip.title,
  destination: "Mussoorie",
  startDate: start,
  endDate: end,
  invitedBy: "Asha",
  members: 1,
  alreadyIn: false,
};

async function mockApi(page: Page) {
  const sent: { method: string; path: string; body: unknown }[] = [];
  let ledger: GroupExpenses = {
    currency: "INR",
    you: RAVI,
    total: 6000,
    expenses: [
      {
        id: "e1",
        title: "Hostel, 3 nights",
        amount: 6000,
        category: "accommodation",
        date: start,
        paidBy: ASHA,
        splitBetween: [ASHA, RAVI],
        settledTo: null,
        mine: false,
      },
    ],
    balances: [
      { travelerId: ASHA, net: 3000, share: 3000, paid: 6000 },
      { travelerId: RAVI, net: -3000, share: 3000, paid: 0 },
    ],
    settleUp: [
      { from: RAVI, to: ASHA, amount: 3000, upiLink: "upi://pay?pa=asha%40okicici&am=3000.00&cu=INR" },
    ],
  };
  let polls: Poll[] = [
    {
      id: "p1",
      question: "Day trip on day 2?",
      closed: false,
      createdByYou: false,
      yourVote: null,
      options: [
        { id: "o1", label: "Kempty Falls", voters: [ASHA] },
        { id: "o2", label: "Dhanaulti", voters: [] },
      ],
    },
  ];

  await page.route("**/api/v1/**", async (route: Route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname.replace(/^\/api\/v1/, "");
    const method = request.method();
    if (method !== "GET") sent.push({ method, path, body: request.postDataJSON?.() as unknown });

    if (path === "/auth/me") return route.fulfill(ok({ id: "u2", email: "ravi@example.com", role: "user" }));
    if (path === "/profile/me") return route.fulfill(ok({ preferredName: "Ravi", currency: "INR", emergencyContacts: [], upiId: null }));
    if (path === "/invites/tok123") return route.fulfill(ok(preview));
    if (path === "/invites/tok123/accept") return route.fulfill(ok({ tripId: TRIP }));
    if (path === `/trips/${TRIP}/group`) return route.fulfill(ok(group));

    if (path === `/trips/${TRIP}/expenses` && method === "POST") {
      // Ravi paid ₹1,000 for dinner for both: he now owes ₹2,500.
      ledger = {
        ...ledger,
        total: 7000,
        expenses: [
          {
            id: "e2",
            title: "Dinner on Mall Road",
            amount: 1000,
            category: "food",
            date: end,
            paidBy: RAVI,
            splitBetween: [ASHA, RAVI],
            settledTo: null,
            mine: true,
          },
          ...ledger.expenses,
        ],
        balances: [
          { travelerId: ASHA, net: 2500, share: 3500, paid: 6000 },
          { travelerId: RAVI, net: -2500, share: 3500, paid: 1000 },
        ],
        settleUp: [{ ...ledger.settleUp[0]!, amount: 2500 }],
      };
      return route.fulfill(ok(ledger));
    }
    if (path === `/trips/${TRIP}/expenses`) return route.fulfill(ok(ledger));

    if (path === `/trips/${TRIP}/polls/p1/vote`) {
      polls = polls.map((p) => ({
        ...p,
        yourVote: "o2",
        options: p.options.map((o) => (o.id === "o2" ? { ...o, voters: [RAVI] } : o)),
      }));
      return route.fulfill(ok(polls));
    }
    if (path === `/trips/${TRIP}/polls`) return route.fulfill(ok(polls));

    return route.fulfill(ok([]));
  });

  return sent;
}

test("joins a friend's trip from the invite link, adds an expense and votes", async ({ page }) => {
  const sent = await mockApi(page);

  await page.goto("/join?t=tok123");
  await expect(page.getByText("Asha invited you")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Hills with friends" })).toBeVisible();
  await page.getByRole("button", { name: "Join the trip" }).click();

  // Lands on the group page.
  await expect(page).toHaveURL(/\/group\?id=t1/);
  const money = page.getByRole("region", { name: "Shared costs" });
  await expect(money.getByText("You owe")).toBeVisible();
  await expect(money.getByRole("link", { name: "Pay with UPI" })).toHaveAttribute("href", /^upi:\/\/pay\?pa=asha%40okicici/);

  await money.getByRole("button", { name: "Add an expense" }).click();
  await money.getByLabel("What for").fill("Dinner on Mall Road");
  await money.getByLabel("Amount (INR)").fill("1000");
  await money.getByRole("button", { name: "Add expense" }).click();

  await expect(money.getByText("Dinner on Mall Road")).toBeVisible();
  await expect(money.getByText("₹2,500").first()).toBeVisible();

  const polls = page.getByRole("region", { name: "Decide together" });
  await polls.getByRole("button", { name: /Dhanaulti/ }).click();
  await expect(polls.getByRole("button", { name: /Dhanaulti/ })).toHaveAttribute("aria-pressed", "true");

  // Members see who's going but can't invite or remove others.
  const people = page.getByRole("region", { name: /Who's going/ });
  await expect(people.getByText("Asha")).toBeVisible();
  await expect(people.getByRole("button", { name: "Leave" })).toBeVisible();
  await expect(page.getByRole("button", { name: /invite link/i })).toHaveCount(0);

  await page.screenshot({ path: "test-results/group-page.png", fullPage: true });

  expect(sent).toEqual([
    { method: "POST", path: "/invites/tok123/accept", body: null },
    {
      method: "POST",
      path: `/trips/${TRIP}/expenses`,
      body: { title: "Dinner on Mall Road", amount: 1000, paidBy: RAVI, category: "food" },
    },
    { method: "POST", path: `/trips/${TRIP}/polls/p1/vote`, body: { optionId: "o2" } },
  ]);
});

test("follows a joined trip on Today without changing the friend's plan", async ({ page }) => {
  await mockApi(page);
  const date = new Date().toISOString().slice(0, 10);
  const activity = (id: string, title: string, start: string, end: string) => ({
    _id: id,
    title,
    description: null,
    category: "sightseeing",
    start,
    end,
    isCompleted: false,
    status: "planned",
    pinned: false,
  });

  await page.route("**/api/v1/today", (route) =>
    route.fulfill(
      ok({
        state: "traveling",
        access: "member",
        // UTC, so the page's clock and this date agree.
        timeZone: null,
        local: { date, time: "12:00" },
        trip: { _id: TRIP, title: group.trip.title, destination: "Mussoorie", startDate: date, endDate: date, totalDays: 3 },
        dayNumber: 2,
        daysUntil: 0,
        today: {
          _id: "d2",
          date,
          dayNumber: 2,
          title: "Mall Road and Landour",
          summary: null,
          activities: [
            activity("x1", "Walk Mall Road", "00:00", "23:00"),
            activity("x2", "Dinner at Landour", "23:30", "23:59"),
          ],
        },
        tomorrow: null,
        stay: null,
        weather: null,
        reminders: [],
      }),
    ),
  );

  await page.goto("/today");
  await expect(page.getByRole("heading", { name: "Mall Road and Landour" })).toBeVisible();
  await expect(page.getByText("You joined this trip")).toBeVisible();

  // Read-only: no ticking things off, skipping or rethinking the day.
  await expect(page.getByRole("button", { name: /Mark ".*" done/ })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Skip it" })).toHaveCount(0);
  await expect(page.getByText("Voyager will remind you")).toHaveCount(0);

  // Where you stand with the group, a tap from paying.
  const money = page.getByRole("region", { name: "Shared costs" });
  await expect(money.getByText("You owe")).toBeVisible();
  await expect(money.getByRole("link", { name: "Pay with UPI" })).toBeVisible();

  await page.screenshot({ path: "test-results/today-member.png", fullPage: true });
});
