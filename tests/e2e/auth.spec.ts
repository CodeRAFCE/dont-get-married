import { expect, test, type Page } from "@playwright/test";

/**
 * Server replies are simulated with `page.route` so every screen state can be
 * checked before the auth API exists. Nothing here ships in the app.
 */
async function reply(
  page: Page,
  path: string,
  status: number,
  body?: Record<string, unknown>,
) {
  await page.route(`**/api/auth/${path}`, (route) =>
    route.fulfill(
      body === undefined
        ? { status }
        : {
            status,
            contentType: "application/json",
            body: JSON.stringify(body),
          },
    ),
  );
}

const screens = [
  {
    path: "/login",
    title: "Log in · Make My Marriage",
    heading: "Welcome back.",
  },
  { path: "/register", heading: "Your beautiful beginning." },
  { path: "/forgot-password", heading: "Forgot your password?" },
  { path: "/reset-password", heading: "This link can't be used." },
];

test("serves each account screen without horizontal overflow", async ({
  page,
}) => {
  for (const { path, title, heading } of screens) {
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    if (title) await expect(page).toHaveTitle(title);
    await expect(
      page.getByRole("heading", { level: 1, name: heading }),
    ).toBeVisible();
    for (const width of [320, 390, 768, 1024, 1440, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBe(width);
    }
  }
});

test.describe("login", () => {
  test("validates on submit and focuses the first invalid field", async ({
    page,
  }) => {
    await page.goto("/login");
    const email = page.getByLabel("Email address");
    await page.getByRole("button", { name: "Log in" }).click();

    await expect(email).toBeFocused();
    await expect(email).toHaveAttribute("aria-invalid", "true");
    await expect(page.getByText("Enter your email address.")).toBeVisible();
    await expect(page.getByText("Enter your password.")).toBeVisible();

    await email.fill("priya@example");
    await expect(email).not.toHaveAttribute("aria-invalid", "true");
    await page.getByRole("button", { name: "Log in" }).click();
    await expect(
      page.getByText("Enter a valid email address, like name@example.com."),
    ).toBeVisible();
  });

  test("toggles password visibility", async ({ page }) => {
    await page.goto("/login");
    const password = page.getByLabel("Password", { exact: true });
    const toggle = page.getByRole("button", { name: "Show password" });
    await expect(password).toHaveAttribute("type", "password");
    await toggle.click();
    await expect(password).toHaveAttribute("type", "text");
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
  });

  test("clears the password after wrong credentials", async ({ page }) => {
    await reply(page, "login", 401, { error: { code: "INVALID_CREDENTIALS" } });
    await page.goto("/login");
    await page.getByLabel("Email address").fill("priya@example.com");
    const password = page.getByLabel("Password", { exact: true });
    await password.fill("wrong-password1");
    await page.getByRole("button", { name: "Log in" }).click();

    await expect(
      page.getByRole("alert").getByText("That email and password don't match"),
    ).toBeVisible();
    await expect(password).toHaveValue("");
  });

  test("sends an unverified account to the verify screen", async ({ page }) => {
    await reply(page, "login", 403, { error: { code: "EMAIL_NOT_VERIFIED" } });
    await reply(page, "verification-status", 200, {
      data: { verified: false, maskedEmail: "p•••a@example.com" },
    });
    await page.goto("/login");
    await page.getByLabel("Email address").fill("priya@example.com");
    await page.getByLabel("Password", { exact: true }).fill("secret123");
    await page.getByRole("button", { name: "Log in" }).click();

    await expect(page).toHaveURL(/\/verify-email$/);
    await expect(
      page.getByRole("heading", { level: 1, name: "Verify your email." }),
    ).toBeVisible();
  });

  test("shows a server error with a retry", async ({ page }) => {
    await reply(page, "login", 500);
    await page.goto("/login");
    await page.getByLabel("Email address").fill("priya@example.com");
    await page.getByLabel("Password", { exact: true }).fill("secret123");
    await page.getByRole("button", { name: "Log in" }).click();
    await expect(
      page.getByText("Something went wrong on our side"),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
  });

  test("explains a cancelled Google sign-in and tidies the URL", async ({
    page,
  }) => {
    await page.goto("/login?google=cancelled");
    await expect(page.getByText("Google sign-in was cancelled")).toBeVisible();
    await expect(page).toHaveURL(/\/login$/);
  });

  test("shows a failed Google start in this tab, not the popup", async ({
    page,
  }) => {
    // Use up the Google start limit so the real start route fails, without
    // ever reaching Google.
    for (let attempt = 0; attempt <= 30; attempt++) {
      await page.request.get("/api/auth/google/start?intent=register", {
        maxRedirects: 0,
      });
    }
    await page.goto("/register");
    const popupOpened = page.waitForEvent("popup");
    await page.getByRole("button", { name: "Continue with Google" }).click();
    const popup = await popupOpened;
    // The popup reports and closes at once, sometimes before this line runs.
    if (!popup.isClosed()) await popup.waitForEvent("close");
    await expect(
      page.getByText("We couldn't connect your Google account"),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Continue with Google" }),
    ).toBeEnabled();
  });

  test("explains a Google popup closed before finishing", async ({ page }) => {
    await page
      .context()
      .route("**/api/auth/google/start**", (route) =>
        route.fulfill({ contentType: "text/html", body: "<p>Google</p>" }),
      );
    await page.goto("/login");
    const popupOpened = page.waitForEvent("popup");
    await page.getByRole("button", { name: "Continue with Google" }).click();
    const popup = await popupOpened;
    await popup.close();
    await page.evaluate(() => window.dispatchEvent(new Event("focus")));
    await expect(page.getByText("Google sign-in was cancelled")).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Continue with Google" }),
    ).toBeEnabled();
  });
});

test.describe("register", () => {
  test("updates the password checklist live", async ({ page }) => {
    await page.goto("/register");
    const checklist = page.getByRole("list", { name: "Password requirements" });
    const items = checklist.getByRole("listitem");
    const password = page.getByLabel("Password", { exact: true });

    await expect(items).toHaveCount(3);
    await password.fill("abc");
    await expect(items.filter({ hasText: "A letter" })).toHaveAttribute(
      "data-state",
      "met",
    );
    await expect(items.filter({ hasText: "A number" })).toHaveAttribute(
      "data-state",
      "pending",
    );

    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page.getByLabel("Full name")).toBeFocused();
    await expect(page.getByText("Enter your full name.")).toBeVisible();
    await expect(
      page.getByText(
        "Use 8 to 64 characters, including a letter and a number.",
      ),
    ).toBeVisible();
    await expect(items.filter({ hasText: "A number" })).toHaveAttribute(
      "data-state",
      "unmet",
    );

    await password.fill("abcdefg1");
    for (const item of await items.all()) {
      await expect(item).toHaveAttribute("data-state", "met");
    }
  });

  async function fillValid(page: Page) {
    await page.getByLabel("Full name").fill("Priya Sharma");
    await page.getByLabel("Email address").fill("priya@example.com");
    await page.getByLabel("Password", { exact: true }).fill("wedding2027");
    await page.getByRole("button", { name: "Create account" }).click();
  }

  test("links to log in or reset for an existing account", async ({ page }) => {
    await reply(page, "register", 409, { error: { code: "ACCOUNT_CONFLICT" } });
    await page.goto("/register");
    await fillValid(page);
    await expect(
      page.getByRole("link", { name: "Log in instead" }),
    ).toHaveAttribute("href", "/login");
    await expect(
      page.getByRole("link", { name: "Reset password" }),
    ).toHaveAttribute("href", "/forgot-password");
  });

  test("sends the new account to the verify screen", async ({ page }) => {
    await reply(page, "register", 201, {
      data: { verificationEmail: "sent" },
    });
    await reply(page, "verification-status", 200, {
      data: { verified: false, maskedEmail: "p•••a@example.com" },
    });
    await page.goto("/register");
    await fillValid(page);
    await expect(page).toHaveURL(/\/verify-email$/);
    await expect(page.getByText("p•••a@example.com")).toBeVisible();
  });

  test("keeps the terms and privacy links", async ({ page }) => {
    await page.goto("/register");
    await expect(
      page.getByRole("link", { name: "Terms of Service" }),
    ).toHaveAttribute("href", "/terms");
    await expect(
      page.getByRole("link", { name: "Privacy Policy" }),
    ).toHaveAttribute("href", "/privacy");
  });
});

test.describe("forgot password", () => {
  test("sends a neutral confirmation with a resend cooldown", async ({
    page,
  }) => {
    await reply(page, "forgot-password", 202);
    await page.goto("/forgot-password");
    await page.getByRole("button", { name: "Send reset link" }).click();
    await expect(page.getByText("Enter your email address.")).toBeVisible();

    await page.getByLabel("Email address").fill("priya@example.com");
    await page.getByRole("button", { name: "Send reset link" }).click();
    await expect(
      page.getByRole("heading", { level: 1, name: "Check your inbox." }),
    ).toBeVisible();
    await expect(page.getByText("p•••a@example.com")).toBeVisible();
    await expect(
      page.getByRole("button", {
        name: /Resend link in 1:00|Resend link in 0:5\d/,
      }),
    ).toBeDisabled();

    await page.getByRole("button", { name: "Use a different email" }).click();
    await expect(page.getByLabel("Email address")).toBeFocused();
    await expect(page.getByLabel("Email address")).toHaveValue("");
  });
});

test.describe("reset password", () => {
  test("removes the token from the address bar and sets a new password", async ({
    page,
  }) => {
    await reply(page, "reset-password/check", 200, {
      data: { email: "priya@example.com" },
    });
    await reply(page, "reset-password", 204);
    await page.goto("/reset-password?token=abc123");

    await expect(
      page.getByRole("heading", { level: 1, name: "Choose a new password." }),
    ).toBeVisible();
    await expect(page).toHaveURL(/\/reset-password$/);
    await expect(page.getByText("p•••a@example.com")).toBeVisible();

    const next = page.getByLabel("New password", { exact: true });
    const confirm = page.getByLabel("Confirm new password");
    await next.fill("wedding2027");
    await confirm.fill("wedding2028");
    await page.getByRole("button", { name: "Update password" }).click();
    await expect(page.getByText("These passwords don't match.")).toBeVisible();
    await expect(confirm).toBeFocused();

    await confirm.fill("wedding2027");
    await expect(page.getByText("Passwords match")).toBeVisible();
    await page.getByRole("button", { name: "Update password" }).click();
    await expect(
      page.getByRole("heading", { level: 1, name: "Password updated." }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Log in", exact: true }),
    ).toHaveAttribute("href", "/login");
  });

  test("explains an expired link", async ({ page }) => {
    await reply(page, "reset-password/check", 410, {
      error: { code: "TOKEN_EXPIRED" },
    });
    await page.goto("/reset-password?token=old");
    await expect(
      page.getByRole("heading", { level: 1, name: "This link has expired." }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Send a new link" }),
    ).toHaveAttribute("href", "/forgot-password");
  });

  test("explains a used or unknown link", async ({ page }) => {
    await reply(page, "reset-password/check", 404);
    await page.goto("/reset-password?token=used");
    await expect(
      page.getByRole("heading", { level: 1, name: "This link can't be used." }),
    ).toBeVisible();
  });
});

test.describe("verify email", () => {
  const heading = (page: Page, name: string) =>
    page.getByRole("heading", { level: 1, name });

  test("opens a link once and removes the token from the address bar", async ({
    page,
  }) => {
    let calls = 0;
    await page.route("**/api/auth/verify-email", (route) => {
      calls += 1;
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          data: { status: "verified", maskedEmail: "p•••a@example.com" },
        }),
      });
    });
    await page.goto("/verify-email?token=abc");
    await expect(heading(page, "Email verified.")).toBeVisible();
    await expect(page.getByText("p•••a@example.com")).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Set up your wedding" }),
    ).toHaveAttribute("href", "/onboarding");
    expect(new URL(page.url()).searchParams.has("token")).toBe(false);
    expect(calls).toBe(1);
  });

  for (const { status, body, title } of [
    {
      status: 200,
      body: { data: { status: "alreadyVerified" } },
      title: "Already verified.",
    },
    {
      status: 404,
      body: { error: { code: "TOKEN_INVALID" } },
      title: "This link can't be used.",
    },
    { status: 500, body: undefined, title: "We couldn't check your link." },
  ]) {
    test(`shows "${title}"`, async ({ page }) => {
      await reply(page, "verify-email", status, body);
      await page.goto("/verify-email?token=abc");
      await expect(heading(page, title)).toBeVisible();
    });
  }

  test("sends a fresh link from an expired one", async ({ page }) => {
    await reply(page, "verify-email", 410, {
      error: {
        code: "TOKEN_EXPIRED",
        details: { maskedEmail: "p•••a@example.com" },
      },
    });
    let sent: unknown;
    await page.route("**/api/auth/resend-verification", (route) => {
      sent = route.request().postDataJSON();
      return route.fulfill({ status: 202 });
    });
    await page.goto("/verify-email?token=old");
    await expect(heading(page, "This link has expired.")).toBeVisible();
    await expect(page.getByText("p•••a@example.com")).toBeVisible();

    await page.getByRole("button", { name: "Send a new link" }).click();
    await expect(heading(page, "Verify your email.")).toBeVisible();
    await expect(page.getByText("A new link is on its way")).toBeVisible();
    await expect(
      page.getByRole("button", { name: /Resend link in 0:5\d/ }),
    ).toBeDisabled();
    expect(sent).toEqual({ token: "old" });
  });

  test("waits for the new account, checks status and resends", async ({
    page,
  }) => {
    let verified = false;
    await page.route("**/api/auth/verification-status", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          data: { verified, maskedEmail: "p•••a@example.com" },
        }),
      }),
    );
    await reply(page, "resend-verification", 429, {
      error: { code: "RATE_LIMITED" },
    });
    await page.goto("/verify-email");
    await expect(heading(page, "Verify your email.")).toBeVisible();
    await expect(page.getByText("p•••a@example.com")).toBeVisible();

    await page.getByRole("button", { name: "I've verified my email" }).click();
    await expect(
      page.getByText("We haven't seen your confirmation yet"),
    ).toBeVisible();

    await page.getByRole("button", { name: "Resend link" }).click();
    await expect(page.getByText("Too many requests")).toBeVisible();

    for (const width of [320, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBe(width);
    }

    verified = true;
    await page.getByRole("button", { name: "I've verified my email" }).click();
    await expect(heading(page, "Email verified.")).toBeVisible();
  });

  test("sends visitors with no account waiting to log in", async ({ page }) => {
    await reply(page, "verification-status", 401, {
      error: { code: "UNAUTHENTICATED" },
    });
    await page.goto("/verify-email");
    await expect(page).toHaveURL(/\/login$/);
  });
});
