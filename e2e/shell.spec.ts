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

test("the landing page renders its sections without console errors", async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(/next hundredth/i);
  await expect(page.getByRole("link", { name: "Explore the workspace" }).first()).toBeVisible();
  for (const id of ["product", "beta"]) {
    await expect(page.locator(`#${id}`)).toBeAttached();
  }
  const screens = page.getByRole("tablist", { name: "The season, one screen at a time." });
  await expect(screens).toBeVisible();
  await expect(screens.getByRole("tab")).toHaveText(["Today", "Plan", "Race", "Presentation"]);
  expect(errors, errors.join("\n")).toEqual([]);
});

test("the beta form marks what is wrong and clears it once edited", async ({ page }) => {
  await page.goto("/#beta");
  const form = page.getByTestId("beta-form");
  await form.getByLabel("Email").fill("not-an-email");
  await form.getByLabel("Team name").fill("Team Playwright");
  await form.getByRole("button", { name: "Request an invite" }).click();
  await expect(form.getByRole("alert")).toContainText("Check the highlighted fields");
  await expect(form.getByLabel("Email")).toHaveAttribute("aria-invalid", "true");
  await expect(form.getByLabel("Email")).toBeFocused();
  await expect(form.getByLabel("Country")).toHaveAttribute("aria-invalid", "true");
  await expect(form.getByLabel("Team name")).not.toHaveAttribute("aria-invalid");

  await form.getByLabel("Email").fill(`beta+${Date.now()}@example.com`);
  await expect(form.getByLabel("Email")).not.toHaveAttribute("aria-invalid");
});

test("the beta form submits (needs pnpm supabase:start)", async ({ page }) => {
  test.skip(!(await supabaseAvailable()), "Needs `pnpm supabase:start`");
  await page.goto("/#beta");
  const form = page.getByTestId("beta-form");
  await form.getByLabel("Email").fill(`beta+${Date.now()}@example.com`);
  await form.getByLabel("Team name").fill("Team Playwright");
  await form.getByLabel("Country").selectOption("IL");
  await form.getByRole("button", { name: "Request an invite" }).click();
  await expect(page.locator("#beta").getByRole("status")).toContainText("You're on the list");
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

    const sidebar = page.getByTestId("app-sidebar");
    const bar = page.getByTestId("bottom-bar");

    if (testInfo.project.name === "phone") {
      await expect(bar).toBeVisible();
      await expect(sidebar).toBeHidden();
      await expect(page.getByTestId("active-team-mobile")).toHaveText(/shell team/i);
      await expect(bar.getByRole("link", { name: "Plan" })).toHaveAttribute("aria-current", "page");

      await bar.getByRole("link", { name: "Team" }).click();
      await expect(page).toHaveURL(/\/app\/money$/);
      await expect(bar.getByRole("link", { name: "Team" })).toHaveAttribute("aria-current", "page");

      await bar.getByRole("button", { name: "More" }).click();
      const sheet = page.getByRole("dialog", { name: "More" });
      await expect(sheet).toBeVisible();
      await sheet.getByRole("link", { name: "People" }).click();
      await expect(page).toHaveURL(/\/app\/team$/);
      await expect(sheet).toBeHidden();
    } else {
      await expect(sidebar).toBeVisible();
      await expect(bar).toBeHidden();
      await expect(page.getByTestId("active-team")).toHaveText(/shell team/i);
      await expect(sidebar.getByRole("link", { name: "Plan" })).toHaveAttribute("aria-current", "page");

      // Engineering opens on the build and lists its sections under it, the one you are on marked.
      await sidebar.getByRole("link", { name: "Engineering" }).click();
      await expect(page).toHaveURL(/\/app\/car$/);
      await expect(sidebar.getByRole("link", { name: "Build" })).toHaveAttribute("aria-current", "page");
    }

    expect(errors, errors.join("\n")).toEqual([]);
  });
});
