import { expect, test, type Locator, type Page } from "@playwright/test";
import { formatLongDate, todayInTimeZone } from "../../src/lib/dates";
import { DEFAULT_TIMEZONE } from "../../src/features/wedding/constants";
import inviteAccounts from "./support/e2e-invite-accounts.json";

/**
 * The real invite → accept flow, through the UI and real endpoints only: no
 * `page.route` interception. The e2e server seeds both accounts on a replica
 * set (accepting uses a transaction) with email switched off, so the partner
 * invitation is saved with a failed email.
 */

const { admin, invitee } = inviteAccounts;
const DAYS_AHEAD = 60;
// The longest name the form allows, with no space to break at, so every screen
// that shows the couple must wrap it inside its card.
const PARTNER_TWO = `Kabir${"r".repeat(75)}`;
const COUPLE = `Ananya & ${PARTNER_TWO}`;

// The countdown is counted in the wedding's time zone; run the browser there
// too so the date typed in and the days shown always agree.
test.use({ timezoneId: DEFAULT_TIMEZONE });

/** `YYYY-MM-DD`, `days` after an ISO calendar date. */
function isoDaysAfter(iso: string, days: number) {
  const date = new Date(`${iso}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** The text wraps inside its own box instead of running past it. */
async function expectNoOverflow(locator: Locator) {
  await expect(locator).toBeVisible();
  const overflow = await locator.evaluate(
    (element) => element.scrollWidth - element.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
}

async function signIn(
  page: Page,
  baseURL: string | undefined,
  account: { email: string; password: string },
) {
  const response = await page.request.post("/api/auth/login", {
    data: { email: account.email, password: account.password },
    headers: { Origin: baseURL ?? "" },
  });
  expect(response.ok()).toBe(true);
}

test("an admin invites their partner, who accepts and reaches the dashboard", async ({
  page,
  baseURL,
}) => {
  const weddingDate = isoDaysAfter(
    todayInTimeZone(DEFAULT_TIMEZONE),
    DAYS_AHEAD,
  );

  // Admin creates the wedding.
  await signIn(page, baseURL, admin);
  await page.goto("/onboarding");
  await page.getByLabel("Partner one").fill("Ananya");
  await page.getByLabel("Partner two").fill(PARTNER_TWO);
  await page.getByLabel("Main wedding date").fill(weddingDate);
  await page.getByLabel("Location").fill("Udaipur");
  await page.getByRole("button", { name: "Create wedding" }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Make it yours." }),
  ).toBeVisible();

  // Step 2: covers are unavailable, so skip to the partner invitation.
  await page.getByRole("button", { name: "Skip for now" }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Better together." }),
  ).toBeVisible();

  // Step 3: email is off, so the invitation is saved but the email fails.
  await page.getByLabel("Partner's email").fill(invitee.email);
  await page.getByRole("button", { name: "Send invitation" }).click();
  await expect(
    page
      .getByRole("alert")
      .filter({ hasText: "We couldn’t email the invitation" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Skip for now" }).click();

  // Step 4: no family invitations.
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Bring your loved ones closer.",
    }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Skip for now" }).click();
  await expect(page.getByText("Your wedding space is ready")).toBeVisible();
  await expect(page.getByText("Partner not invited yet")).toBeVisible();
  await expectNoOverflow(page.getByRole("heading", { level: 1 }));

  // The invitee finds the invitation from their own wedding setup.
  await signIn(page, baseURL, invitee);
  await page.goto("/onboarding");
  const hint = page.getByRole("complementary", {
    name: "Pending wedding invitation",
  });
  await expect(hint).toContainText(`You're invited to ${COUPLE}'s wedding`);
  await expectNoOverflow(hint.locator("b"));
  await expect(hint).toContainText(
    `${admin.fullName} invited you as an admin.`,
  );
  await hint.getByRole("link", { name: "View invitation" }).click();

  // They review it and accept with the button.
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "You're invited to help plan.",
    }),
  ).toBeVisible();
  await expect(
    page.getByText(`${formatLongDate(weddingDate)} · Udaipur`),
  ).toBeVisible();
  await expectNoOverflow(page.getByText(COUPLE, { exact: true }));
  await page.getByRole("button", { name: "Accept invitation" }).click();
  const success = page.getByRole("status").filter({
    hasText: `You've joined ${COUPLE}'s wedding as an admin.`,
  });
  await expect(success).toBeVisible();

  // The success link leads to the wedding's dashboard.
  await page.getByRole("link", { name: "Go to the dashboard" }).click();
  await expect(page).toHaveURL("/dashboard");
  await expect(
    page.getByRole("heading", { level: 2, name: COUPLE }),
  ).toBeVisible();
  // The number and "days to go" are separate spans with no space between.
  await expect(page.getByText(`${DAYS_AHEAD}days to go`)).toBeVisible();

  // Wedding setup is closed to them now that they belong to a wedding.
  await page.goto("/onboarding");
  await expect(page).toHaveURL("/dashboard");
});
