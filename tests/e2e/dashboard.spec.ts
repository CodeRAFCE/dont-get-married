import { expect, test } from "@playwright/test";
import account from "./support/e2e-account.json";

/**
 * The dashboard reads the organizer's wedding on the server, which arrives
 * with the WED backend. Until then these cover who reaches it and where
 * everyone else is sent.
 */

test("sends signed-out visitors to log in and back", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page).toHaveURL(
    /\/login\?notice=login-required&next=%2Fdashboard$/,
  );
});

test("sends an organizer without a wedding to onboarding", async ({
  page,
  baseURL,
}) => {
  const login = await page.request.post("/api/auth/login", {
    data: { email: account.email, password: account.password },
    headers: { Origin: baseURL ?? "" },
  });
  expect(login.ok()).toBe(true);
  await page.route("**/api/account/organizer-invitations", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: '{"data":[]}',
    }),
  );

  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/onboarding$/);
  await expect(
    page.getByRole("heading", { level: 1, name: "Your beautiful beginning." }),
  ).toBeVisible();
});
