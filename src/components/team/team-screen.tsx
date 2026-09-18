import { BookOpen, Copy, GraduationCap, RefreshCw, ScrollText, Share2, UserPlus } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/workspace/page-header";
import { Row, Section } from "@/components/workspace/row";
import { Pill, Who } from "@/components/workspace/status";
import { messages } from "@/lib/messages";

const t = messages.screens.team;
const d = messages.demo.team;
const roles = messages.topbar.roles;

/** Team (SPEC §4.8): members and roles, invite code, teacher access, handbook and AI log. Example until T11. */
export function TeamScreen() {
  return (
    <div className="flex flex-col">
      <PageHeader
        title={t.title}
        example
        actions={
          <Button size="sm" className="rounded-full">
            <UserPlus />
            {t.teacherInvite}
          </Button>
        }
      />
      <Section label={t.invite}>
        <Row
          title={<span className="num text-lg tracking-[0.2em]">{d.code}</span>}
          size="tall"
          trailing={
            <>
              <Button variant="ghost" size="xs" className="rounded-full">
                <Copy />
                {t.copy}
              </Button>
              <Button variant="ghost" size="xs" className="rounded-full">
                <Share2 />
                {t.share}
              </Button>
              <Button variant="ghost" size="xs" className="rounded-full">
                <RefreshCw />
                {t.regenerate}
              </Button>
            </>
          }
        />
      </Section>
      <Section label={t.members} count={d.members.length}>
        {d.members.map((member, index) => (
          <Row
            key={member.id}
            leading={<Who name={member.name} />}
            title={
              <>
                {member.name}
                {index === 0 ? <span className="text-muted-foreground ml-2 text-xs font-normal">{t.you}</span> : null}
              </>
            }
            meta={member.email}
            trailing={
              <>
                <Pill tone={member.role === "manager" ? "brand" : "muted"}>{roles[member.role as keyof typeof roles]}</Pill>
                <Button variant="ghost" size="xs" className="hidden rounded-full sm:inline-flex">
                  {t.changeRole}
                </Button>
              </>
            }
          />
        ))}
      </Section>
      <Section label={t.teacher}>
        <Row leading={<GraduationCap className="text-muted-foreground size-4" aria-hidden="true" />} title={d.teacher.email} meta={t.teacherNote} size="tall" trailing={<Pill tone="warn">{t.pending}</Pill>} />
      </Section>
      <Section label={t.handbook}>
        <Link href="/app/team/handbook" className="block">
          <Row leading={<BookOpen className="text-muted-foreground size-4" aria-hidden="true" />} title={t.handbook} />
        </Link>
        <Link href="/app/team/ai-log" className="block">
          <Row leading={<ScrollText className="text-muted-foreground size-4" aria-hidden="true" />} title={t.aiLog} />
        </Link>
      </Section>
    </div>
  );
}
