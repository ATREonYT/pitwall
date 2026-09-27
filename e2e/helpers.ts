import { expect, type Page } from "@playwright/test";

export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321";
export const mailpitUrl = process.env.MAILPIT_URL ?? "http://127.0.0.1:54324";

async function reachable(url: string): Promise<boolean> {
  try {
    const response = await fetch(url);
    return response.ok;
  } catch {
    return false;
  }
}

/** True when `pnpm supabase:start` is running: auth answers and Mailpit collects the emails. */
export async function supabaseAvailable(): Promise<boolean> {
  return (await reachable(`${supabaseUrl}/auth/v1/health`)) && (await reachable(`${mailpitUrl}/api/v1/info`));
}

export function uniqueEmail(prefix: string): string {
  return `${prefix}+${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
}

/** Polls Mailpit for the sign-in email and returns its /auth/confirm link. */
export async function waitForSignInLink(email: string): Promise<string> {
  for (let attempt = 0; attempt < 40; attempt++) {
    const search = await fetch(`${mailpitUrl}/api/v1/search?query=${encodeURIComponent(`to:${email}`)}`);
    const { messages } = (await search.json()) as { messages: { ID: string }[] };
    const latest = messages[0];
    if (latest) {
      const message = await fetch(`${mailpitUrl}/api/v1/message/${latest.ID}`);
      const { HTML, Text } = (await message.json()) as { HTML: string; Text: string };
      const match = /href="([^"]*\/auth\/confirm[^"]*)"/.exec(HTML) ?? /(https?:\/\/\S*\/auth\/confirm\S*)/.exec(Text);
      if (match?.[1]) return match[1].replace(/&amp;/g, "&");
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error(`no sign-in email for ${email}`);
}

/** Requests a magic link on /login and opens it, on the given page. */
export async function signIn(page: Page, email: string, next: string): Promise<void> {
  await page.goto(`/login?next=${encodeURIComponent(next)}`);
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Email me a link" }).click();
  await expect(page.getByRole("status")).toContainText("Check your inbox");
  await page.goto(await waitForSignInLink(email));
}

/**
 * Fills the create-team form on /onboarding, takes the first run's first step (the event, left at
 * its suggested date) and returns the invite code its second step shows.
 */
export async function createTeam(page: Page, name: string): Promise<string> {
  await expect(page).toHaveURL(/\/onboarding$/);
  await page.getByLabel("Team name").fill(name);
  await page.getByLabel("Country").selectOption("IL");
  await page.getByLabel("Class").selectOption("professional");
  await page.getByRole("button", { name: "Create team" }).click();
  await expect(page).toHaveURL(/\/app\/start$/);
  await page.getByRole("button", { name: "Next", exact: true }).click();
  return (await page.getByTestId("invite-code").innerText()).trim();
}
