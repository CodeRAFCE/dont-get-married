import { expect, test } from "@playwright/test";

test("an unknown route returns 404", async ({ request }) => {
  expect((await request.get("/__mmm_smoke_missing_route__")).status()).toBe(
    404,
  );
});
