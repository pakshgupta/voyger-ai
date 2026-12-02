import { expect, test } from "@playwright/test";

/**
 * Before signing up: the landing page's trip starter opens a first look at
 * the trip (no AI), which leads into planning with the answers kept. The
 * preview response is a real one, captured from the API for Delhi to
 * Mussoorie.
 */

const preview = {
  from: "Delhi",
  to: "Mussoorie",
  days: 4,
  travelers: 2,
  straightKm: 220,
  domestic: true,
  arrival:
    "Mussoorie has no airport or station of its own: Dehradun station is 16 km away, and the nearest airport is Dehradun (DED), 30 km.",
  ways: [
    {
      mode: "train",
      title: "By train",
      detail: "Nearest station: Dehradun, 16 km from Mussoorie. 3AC, or sleeper from ₹195.",
      fare: { low: 520, high: 650, basis: "the Indian Railways fare table" },
      hours: 6,
    },
    {
      mode: "road",
      title: "Bus or your own car",
      detail: "From state buses to private AC sleepers. Fuel for your own car is worked out when you plan.",
      fare: { low: 340, high: 720, basis: "typical bus fares by road distance" },
      hours: 7,
    },
  ],
  budget: {
    amount: 20000,
    verdict: "workable",
    perPersonDay: 2175,
    note: "After travel, about ₹2,175 per person a day for the stay, food and sights.",
  },
  budgetNote: null,
  emergency: { country: "India", number: "112", label: "All emergencies", known: true },
};

test("the trip starter opens a first look that leads into planning", async ({ page }) => {
  const asked: URLSearchParams[] = [];
  await page.route("**/api/v1/**", (route) => {
    const url = new URL(route.request().url());
    if (url.pathname.endsWith("/preview")) {
      asked.push(url.searchParams);
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ success: true, message: "ok", data: preview }),
      });
    }
    return route.fulfill({ status: 401, body: "{}" });
  });

  await page.goto("/");
  await page.getByLabel("Where to?").fill("Mussoorie");
  await page.getByLabel("From").fill("Delhi");
  await page.getByRole("button", { name: "₹20k" }).click();
  await page.getByRole("button", { name: "4", exact: true }).click();
  await page.getByRole("button", { name: "Show me what fits" }).click();

  await expect(page.getByRole("heading", { name: "Delhi → Mussoorie" })).toBeVisible();
  await expect(page.getByText("Dehradun station is 16 km away")).toBeVisible();
  await expect(page.getByText("₹520–₹650")).toBeVisible();
  await expect(page.getByText("Looks workable")).toBeVisible();
  await expect(page.getByText("112: all emergencies in India")).toBeVisible();
  // A first look, not a bill: no grand total anywhere.
  await expect(page.getByText(/total/i)).toHaveCount(0);

  expect(asked[0]!.get("to")).toBe("Mussoorie");
  expect(asked[0]!.get("budget")).toBe("20000");

  const cta = page.getByRole("link", { name: /Plan this trip with Voyager/ });
  const next = new URL(`http://x${await cta.getAttribute("href")}`).searchParams.get("next")!;
  expect(next).toContain("/plan?");
  expect(next).toContain("destination=Mussoorie");
  expect(next).toContain("origin=Delhi");
  expect(next).toContain("budget=20000");
  expect(next).toContain("days=4");
});
