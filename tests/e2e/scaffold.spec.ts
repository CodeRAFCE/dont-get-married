import { expect, test } from "@playwright/test";

test("serves the branded scaffold with local fonts at mobile width", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const response = await page.goto("/");
  expect(response?.status()).toBe(200);
  await expect(page).toHaveTitle("Make My Marriage");

  const heading = page.getByRole("heading", { name: "Make My Marriage" });
  await expect(heading).toBeVisible();
  await expect(heading).toHaveCSS("color", "rgb(121, 68, 87)");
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
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    360,
  );
});

test("unimplemented routes return 404", async ({ request }) => {
  for (const path of ["/login", "/dashboard", "/w/scaffold-smoke"]) {
    expect((await request.get(path)).status()).toBe(404);
  }
});
