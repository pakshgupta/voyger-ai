import { expect, test, type Page, type Route } from "@playwright/test";
import { addDays, format } from "date-fns";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import type { PlanRun } from "../features/planner/types";

const fixture = (name: string) =>
  JSON.parse(
    readFileSync(fileURLToPath(new URL(`./fixtures/${name}`, import.meta.url)), "utf8"),
  ) as PlanRun & Required<Pick<PlanRun, "travelStep" | "stayStep">>;

const travelStep = fixture("travel-step.json");
const stayStep = fixture("stay-step.json");

/**
 * The guided planner end to end in a real browser: form, how to get there,
 * where to stay, review, save. The API is answered here with real responses
 * captured from a Mumbai to Mussoorie run, so this needs no keys, database
 * or model, and catches the UI breaking (or a step being skipped).
 */

const RUN_ID = travelStep.runId;

const ok = (data: unknown) => ({
  status: 200,
  contentType: "application/json",
  body: JSON.stringify({ success: true, message: "ok", data }),
});

const plan = {
  tripTitle: "Hills on a budget",
  destination: "Mussoorie",
  summary: "Mall Road, Landour and the falls, by train and on foot.",
  stay: { name: stayStep.stayStep.choices[0]!.name, reason: "Central and fits.", estimatedNightly: null },
  itinerary: [1, 2, 3, 4].map((day) => ({
    day,
    title: `Day ${day}`,
    summary: "A gentle day.",
    activities: ["09:00", "13:00", "19:00"].map((time, i) => ({
      time,
      title: `Place ${day}.${i}`,
      description: "Worth the walk.",
      estimatedCost: 300,
    })),
  })),
  estimatedBudget: null,
  travelTips: ["Carry a light jacket."],
  packingHighlights: ["Walking shoes"],
};

type Phase = "travel" | "stay" | "review" | "saved";

/** Answers the API like the server would, one step at a time. */
async function mockApi(page: Page) {
  let phase: Phase = "travel";
  const answers: { path: string; body: unknown }[] = [];

  const view = () => {
    if (phase === "travel") return travelStep;
    if (phase === "stay") return stayStep;
    if (phase === "review") {
      return {
        ...stayStep,
        status: "awaiting_approval",
        stage: "review",
        stayStep: undefined,
        plan,
        generations: 1,
        stayId: null,
      };
    }
    return {
      ...stayStep,
      status: "saved",
      stayStep: undefined,
      plan,
      result: { tripId: "t1", stayId: "s1", status: "planned", totalDays: 4, totalActivities: 12 },
    };
  };
  const drafting = () => ({ ...view(), status: "drafting", stage: "drafting" });

  await page.route("**/api/v1/**", async (route: Route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname.replace(/^\/api\/v1/, "");
    const body = request.postDataJSON?.() as unknown;

    if (path === "/auth/me") return route.fulfill(ok({ id: "u1", email: "t@example.com", role: "user" }));
    if (path === "/profile/me") return route.fulfill(ok({ preferredName: "Asha", homeCity: null, currency: "INR", emergencyContacts: [] }));
    if (path === "/currencies") return route.fulfill(ok([{ code: "INR", name: "Indian Rupee", symbol: "₹" }]));
    if (path.startsWith("/places/suggest")) return route.fulfill(ok([]));

    if (request.method() === "POST") {
      answers.push({ path, body });
      if (path === "/planner/runs") return route.fulfill(ok({ ...travelStep, status: "drafting", stage: "finding_options" }));
      if (path.endsWith("/travel")) {
        phase = "stay";
        return route.fulfill(ok(drafting()));
      }
      if (path.endsWith("/stay")) {
        phase = "review";
        return route.fulfill(ok(drafting()));
      }
      if (path.endsWith("/decision")) {
        phase = "saved";
        return route.fulfill(ok(view()));
      }
    }

    if (path === `/planner/runs/${RUN_ID}`) return route.fulfill(ok(view()));

    return route.fulfill(ok([]));
  });

  return answers;
}

test("plans a trip step by step, within the budget, and saves it", async ({ page }) => {
  const answers = await mockApi(page);
  const start = addDays(new Date(), 30);

  await page.goto("/plan");

  // The form.
  await page.getByLabel("Where would you like to go?").fill("Mussoorie");
  await page.getByLabel("Starting from").fill("Mumbai");
  await page.getByRole("button", { name: /Fine-tune/ }).click();
  await page.getByRole("radio", { name: "Flight" }).check({ force: true });
  await page.getByLabel("From", { exact: true }).fill(format(start, "yyyy-MM-dd"));
  await page.getByLabel("To", { exact: true }).fill(format(addDays(start, 3), "yyyy-MM-dd"));
  await page.getByRole("textbox", { name: /^Budget/ }).fill("30000");
  await page.getByRole("button", { name: "Plan my trip" }).click();

  // Step 1: the train fits; the flight doesn't and can't be chosen.
  await expect(page.getByRole("heading", { name: "How will you get there?" })).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText("Mussoorie has no airport or railway station")).toBeVisible();
  await expect(page.getByRole("button", { name: /Fly to Dehradun/ })).toBeDisabled();
  await page.getByRole("button", { name: /Continue: Overnight train/ }).click();

  // Step 2: where to stay, with what each stay leaves for the days.
  await expect(page.getByRole("heading", { name: "Where would you like to stay?" })).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText(/Leaves ₹/).first()).toBeVisible();
  await page.getByRole("button", { name: /Let Voyager choose/ }).click();
  await page.getByRole("button", { name: "Plan my days" }).click();

  // Review, then save.
  await expect(page.getByRole("heading", { name: plan.tripTitle })).toBeVisible({ timeout: 15_000 });
  await page.getByRole("button", { name: "Save this trip" }).click();
  await expect(page.getByRole("heading", { name: "Your trip is saved" })).toBeVisible();

  // What the server was told, step by step.
  expect(answers.map((a) => a.path)).toEqual([
    "/planner/runs",
    `/planner/runs/${RUN_ID}/travel`,
    `/planner/runs/${RUN_ID}/stay`,
    `/planner/runs/${RUN_ID}/decision`,
  ]);
  expect(answers[1]!.body).toEqual({ proceed: true, travelId: travelStep.travelStep.suggestedId });
  expect(answers[2]!.body).toEqual({ proceed: true, hotelId: null });
  expect(answers[3]!.body).toEqual({ approved: true });
});
