import { expect, test } from "@playwright/test";
import { createTeam, signIn, supabaseAvailable } from "./helpers";

test("unauthenticated /app/* redirects to /login and remembers where you were going", async ({ page }) => {
  await page.goto("/app/plan");
  await expect(page).toHaveURL(/\/login\?next=%2Fapp%2Fplan$/);
  await expect(page.getByRole("heading", { level: 1, name: "Sign in" })).toBeVisible();
  await expect(page.getByLabel("Email")).toBeVisible();
  await expect(page.getByText(/13 or older/)).toBeVisible();
});

test.describe("with a local Supabase (pnpm supabase:start)", () => {
  test.beforeEach(async () => {
    test.skip(!(await supabaseAvailable()), "Needs `pnpm supabase:start`");
  });

  test("magic link signs in, the manager creates a team, a teammate joins with the code", async ({ page, browser }) => {
    const stamp = Date.now();

    // Manager: signed in but without a team, so onboarding comes before the plan they asked for.
    await signIn(page, `manager+${stamp}@example.com`, "/app/plan");
    const code = await createTeam(page, "Team Playwright");
    expect(code).toMatch(/^[A-HJ-NP-Z2-9]{6}$/);
    await page.getByRole("link", { name: "Go to Today" }).click();
    await expect(page).toHaveURL(/\/app\/today$/);
    await expect(page.getByTestId(page.viewportSize()!.width < 768 ? "active-team-mobile" : "active-team")).toHaveText(/team playwright/i);

    // Teammate in a second browser context.
    const context = await browser.newContext({ viewport: page.viewportSize() ?? undefined });
    const member = await context.newPage();
    await signIn(member, `member+${stamp}@example.com`, "/app/plan");
    await expect(member).toHaveURL(/\/onboarding$/);
    await member.getByLabel("Invite code").fill(code.toLowerCase());
    await member.getByRole("button", { name: "Join team" }).click();
    await expect(member).toHaveURL(/\/app\/today$/);
    await expect(member.getByTestId(page.viewportSize()!.width < 768 ? "active-team-mobile" : "active-team")).toHaveText(/team playwright/i);

    // Back where they were going, now that they have a team.
    await member.goto("/app/plan");
    await expect(member.getByRole("heading", { level: 1, name: "Plan" })).toBeVisible();
    await context.close();

    // Signing out ends the session.
    await page.goto("/app/settings");
    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page).toHaveURL(/\/login$/);
    await page.goto("/app/today");
    await expect(page).toHaveURL(/\/login\?next=/);
  });
});
