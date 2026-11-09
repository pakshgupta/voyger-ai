import { expect, test } from "@playwright/test";

/**
 * Once an account's free AI requests are used, screens say so plainly
 * (not "something went wrong"), and the account menu shows the count.
 */

const ok = (data: unknown) => ({
  status: 200,
  contentType: "application/json",
  body: JSON.stringify({ success: true, message: "ok", data }),
});

test("says when the free AI requests are used up", async ({ page }) => {
  await page.route("**/api/v1/**", async (route) => {
    const path = new URL(route.request().url()).pathname.replace(/^\/api\/v1/, "");

    if (path === "/auth/me") return route.fulfill(ok({ id: "u1", email: "t@example.com", role: "user" }));
    if (path === "/profile/me") return route.fulfill(ok({ preferredName: "Asha", currency: "INR", emergencyContacts: [], upiId: null }));
    if (path === "/ai/usage") return route.fulfill(ok({ unlimited: false, limit: 3, used: 3, remaining: 0 }));
    if (path === "/discover") {
      return route.fulfill({
        status: 402,
        contentType: "application/json",
        body: JSON.stringify({
          success: false,
          statusCode: 402,
          error: { code: "AI_QUOTA_EXHAUSTED", message: "Used up", limit: 3 },
        }),
      });
    }
    return route.fulfill(ok([]));
  });

  await page.goto("/discover");
  await expect(page.getByText("You've used all your free AI requests")).toBeVisible();

  await page.getByRole("button", { name: "Account menu" }).click();
  await expect(page.getByText("No free AI requests left")).toBeVisible();
});
