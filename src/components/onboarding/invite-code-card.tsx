"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { fill, messages } from "@/lib/messages";

const t = messages.onboarding.invite;

export interface InviteCodeCardProps {
  code: string;
  teamName: string;
}

/** Shows the invite code with the Web Share sheet, falling back to the clipboard (SPEC §4.1). */
export function InviteCodeCard({ code, teamName }: InviteCodeCardProps) {
  const [canShare, setCanShare] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setCanShare(typeof navigator !== "undefined" && typeof navigator.share === "function");
  }, []);

  async function share() {
    const text = fill(t.shareText, { team: teamName, app: messages.app.name, code, url: `${window.location.origin}/onboarding` });
    if (canShare) {
      try {
        await navigator.share({ text });
        return;
      } catch {
        // Cancelled or unsupported payload: fall through to the clipboard.
      }
    }
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked: the code is on screen to read out.
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardDescription className="label-mono">{t.code}</CardDescription>
        <CardTitle data-testid="invite-code" className="num text-5xl font-bold tracking-[0.18em]">
          {code}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-muted-foreground text-sm">{t.lede}</p>
      </CardContent>
      <CardFooter>
        <Button variant="outline" onClick={share} aria-live="polite">
          {copied ? t.copied : canShare ? t.share : t.copy}
        </Button>
      </CardFooter>
    </Card>
  );
}
