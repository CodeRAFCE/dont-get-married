import { expect, test, type Page, type Route } from "@playwright/test";
import account from "./support/e2e-account.json";

/**
 * Sign-in is real (the e2e server seeds one organizer without a wedding).
 * The invitation list, preview and accept replies are simulated with
 * `page.route` in the shapes the real APIs return (covered by the
 * organizer-invitation integration tests), so every state can be reached.
 */

const LIST = "**/api/account/organizer-invitations";
const PREVIEW = "**/api/organizer-invitations/preview";
const ACCEPT = "**/api/organizer-invitations/accept";

const ANANYA = {
  id: "inv-ak",
  role: "manager",
  expiresAt: "2030-01-01T00:00:00.000Z",
  wedding: { coupleLabel: "Ananya & Kabir" },
  invitedBy: { fullName: "Ananya Sharma" },
};
const MEERA = {
  id: "inv-md",
  role: "admin",
  expiresAt: "2030-01-01T00:00:00.000Z",
  wedding: { coupleLabel: "Meera & Dev" },
  invitedBy: { fullName: "Dev Khanna" },
};

function json(route: Route, status: number, body?: unknown) {
  return route.fulfill({
    status,
    contentType: "application/json",
    body: body === undefined ? "" : JSON.stringify(body),
  });
}

async function mockList(page: Page, invitations: unknown[]) {
  await page.route(LIST, (route) => json(route, 200, { data: invitations }));
}

function heading(page: Page, name: string) {
  return page.getByRole("heading", { level: 1, name });
}

test("sends signed-out visitors to log in, keeping the email link", async ({
  page,
}) => {
  await page.goto("/join-wedding?entry=email&token=abc");
  await expect(page).toHaveURL(
    /\/login\?notice=login-required&next=%2Fjoin-wedding%3Fentry%3Demail%26token%3Dabc$/,
  );
});

test.describe("signed in", () => {
  test.beforeEach(async ({ page, baseURL }) => {
    const response = await page.request.post("/api/auth/login", {
      data: { email: account.email, password: account.password },
      headers: { Origin: baseURL ?? "" },
    });
    expect(response.ok()).toBe(true);
  });

  test("waits for an invitation with the real email", async ({ page }) => {
    await mockList(page, []);
    await page.goto("/join-wedding");
    await expect(page).toHaveTitle("Join a wedding · Make My Marriage");
    await expect(heading(page, "Waiting for an invitation.")).toBeVisible();
    await expect(page.getByText(account.email).first()).toBeVisible();
    await expect(page.getByText("checked just now")).toHaveCount(0);
    await expect(
      page.getByRole("link", { name: "Back to wedding setup" }),
    ).toHaveAttribute("href", "/onboarding");

    await page.getByRole("button", { name: "Check for invitations" }).click();
    await expect(
      page.getByText("No invitations yet · checked just now"),
    ).toBeVisible();
  });

  test("says when checking fails, then finds an invitation", async ({
    page,
  }) => {
    let fail = true;
    await page.route(LIST, (route) =>
      fail
        ? route.abort("internetdisconnected")
        : json(route, 200, { data: [ANANYA] }),
    );
    await page.goto("/join-wedding");
    await expect(page.getByText("We couldn't check right now")).toBeVisible();

    fail = false;
    await page.getByRole("button", { name: "Check for invitations" }).click();
    await expect(heading(page, "You've been invited.")).toBeVisible();
    await expect(page.getByText("You have 1 invitation")).toBeVisible();
  });

  test("opens an invitation from the list and retries a failed accept", async ({
    page,
  }) => {
    await mockList(page, [ANANYA, MEERA]);
    let attempts = 0;
    await page.route(ACCEPT, (route) => {
      expect(route.request().postDataJSON()).toEqual({
        inviteId: "inv-ak",
        confirm: true,
      });
      attempts += 1;
      return attempts === 1
        ? json(route, 500, {})
        : json(route, 200, {
            data: { membership: { role: "manager" }, nextPath: "/dashboard" },
          });
    });
    await page.goto("/join-wedding");
    await expect(heading(page, "You have 2 invitations.")).toBeVisible();

    await page
      .getByRole("button", {
        name: "View invitation to Ananya & Kabir's wedding",
      })
      .click();
    await expect(heading(page, "You're invited to help plan.")).toBeVisible();
    await page.getByRole("button", { name: "All invitations" }).click();
    await expect(heading(page, "You have 2 invitations.")).toBeVisible();

    await page
      .getByRole("button", {
        name: "View invitation to Ananya & Kabir's wedding",
      })
      .click();
    await page.getByRole("button", { name: "Accept invitation" }).click();
    await expect(
      page.getByText("We couldn't accept the invitation"),
    ).toBeVisible();
    await expect(heading(page, "You're invited to help plan.")).toBeVisible();

    await page.getByRole("button", { name: "Accept invitation" }).click();
    await expect(heading(page, "Welcome to the family.")).toBeVisible();
    await expect(
      page.getByText("You've joined Ananya & Kabir's wedding as a manager."),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Go to the dashboard" }),
    ).toHaveAttribute("href", "/dashboard");
    expect(attempts, "accept is called once per click, with the inbox id").toBe(
      2,
    );
  });

  test("opens the invitation picked in onboarding", async ({ page }) => {
    await mockList(page, [ANANYA, MEERA]);
    await page.goto("/join-wedding?invite=inv-md");
    await expect(page.getByText("Meera & Dev")).toBeVisible();
    await expect(heading(page, "You're invited to help plan.")).toBeVisible();
  });

  test("previews an email link and explains an expired invitation", async ({
    page,
  }) => {
    await mockList(page, []);
    await page.route(PREVIEW, (route) => {
      expect(route.request().postDataJSON()).toEqual({ token: "old" });
      return json(route, 410, { error: { code: "INVITATION_EXPIRED" } });
    });
    await page.goto("/join-wedding?entry=email&token=old");
    await expect(heading(page, "This invitation has expired")).toBeVisible();

    await page
      .getByRole("button", { name: "Check for other invitations" })
      .click();
    await expect(
      page.getByText("No invitations yet · checked just now"),
    ).toBeVisible();
  });

  test("names both emails when the link is for someone else", async ({
    page,
  }) => {
    await mockList(page, []);
    await page.route(PREVIEW, (route) =>
      json(route, 403, {
        error: {
          code: "INVITATION_EMAIL_MISMATCH",
          details: { invitedEmailHint: "r•••a@gmail.com" },
        },
      }),
    );
    await page.goto("/join-wedding?entry=email&token=t1");
    await expect(
      page.getByText(
        `It was sent to r•••a@gmail.com, but you're signed in as ${account.email}.`,
        { exact: false },
      ),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Log in with the invited email" }),
    ).toBeVisible();
  });

  test("explains a link to a wedding the account already joined", async ({
    page,
  }) => {
    await mockList(page, []);
    await page.route(PREVIEW, (route) =>
      json(route, 200, {
        data: { eligibility: "alreadyJoined", invitation: ANANYA },
      }),
    );
    await page.goto("/join-wedding?entry=email&token=used");
    await expect(
      heading(page, "You're already part of this wedding"),
    ).toBeVisible();
    await expect(
      page.getByText("You joined Ananya & Kabir's wedding earlier", {
        exact: false,
      }),
    ).toBeVisible();
  });

  test("signs out with a POST", async ({ page }) => {
    await mockList(page, []);
    await page.goto("/join-wedding");
    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page).toHaveURL(/\/login\?notice=signed-out$/);
  });
});
