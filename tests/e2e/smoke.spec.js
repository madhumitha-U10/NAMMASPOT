import { test, expect } from "@playwright/test";

test("home renders with NammaSpot branding and a usable document title", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/");
  await expect(page.getByRole("button", { name: /nammaspot home/i })).toBeVisible();
  await expect(page).toHaveTitle(/NammaSpot/i);
  await expect(page.locator("body")).not.toBeEmpty();
  const width = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(width).toBeLessThanOrEqual(360);
});

test("seller registration route renders its required account form", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/register");
  await expect(page.getByRole("heading", { name: /create your seller account/i })).toBeVisible();
  await expect(page.getByText(/get approved/i)).toBeVisible();
  const width = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(width).toBeLessThanOrEqual(360);
});

test("seller catalogue route handles an unknown seller without crashing", async ({ page }) => {
  await page.goto("/s/__playwright_missing_seller__");
  await expect(page.getByText(/seller page is unavailable|seller not found|could not load this seller/i)).toBeVisible({ timeout: 15000 });
});

test("admin login route is reachable and not publicly indexed", async ({ page }) => {
  await page.goto("/nammaspot-control-panel/login");
  await expect(page.getByRole("heading").first()).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/i);
});

test("primary routes can be reached by direct URL and keyboard focus is visible", async ({ page }) => {
  await page.goto("/explore");
  await expect(page.getByRole("button", { name: /nammaspot home/i })).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(page.locator(":focus")).toBeVisible();
  await page.goto("/categories");
  await expect(page.getByRole("button", { name: /nammaspot home/i })).toBeVisible();
});


test("home search submits the entered query and Explore keeps it in the URL", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/");
  const search = page.getByRole("textbox", { name: /search sellers and products/i });
  await search.fill("mehendi");
  await search.press("Enter");
  await expect(page).toHaveURL(/\/explore\?search=mehendi/);
  const exploreSearch = page.getByRole("textbox", { name: /search seller catalogues/i });
  await expect(exploreSearch).toHaveValue("mehendi");
});


test("saved page uses catalogue language", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/saved");
  await expect(page.getByRole("heading", { name: /saved favourites/i })).toBeVisible();
  await expect(page.getByRole("tab", { name: /saved catalogues/i })).toBeVisible();
  await expect(page.getByText("Saved Websites")).toHaveCount(0);
  const width = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(width).toBeLessThanOrEqual(360);
});

test("home discovery does not imply fixed Chennai-only coverage", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("button", { name: /browse local catalogues/i })).toBeVisible();
  await expect(page.getByText("In Chennai")).toHaveCount(0);
});

test("desktop public routes do not overflow horizontally", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  for (const route of ["/", "/explore", "/categories", "/featured", "/saved"]) {
    await page.goto(route);
    const width = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(width, route).toBeLessThanOrEqual(1280);
  }
});
