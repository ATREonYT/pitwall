"use client";

import { IdentityView } from "@/components/pitch/identity-view";
import { QuestionsView } from "@/components/pitch/questions-view";
import { StandView } from "@/components/pitch/stand-view";
import { TalkView } from "@/components/pitch/talk-view";
import { ViewTab, ViewTabs } from "@/components/workspace/view-tabs";
import { messages } from "@/lib/messages";

const t = messages.screens.pitch;

/**
 * Pitch: the judged work that is not the car. The talk and the interviews are worth more than any
 * portfolio, and the stand and the team's look are scored on their own; each gets a place to be
 * planned, practised and checked, the way the car does.
 */
export function PitchScreen() {
  return (
    <ViewTabs
      area="enterprise"
      title={t.title}
      subtitle={t.blurb}
      tabs={[
        { value: "talk", label: t.tabs.talk },
        { value: "questions", label: t.tabs.questions },
        { value: "stand", label: t.tabs.stand },
        { value: "identity", label: t.tabs.identity },
      ]}
      defaultValue="talk"
    >
      <ViewTab value="talk">
        <TalkView />
      </ViewTab>
      <ViewTab value="questions">
        <QuestionsView />
      </ViewTab>
      <ViewTab value="stand">
        <StandView />
      </ViewTab>
      <ViewTab value="identity">
        <IdentityView />
      </ViewTab>
    </ViewTabs>
  );
}
