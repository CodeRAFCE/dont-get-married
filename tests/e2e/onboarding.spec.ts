import { expect, test, type Page, type Route } from "@playwright/test";
import {
  COVER_UPLOADS_AVAILABLE,
  ORGANIZER_INVITATIONS_AVAILABLE,
} from "../../src/features/wedding/constants";
import account from "./support/e2e-account.json";

/**
 * Sign-in is real (the e2e server seeds one organizer). Wedding, invitation
 * and media replies are simulated with `page.route`, so every wizard state is
 * checked before those APIs exist. Nothing here ships in the app.
 */

const STORAGE_URL = "/__e2e/storage/cover";

function json(route: Route, status: number, body?: unknown) {
  return route.fulfill({
    status,
    contentType: "application/json",
    body: body === undefined ? "" : JSON.stringify(body),
  });
}

/** `YYYY-MM-DD`, `days` from today on this machine's clock. */
function dateFromToday(days: number) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

async function signIn(page: Page, baseURL: string | undefined) {
  const response = await page.request.post("/api/auth/login", {
    data: { email: account.email, password: account.password },
    headers: { Origin: baseURL ?? "" },
  });
  expect(response.ok()).toBe(true);
}

type Mocks = {
  invitations?: unknown[];
  /** Status for POST /api/wedding; `abort` simulates a dropped connection. */
  create?: number | "abort";
};

/** Default happy-path replies; tests override single routes as needed. */
async function mockApis(page: Page, mocks: Mocks = {}) {
  await page.route("**/api/account/organizer-invitations", (route) =>
    json(route, 200, { data: mocks.invitations ?? [] }),
  );
  await page.route("**/api/wedding", (route) => {
    if (route.request().method() === "PATCH") return json(route, 200, {});
    const create = mocks.create ?? 201;
    if (create === "abort") return route.abort("internetdisconnected");
    return json(route, create, create === 201 ? { data: { id: "w1" } } : {});
  });
  await page.route("**/api/organizer-invitations", (route) => {
    const email = String(route.request().postDataJSON()?.email ?? "");
    if (email.includes("existing")) return json(route, 409, {});
    return json(route, 201, {
      data: { emailDelivery: email.includes("bounce") ? "failed" : "sent" },
    });
  });
  await page.route("**/api/media/uploads", (route) =>
    json(route, 201, {
      data: [
        {
          assetId: "cover-1",
          upload: { method: "POST", url: STORAGE_URL, fields: { key: "k" } },
        },
      ],
    }),
  );
  await page.route("**/api/media/uploads/*/complete", (route) =>
    json(route, 200, {}),
  );
  await page.route(`**${STORAGE_URL}`, (route) =>
    route.fulfill({ status: 204 }),
  );
}

async function fillDetails(page: Page) {
  await page.getByLabel("Partner one").fill("Ananya");
  await page.getByLabel("Partner two").fill("Kabir");
  await page.getByLabel("Main wedding date").fill(dateFromToday(60));
  await page.getByLabel("Location").fill("Udaipur");
}

async function createWedding(page: Page) {
  await fillDetails(page);
  await page.getByRole("button", { name: "Create wedding" }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Make it yours." }),
  ).toBeVisible();
}

function photo(name: string, mimeType: string, size = 2048) {
  return { name, mimeType, buffer: Buffer.alloc(size, 1) };
}

test.beforeEach(async ({ page, baseURL }) => {
  await signIn(page, baseURL);
});

test("validates step 1, then creates the wedding", async ({ page }) => {
  await mockApis(page);
  await page.goto("/onboarding");
  await expect(page).toHaveTitle("Set up your wedding · Make My Marriage");
  await expect(
    page.getByRole("heading", { level: 1, name: "Your beautiful beginning." }),
  ).toBeVisible();
  await expect(page.getByText("Joining an existing wedding?")).toBeVisible();
  await expect(page.getByRole("button", { name: "Sign out" })).toBeVisible();

  await page.getByRole("button", { name: "Create wedding" }).click();
  await expect(page.getByText("Enter the first partner’s name.")).toBeVisible();
  await expect(
    page.getByText("Enter the second partner’s name."),
  ).toBeVisible();
  await expect(page.getByText("Choose the main wedding date.")).toBeVisible();

  await page.getByLabel("Main wedding date").fill(dateFromToday(-1));
  await page.getByRole("button", { name: "Create wedding" }).click();
  await expect(
    page.getByText("Choose a date from today onwards."),
  ).toBeVisible();

  await fillDetails(page);
  await expect(page.getByLabel("Wedding title")).toHaveValue(
    "Ananya & Kabir’s Wedding",
  );
  const preview = page.getByRole("complementary", {
    name: "Preview of your wedding workspace",
  });
  await expect(preview).toContainText("60days to go");
  await expect(preview.getByText("Udaipur")).toBeVisible();

  await page.getByRole("button", { name: "Create wedding" }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Make it yours." }),
  ).toBeVisible();
  await expect(page).toHaveURL(/\?step=2$/);
  await expect(page.getByRole("link", { name: "Finish later" })).toBeVisible();
  await expect(page.getByText("Joining an existing wedding?")).toHaveCount(0);
});

test("shows the create alerts for a server error, a lost connection and an existing wedding", async ({
  page,
}) => {
  await mockApis(page, { create: 500 });
  await page.goto("/onboarding");
  await fillDetails(page);
  await page.getByRole("button", { name: "Create wedding" }).click();
  const serverAlert = page
    .getByRole("alert")
    .filter({ hasText: "We couldn’t create your wedding" });
  await expect(serverAlert).toBeVisible();

  await page.unroute("**/api/wedding");
  await mockApis(page, { create: "abort" });
  await serverAlert.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByText("We couldn’t connect")).toBeVisible();

  await page.unroute("**/api/wedding");
  await mockApis(page, { create: 409 });
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(
    page.getByText("Your account already belongs to a wedding"),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Go to your dashboard" }),
  ).toHaveAttribute("href", "/dashboard");
});

test("offers a pending invitation instead of the generic join hint", async ({
  page,
}) => {
  await mockApis(page, {
    invitations: [
      {
        id: "inv-1",
        role: "manager",
        wedding: { coupleLabel: "Meera & Arjun" },
        invitedBy: { fullName: "Meera Kapoor" },
      },
    ],
  });
  await page.goto("/onboarding");
  const hint = page.getByRole("complementary", {
    name: "Pending wedding invitation",
  });
  await expect(hint).toContainText("You're invited to Meera & Arjun's wedding");
  await expect(hint).toContainText("Meera Kapoor invited you as a manager.");
  await expect(hint.getByRole("link", { name: "View invitation" })).toHaveCount(
    0,
  );
  await expect(page.getByText("Joining an existing wedding?")).toHaveCount(0);
});

test("checks, uploads, replaces and removes the cover photo", async ({
  page,
}) => {
  test.skip(!COVER_UPLOADS_AVAILABLE, "Waiting for the media upload API");
  await mockApis(page);
  await page.goto("/onboarding");
  await createWedding(page);
  const fileInput = page.locator('input[type="file"]').first();

  await fileInput.setInputFiles(photo("invite.gif", "image/gif"));
  await expect(page.getByText("That file type isn’t supported")).toBeVisible();

  await fileInput.setInputFiles(
    photo("huge.jpg", "image/jpeg", 10 * 1024 * 1024 + 1),
  );
  await expect(page.getByText("That photo is too large")).toBeVisible();
  await expect(
    page.getByText("Choose a photo under 10 MB. Yours is 10.0 MB."),
  ).toBeVisible();

  // Hold the storage upload to see the in-progress state, then cancel it.
  let release: () => void = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.unroute(`**${STORAGE_URL}`);
  await page.route(`**${STORAGE_URL}`, async (route) => {
    await held;
    await route.fulfill({ status: 204 }).catch(() => {});
  });
  await fileInput.setInputFiles(photo("lake-pichola.jpg", "image/jpeg"));
  await expect(page.getByText(/Uploading… \d+%/)).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Skip for now" }),
  ).toBeDisabled();
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByText("Drag a photo here")).toBeVisible();
  release();

  // A dropped first upload offers Try again and Choose another photo.
  const storage = (reply: "ok" | "drop") =>
    page
      .unroute(`**${STORAGE_URL}`)
      .then(() =>
        page.route(`**${STORAGE_URL}`, (route) =>
          reply === "ok" ? route.fulfill({ status: 204 }) : route.abort(),
        ),
      );
  await storage("drop");
  await fileInput.setInputFiles(photo("lake-pichola.jpg", "image/jpeg"));
  await expect(
    page.getByText("Upload didn’t finish", { exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
  await expect(page.getByLabel("Choose another photo")).toBeAttached();

  await storage("ok");
  await page
    .getByLabel("Choose another photo")
    .setInputFiles(photo("city-palace.jpg", "image/jpeg"));
  await expect(page.getByText("city-palace.jpg")).toBeVisible();
  await expect(page.getByText("2 KB · uploaded")).toBeVisible();
  await expect(page.getByRole("img", { name: "Your cover photo" })).toHaveCount(
    1,
  );
  const replace = page.getByLabel("Replace");

  // Cancelling a replacement keeps the current cover.
  let releaseReplace: () => void = () => {};
  const heldReplace = new Promise<void>(
    (resolve) => (releaseReplace = resolve),
  );
  await page.unroute(`**${STORAGE_URL}`);
  await page.route(`**${STORAGE_URL}`, async (route) => {
    await heldReplace;
    await route.fulfill({ status: 204 }).catch(() => {});
  });
  await replace.setInputFiles(photo("jaisalmer.jpg", "image/jpeg"));
  await expect(page.getByText(/Uploading… \d+%/)).toBeVisible();
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByText("city-palace.jpg")).toBeVisible();
  await expect(page.getByText("2 KB · uploaded")).toBeVisible();
  releaseReplace();

  // A failed replacement keeps the current cover and can be retried.
  await storage("drop");
  await replace.setInputFiles(photo("jaisalmer.jpg", "image/jpeg"));
  await expect(page.getByText("Your new photo didn’t upload")).toBeVisible();
  await expect(page.getByText("city-palace.jpg")).toBeVisible();

  await storage("ok");
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByText("jaisalmer.jpg")).toBeVisible();
  await expect(page.getByText("2 KB · uploaded")).toBeVisible();
  await expect(page.getByText("Your new photo didn’t upload")).toHaveCount(0);

  await page.getByRole("button", { name: "Remove" }).click();
  await expect(page.getByText("Drag a photo here")).toBeVisible();
});

test("can finish onboarding while covers and invitations are unavailable", async ({
  page,
}) => {
  await mockApis(page);
  await page.goto("/onboarding");
  await createWedding(page);
  if (!COVER_UPLOADS_AVAILABLE) {
    await expect(
      page.getByText("Cover photos are temporarily unavailable.", {
        exact: false,
      }),
    ).toBeVisible();
    await expect(page.locator('input[type="file"]')).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Continue" })).toHaveCount(0);
  }
  await page.getByRole("button", { name: "Skip for now" }).click();
  await expect(
    page.getByText("Organizer invitations are temporarily unavailable.", {
      exact: false,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Send invitation" }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "Skip for now" }).click();
  await expect(page.getByRole("button", { name: "Add email" })).toHaveCount(0);
  await page.getByRole("button", { name: "Skip for now" }).click();
  await expect(page.getByText("Your wedding space is ready")).toBeVisible();
});

test.describe("invitation delivery when joining is available", () => {
  test.skip(!ORGANIZER_INVITATIONS_AVAILABLE, "Waiting for the joining API");
  test("invites the partner and handles duplicates and failed emails", async ({
    page,
  }) => {
    await mockApis(page);
    await page.goto("/onboarding");
    await createWedding(page);
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(
      page.getByRole("heading", { level: 1, name: "Better together." }),
    ).toBeVisible();

    const email = page.getByLabel("Partner's email");
    const send = page.getByRole("button", { name: "Send invitation" });
    await email.fill(account.email);
    await send.click();
    await expect(
      page.getByText("That’s your own email. Enter your partner’s address."),
    ).toBeVisible();

    await email.fill("kabir.existing@example.com");
    await send.click();
    await expect(
      page.getByText("An invitation is already pending for this email"),
    ).toBeVisible();

    await email.fill("kabir.bounce@example.com");
    await send.click();
    await expect(
      page
        .getByRole("alert")
        .filter({ hasText: "We couldn’t email the invitation" }),
    ).toBeVisible();

    await email.fill("kabir@example.com");
    await send.click();
    await expect(
      page.getByText("Awaiting acceptance", { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByText("Invited as admin · they'll get an email to accept"),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Skip for now" }),
    ).toHaveCount(0);
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: "Bring your loved ones closer.",
      }),
    ).toBeVisible();
  });

  test("sends family invitations, retries only failed ones and finishes", async ({
    page,
  }) => {
    await mockApis(page);
    const posted: string[] = [];
    page.on("request", (request) => {
      if (
        request.method() === "POST" &&
        request.url().endsWith("/api/organizer-invitations")
      ) {
        posted.push(String(request.postDataJSON()?.email));
      }
    });
    await page.goto("/onboarding");
    await createWedding(page);
    await page.getByRole("button", { name: "Skip for now" }).click();
    await page.getByRole("button", { name: "Skip for now" }).click();
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: "Bring your loved ones closer.",
      }),
    ).toBeVisible();

    const email = page.getByLabel("Family member's email");
    for (const address of [
      "meera@example.com",
      "rohan.bounce@example.com",
      "dadi@example.com",
    ]) {
      await email.fill(address);
      await email.press("Enter");
    }
    await email.fill("meera@example.com");
    await email.press("Enter");
    await expect(
      page.getByText("This email is already in your list."),
    ).toBeVisible();
    await email.fill("");

    const list = page.getByRole("list", { name: "Family members to invite" });
    await expect(list.getByText("Not sent yet")).toHaveCount(3);
    await page.getByRole("button", { name: "Send 3 invitations" }).click();
    await expect(page.getByText("2 sent, 1 couldn’t be sent")).toBeVisible();
    await expect(list.getByText("Invitation sent")).toHaveCount(2);
    await expect(list.getByText("Couldn't send")).toHaveCount(1);

    posted.length = 0;
    await page.unroute("**/api/organizer-invitations");
    await page.route("**/api/organizer-invitations", (route) =>
      json(route, 201, { data: { emailDelivery: "sent" } }),
    );
    await page.getByRole("button", { name: "Retry failed (1)" }).click();
    await expect(page.getByText("3 invitations sent")).toBeVisible();
    expect(posted).toEqual(["rohan.bounce@example.com"]);

    await page.getByRole("button", { name: "Finish setup" }).click();
    await expect(page.getByText("Your wedding space is ready")).toBeVisible();
    await expect(
      page.getByText("No cover photo yet, using the arch design"),
    ).toBeVisible();
    await expect(page.getByText("Partner not invited yet")).toBeVisible();
    await expect(
      page.getByText("3 family members invited as managers"),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Go to dashboard" }),
    ).toHaveAttribute("href", "/dashboard");
  });

  test("asks whether to send queued family invitations before finishing", async ({
    page,
  }) => {
    await mockApis(page);
    await page.goto("/onboarding");
    await createWedding(page);
    await page.getByRole("button", { name: "Skip for now" }).click();
    await page.getByRole("button", { name: "Skip for now" }).click();

    const email = page.getByLabel("Family member's email");
    const finishSetup = page.getByRole("button", { name: "Finish setup" });
    const sendAndFinish = page.getByRole("button", { name: "Send and finish" });
    const withoutSending = page.getByRole("button", {
      name: "Finish without sending",
    });
    await expect(finishSetup).toBeVisible();

    for (const address of ["meera@example.com", "rohan.bounce@example.com"]) {
      await email.fill(address);
      await email.press("Enter");
    }
    await expect(finishSetup).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: "Skip for now" }),
    ).toHaveCount(0);
    await expect(withoutSending).toBeVisible();

    // A failed send keeps the step open with the choice still offered.
    await sendAndFinish.click();
    await expect(page.getByText("1 sent, 1 couldn’t be sent")).toBeVisible();
    await expect(sendAndFinish).toBeVisible();
    await expect(withoutSending).toBeVisible();

    await withoutSending.click();
    await expect(page.getByText("Your wedding space is ready")).toBeVisible();
    await expect(
      page.getByText("1 family member invited as manager"),
    ).toBeVisible();
  });

  test("sends queued family invitations and finishes in one step", async ({
    page,
  }) => {
    await mockApis(page);
    await page.goto("/onboarding");
    await createWedding(page);
    await page.getByRole("button", { name: "Skip for now" }).click();
    await page.getByRole("button", { name: "Skip for now" }).click();

    const email = page.getByLabel("Family member's email");
    await email.fill("meera@example.com");
    await email.press("Enter");
    await page.getByRole("button", { name: "Send and finish" }).click();
    await expect(page.getByText("Your wedding space is ready")).toBeVisible();
    await expect(
      page.getByText("1 family member invited as manager"),
    ).toBeVisible();
  });
});

test("marks skipped steps and lets finished steps be revisited", async ({
  page,
}) => {
  await mockApis(page);
  await page.goto("/onboarding");
  await createWedding(page);
  await page.getByRole("button", { name: "Skip for now" }).click();

  const progress = page.getByRole("navigation", { name: "Setup progress" });
  await expect(
    progress.getByRole("button", {
      name: "Step 2: Personalise (skipped), optional",
    }),
  ).toBeVisible();
  await progress
    .getByRole("button", { name: "Step 1: Wedding details (completed)" })
    .click();
  await expect(page.getByLabel("Partner one")).toHaveValue("Ananya");
  await page.getByLabel("Location").fill("");
  const patch = page.waitForRequest(
    (request) =>
      request.method() === "PATCH" && request.url().endsWith("/api/wedding"),
  );
  await page.getByRole("button", { name: "Save and continue" }).click();
  expect((await patch).postDataJSON()).toMatchObject({
    location: "",
    description: "",
  });
});

test("fits a 390px phone with the primary action above Back", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await mockApis(page);
  await page.goto("/onboarding");
  await createWedding(page);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
  await expect(
    page.getByRole("complementary", {
      name: "Preview of your wedding workspace",
    }),
  ).toBeHidden();

  // Step 2's primary action: Continue, or Skip while covers are unavailable.
  const continueBox = await page
    .getByRole("button", {
      name: COVER_UPLOADS_AVAILABLE ? "Continue" : "Skip for now",
    })
    .boundingBox();
  const backBox = await page
    .getByRole("button", { name: "Back" })
    .boundingBox();
  expect(continueBox && backBox && continueBox.y < backBox.y).toBe(true);
  expect(continueBox?.width).toBeGreaterThan(300);
});
