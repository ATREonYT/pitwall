import type { Metadata } from "next";
import Link from "next/link";
import { SharedPage } from "@/components/share/shared-page";
import { withAnon } from "@/lib/db/client";
import { readSharedPage, type SharedPage as Page } from "@/lib/db/queries/shares";
import { messages } from "@/lib/messages";
import { blankSeason } from "@/lib/season/blank";
import { exampleSeason } from "@/lib/season/example";
import { applyRows } from "@/lib/season/persist";
import type { Season } from "@/lib/season/types";

export const dynamic = "force-dynamic";

const t = messages.share.page;

/** The sample team's pages, for the site and the preview: no database, nothing real. */
const SAMPLES: Record<string, "profile" | "review"> = { sample: "profile", "sample-review": "review" };

/** A season holding only what the link allowed, laid over a blank one so every screen part has its shape. */
function seasonOf(page: Page): Season {
  const blank = blankSeason({ team: { id: "shared", name: page.team.name, className: page.team.className, inviteCode: "", fundraisingTarget: null }, members: [], me: "" });
  return applyRows(blank, page.rows);
}

async function load(token: string): Promise<Page | null> {
  if (SAMPLES[token]) return null;
  try {
    return await withAnon((tx) => readSharedPage(tx, token));
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: { params: Promise<{ token: string }> }): Promise<Metadata> {
  const { token } = await params;
  const page = SAMPLES[token] ? { team: { name: exampleSeason().team.name } } : await load(token);
  // Nobody finds a team's page by searching: it is for the people the team gave it to.
  // The site's title template adds the product's name.
  return { title: page ? page.team.name : t.ended, robots: { index: false, follow: false } };
}

/** A page a team shared, for whoever holds its link, signed in or not. */
export default async function Shared({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const sample = SAMPLES[token];
  if (sample) return <SharedPage season={exampleSeason()} kind={sample} country="GB" sample />;
  const page = await load(token);
  if (!page) {
    return (
      <main className="bg-background mx-auto flex min-h-svh max-w-md flex-col justify-center gap-3 px-6">
        <h1 className="font-display text-3xl">{t.ended}</h1>
        <p className="text-muted-foreground text-sm leading-relaxed">{t.endedBody}</p>
        <Link href="/" className="text-muted-foreground hover:text-foreground mt-6 text-xs underline-offset-4 hover:underline">
          {messages.share.powered}
        </Link>
      </main>
    );
  }
  return <SharedPage season={seasonOf(page)} kind={page.kind} country={page.team.country} expiresAt={page.expiresAt} />;
}
