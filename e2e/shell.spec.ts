import { expect, test, type Page } from "@playwright/test";
import { createTeam, signIn, supabaseAvailable, uniqueEmail } from "./helpers";

function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  return errors;
}

test("the landing stub renders without console errors", async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(/team chaos/i);
  await expect(page.getByRole("link", { name: "Open the app" })).toBeVisible();
  expect(errors, errors.join("\n")).toEqual([]);
});

test.describe("signed in with a team (needs pnpm supabase:start)", () => {
  test.beforeEach(async ({ page }) => {
    test.skip(!(await supabaseAvailable()), "Needs `pnpm supabase:start`");
    await signIn(page, uniqueEmail("shell"), "/onboarding");
    await createTeam(page, "Shell Team");
  });

  test("/app redirects to Today", async ({ page }) => {
    await page.goto("/app");
    await expect(page).toHaveURL(/\/app\/today$/);
    await expect(page.getByRole("heading", { level: 1, name: "Today" })).toBeVisible();
  });

  test("the app shell renders the right navigation for the width, with no console errors", async ({ page }, testInfo) => {
    const errors = trackErrors(page);
    await page.goto("/app/plan");
    await expect(page.getByRole("heading", { level: 1, name: "Plan" })).toBeVisible();
    await expect(page.getByTestId("active-team")).toHaveText(/shell team/i);

    const rail = page.getByTestId("rail");
    const bar = page.getByTestId("bottom-bar");

    if (testInfo.project.name === "phone") {
      await expect(bar).toBeVisible();
      await expect(rail).toBeHidden();
      await expect(bar.getByRole("link", { name: "Plan" })).toHaveAttribute("aria-current", "page");

      await bar.getByRole("button", { name: "More" }).click();
      const sheet = page.getByRole("region", { name: "More sections" });
      await expect(sheet).toBeVisible();
      await sheet.getByRole("link", { name: "Money" }).click();
      await expect(page).toHaveURL(/\/app\/money$/);
      await expect(sheet).toBeHidden();
    } else {
      await expect(rail).toBeVisible();
      await expect(bar).toBeHidden();
      await expect(rail.getByRole("link", { name: "Plan" })).toHaveAttribute("aria-current", "page");

      await rail.getByRole("link", { name: "Car" }).click();
      await expect(page).toHaveURL(/\/app\/car$/);
      await expect(rail.getByRole("link", { name: "Car" })).toHaveAttribute("aria-current", "page");
    }

    expect(errors, errors.join("\n")).toEqual([]);
  });
});
