/**
 * One connected model of a team's season (SPEC §10, shaped for the screens). Every screen reads
 * from it; every id in it points at something else in it. The tickets replace the example seed
 * with database rows without changing these shapes.
 */
export type Id = string;
export type Role = "manager" | "member" | "teacher";
export type TaskStatus = "todo" | "doing" | "blocked" | "done";
export type Priority = 0 | 1 | 2 | 3;

export interface Member {
  id: Id;
  name: string;
  email: string;
  role: Role;
  /** What they actually do on the team, which is not the same as what they can edit. */
  job: string;
  /** Season week they joined, 1-based. */
  joinedWeek: number;
}

export interface Milestone {
  id: Id;
  title: string;
  /** The job that owns it, which is what a plan is written in. */
  ownerRole: string;
  /** The person answering for it, which is what anybody actually wants to know. */
  ownerId: Id;
  /** Season weeks, 1-based, inclusive. */
  start: number;
  end: number;
  bufferWeeks: number;
  dependsOn: Id[];
  critical: boolean;
  /** A point in time rather than a span. */
  point?: boolean;
}

export interface Task {
  id: Id;
  /** Team prefix plus number, like FR-12. */
  key: string;
  title: string;
  description: string;
  status: TaskStatus;
  assigneeId: Id | null;
  milestoneId: Id;
  estimateMin: number;
  /** Days from today; negative is overdue. */
  dueInDays: number;
  priority: Priority;
  blockedBy: Id[];
  /** Days since the last change. */
  idleDays: number;
  /** Season week it was finished in, set once the task is done. */
  doneWeek?: number;
  threadId: Id | null;
}

export interface Version {
  id: Id;
  name: string;
  /** Who made it. */
  byId?: Id;
  date: string;
  source: "upload" | "onshape" | "fusion";
  massG: number;
  dragN: number;
  bestS: number;
  decision: string;
  why: string;
  changelog: string;
  parts: number;
  bboxMm: { length: number; width: number; height: number };
  threadId: Id | null;
}

export interface MachiningRun {
  id: Id;
  versionId: Id;
  toolpath: string;
  machine: string;
  result: "ok" | "failed";
  error: string;
  fix: string;
  date: string;
}

export interface Booking {
  id: Id;
  machine: string;
  week: number;
  /** 0 = Monday. */
  day: number;
  startHour: number;
  hours: number;
  label: string;
  memberId: Id | null;
  versionId: Id | null;
}

export interface Obligation {
  label: string;
  done: boolean;
}

export interface Sponsor {
  id: Id;
  name: string;
  contact: string;
  stage: "prospect" | "contacted" | "pledged" | "received";
  amount: number;
  inKind: string;
  obligations: Obligation[];
}

export interface BudgetLine {
  key: string;
  planned: number;
  actual: number;
}

export type EvidenceSection = "design_engineering" | "project_management" | "enterprise";

export interface LinkRef {
  type: "task" | "version" | "run" | "sponsor" | "checkin" | "milestone";
  id: Id;
}

export interface Evidence {
  id: Id;
  type: "photo" | "note" | "decision" | "file";
  title: string;
  section: EvidenceSection;
  when: string;
  byId: Id;
  linked: LinkRef | null;
}

export interface Channel {
  id: Id;
  name: string;
  kind: "channel" | "thread" | "dm";
  linked: LinkRef | null;
  unread: number;
}

export interface Message {
  id: Id;
  channelId: Id;
  authorId: Id;
  when: string;
  body: string;
  card: LinkRef | null;
}

/** One line in the team's trail: who changed what, so nobody has to ask what moved while they were out. */
export interface ActivityEntry {
  id: Id;
  byId: Id;
  /** Short, human time like "09:12" or "2 days ago". */
  when: string;
  kind: "created" | "status" | "assigned" | "commented" | "due" | "checkin" | "evidence" | "sponsor" | "nudge" | "spec";
  /** Already composed from `messages`, because the store owns no copy of its own. */
  text: string;
  link: LinkRef | null;
}

export interface Risk {
  id: Id;
  title: string;
  impact: number;
  probability: number;
  response: "avoid" | "mitigate" | "transfer" | "accept";
  ownerId: Id;
  status: "open" | "watching" | "closed";
}

export interface Checkin {
  id: Id;
  memberId: Id;
  week: number;
  done: string;
  doing: string;
  stuck: string;
}

export interface SpecRecord {
  id: Id;
  versionId: Id;
  when: string;
  passed: number;
  total: number;
  penalty: number;
}

export interface ChecklistCriterion {
  title: string;
  /** Evidence sub-tag that satisfies it. */
  tag: string;
}

export interface Portfolio {
  key: string;
  section: EvidenceSection;
  /** Page budget from the ruleset. */
  pages: number;
  /** Pages drafted so far. */
  draftPages: number;
  criteria: ChecklistCriterion[];
}

export interface ExportRecord {
  id: Id;
  portfolioKey: string;
  label: string;
  when: string;
  pages: number;
  byId: Id;
}

export interface Season {
  team: { id: Id; name: string; prefix: string; className: string; event: { name: string; daysOut: number; deadlineDaysOut: number };
    /** ISO date of the Monday week 1 starts. */
    startDate: string;
    /** ISO date of "today" in the example. Real teams use the clock. */
    today: string; week: number; totalWeeks: number; fundraisingTarget: number };
  me: Id;
  members: Member[];
  milestones: Milestone[];
  tasks: Task[];
  versions: Version[];
  runs: MachiningRun[];
  bookings: Booking[];
  sponsors: Sponsor[];
  budget: BudgetLine[];
  evidence: Evidence[];
  channels: Channel[];
  messages: Message[];
  risks: Risk[];
  checkins: Checkin[];
  activity: ActivityEntry[];
  specRecords: SpecRecord[];
  portfolios: Portfolio[];
  exports: ExportRecord[];
  /** Evidence sub-tags present, used by the checklist. */
  evidenceTags: Record<Id, string>;
}
