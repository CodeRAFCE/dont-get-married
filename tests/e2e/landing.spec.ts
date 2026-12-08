import { expect, test } from "@playwright/test";

test("serves the landing page with local fonts and no horizontal overflow", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const response = await page.goto("/");
  expect(response?.status()).toBe(200);
  await expect(page).toHaveTitle("Make My Marriage");

  const heading = page.getByRole("heading", {
    level: 1,
    name: "Every ceremony, every guest, together in one place.",
  });
  await expect(heading).toBeVisible();
  await expect(heading.locator("em")).toHaveCSS("color", "rgb(121, 68, 87)");
  await expect(page.locator("body")).toHaveCSS(
    "background-color",
    "rgb(252, 250, 248)",
  );
  const fontsLoaded = await page.evaluate(async () => {
    const faces = await Promise.all([
      document.fonts.load('400 16px "Manrope Variable"'),
      document.fonts.load('600 36px "Cormorant Garamond Variable"'),
      document.fonts.load('italic 500 36px "Cormorant Garamond Variable"'),
    ]);
    return faces.every((family) =>
      family.some((face) => face.status === "loaded"),
    );
  });
  expect(fontsLoaded).toBe(true);
  for (const width of [320, 360, 390, 430, 768, 1024, 1280, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
  }
  await expect(page.getByRole("contentinfo")).toBeVisible();
});

test("navigates the landing page from the mobile menu and links to the account pages", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto("/");
  const navigation = page.getByRole("navigation", { name: "Main navigation" });
  const toggle = navigation.getByRole("button", { name: "Open menu" });
  const menu = page.locator("#landing-mobile-menu");
  await expect(menu).toHaveJSProperty("inert", true);
  await toggle.click();
  await expect(menu).toHaveJSProperty("inert", false);
  await expect(
    navigation.getByRole("button", { name: "Close menu" }),
  ).toHaveAttribute("aria-expanded", "true");
  await navigation.getByRole("link", { name: "Invite" }).focus();
  await page.keyboard.press("Escape");
  await expect(menu).toHaveJSProperty("inert", true);
  await expect(toggle).toBeFocused();
  await toggle.click();
  await navigation.getByRole("link", { name: "Remember" }).click();
  await expect(page).toHaveURL(/#remember$/);
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(
    page.getByRole("img", { name: /Illustrative Memories gallery/ }),
  ).toBeInViewport();

  const footer = page.getByRole("contentinfo");
  await expect(footer.getByRole("link", { name: "Log in" })).toHaveAttribute(
    "href",
    "/login",
  );
  await footer.getByRole("link", { name: "Start planning" }).click();
  await expect(page).toHaveURL(/\/register$/);
  await expect(
    page.getByRole("heading", { level: 1, name: "Your beautiful beginning." }),
  ).toBeVisible();
});

test("offers full-card links and honors reduced motion on hover", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const card = page.locator("#journey").getByRole("link", { name: "Plan" });
  await card.hover();
  await expect(card).toHaveCSS("translate", "0px -2px");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(card).toHaveCSS("translate", "none");
  await card.getByText(/ceremonies, checklists/i).click();
  await expect(page).toHaveURL(/#plan$/);
});

test.describe("touch navigation", () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 800 } });

  test("opens and dismisses the menu with taps", async ({ page }) => {
    await page.goto("/");
    const menu = page.locator("#landing-mobile-menu");
    await page.getByRole("button", { name: "Open menu" }).tap();
    await expect(menu).toHaveCSS("opacity", "1");
    await page.touchscreen.tap(10, 680);
    await expect(menu).toHaveJSProperty("inert", true);
    await expect(menu).toBeHidden();
  });
});

test("glides to a section and stops below the sticky navigation", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const invite = page.locator("#invite");
  const offset = await invite.evaluate((section) =>
    parseFloat(getComputedStyle(section).scrollMarginTop),
  );
  const destination = await invite.evaluate(
    (section) => section.getBoundingClientRect().top + window.scrollY,
  );
  const firstScroll = page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        window.addEventListener("scroll", () => resolve(window.scrollY), {
          once: true,
        });
      }),
  );

  await page
    .getByRole("navigation", { name: "Main navigation" })
    .getByRole("link", { name: "Invite" })
    .click();
  await expect(page).toHaveURL(/#invite$/);
  const scrollStart = await firstScroll;
  expect(scrollStart).toBeGreaterThan(0);
  expect(scrollStart).toBeLessThan(destination - offset);
  await expect
    .poll(() =>
      invite.evaluate((section) => section.getBoundingClientRect().top),
    )
    .toBeCloseTo(offset, 0);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.locator("html")).toHaveCSS("scroll-behavior", "auto");
});

test("smooths wheel input and honors reduced motion changes", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const root = page.locator("html");
  await expect(root).toHaveClass(/\blenis\b/);
  await page.mouse.wheel(0, 400);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(400);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(root).not.toHaveClass(/\blenis\b/);
});
