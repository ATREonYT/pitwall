import type { PhaseKey } from "@/lib/season/playbook";

/**
 * One connected model of a team's season (SPEC §10, shaped for the screens). Every screen reads
 * from it; every id in it points at something else in it. The tickets replace the example seed
 * with database rows without changing these shapes.
 */
export type Id = string;
export type Role = "manager" | "member" | "teacher" | "mentor";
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
  /** The playbook phase it belongs to, which is where a newly planned step lands. */
  phase?: PhaseKey;
  /** The playbook step this milestone is, when it is one: the design freeze, the submission. */
  playId?: string;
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
  /** The playbook step it delivers, which is where its reason and its finish line come from. */
  playId?: string;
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

/** One run down the track, off the timing gate. */
export interface TrackRun {
  id: Id;
  /** The car version that ran. */
  versionId: Id;
  /** Days ago it ran; 0 is today. */
  daysAgo: number;
  /** From the car leaving the launcher to the finish line, in seconds. */
  timeS: number;
  /** From lights out to the starter's trigger, in seconds, when the gear timed it. */
  reactionS: number | null;
  starterId: Id | null;
  /** Anything that sets the run apart: a new batch of cartridges, a guide that rubbed. */
  note: string;
  /** The track day it was run on, when it was logged against one. */
  sessionId?: Id | null;
  /** Which lane of the track, in the team's words. */
  lane?: string;
  /** Which physical car ran, when the team races more than one. */
  carId?: Id | null;
  /** The cartridge weighed before it went in, in grams: a light one explains a slow run. */
  cartridgeG?: number | null;
}

/**
 * A day at the track: where, how warm it was and which cartridges were in the box, so runs are
 * compared in the conditions they were run in rather than across them.
 */
export interface TrackDay {
  id: Id;
  /** Epoch milliseconds of the day. */
  at: number;
  venue: string;
  /** Air temperature, when somebody took it. */
  tempC: number | null;
  /** The cartridge batch or box, as printed on it. */
  cartridges: string;
  note: string;
}

/**
 * One drag figure for one version, from CFD, the wind tunnel or anything else, with the set-up it
 * came from so like is compared with like. The middle of a version's figures becomes its drag.
 */
export interface AeroResult {
  id: Id;
  versionId: Id;
  method: "cfd" | "tunnel" | "other";
  /** Air speed the figure is quoted at, in metres a second. */
  speedMs: number;
  /** Drag at that speed, in newtons. */
  dragN: number;
  /** Lift, when it was measured; negative is downforce. */
  liftN: number | null;
  /** Mesh, domain, tunnel and balance: whatever has to stay the same between versions. */
  setup: string;
  note: string;
  byId: Id;
  at: number;
}

/**
 * A test of how freely the car rolls. A roll-down releases the car from a ramp of known height and
 * measures how far it coasts: height over distance is its rolling friction, which is the one number
 * the race model otherwise has to assume. A spin test flicks one wheel and times it, to find the
 * wheel that drags.
 */
export interface FrictionTest {
  id: Id;
  kind: "rolldown" | "spin";
  versionId: Id | null;
  /** Roll-down: the drop from the release point to the floor, in millimetres. */
  heightMm: number | null;
  /** Roll-down: the distance from release to stop, along the ramp and the floor, in millimetres. */
  distanceMm: number | null;
  /** Spin: which wheel, in the team's words. */
  wheel: string;
  /** Spin: seconds from a firm flick to a stop. */
  seconds: number | null;
  note: string;
  byId: Id;
  at: number;
}

/** A dimension or mass taken off a made part or a finished car, against its CAD figure and the rules. */
export interface Measurement {
  id: Id;
  /** A spec rule key such as width_mm, or the team's own label when it is not a rule. */
  key: string;
  label: string;
  /** What CAD says it should be, when there is a figure. */
  nominal: number | null;
  measured: number;
  unit: "mm" | "g";
  carId: Id | null;
  partId: Id | null;
  stage: "made" | "finished" | "race";
  byId: Id;
  at: number;
}

/** A physical car the team built: the two it races and the one on the stand. */
export interface RaceCar {
  id: Id;
  /** "A", "B", "Display". */
  label: string;
  versionId: Id;
  status: "building" | "ready" | "raced" | "retired";
  note: string;
}

/** Something the judges receive about the car: a drawing, a render, the CAD files. */
export interface Deliverable {
  id: Id;
  kind: "drawing" | "render" | "cad" | "other";
  title: string;
  versionId: Id | null;
  status: "todo" | "draft" | "checked" | "final";
  ownerId: Id | null;
  /** Who checked it against the rules and the car, which is a different person from who made it. */
  checkedById: Id | null;
}

/** A page of what the team learned: written by hand, or filed by itself from a machining run. */
export interface HandbookPage {
  id: Id;
  title: string;
  body: string;
  /** Filed from a machining run rather than written. */
  auto: boolean;
  linked: LinkRef | null;
  byId: Id;
  at: number;
}

/** One go on the reaction trainer: milliseconds from lights out to the press, or a jump start. */
export interface StartTrial {
  id: Id;
  memberId: Id;
  /** Null when the press came before the lights went out. */
  ms: number | null;
  daysAgo: number;
}

/** What the team is racing for. */
export interface RaceGoals {
  /** The race time the team believes wins its next event, in seconds. */
  targetS: number;
  /** The design's own targets, drawn on the version trends: a mass to build to and a drag to beat. */
  massG?: number | null;
  dragN?: number | null;
}

/** Where a part of the car is on its way to the track (the path is in src/lib/build/model.ts). */
export type BuildStage = "design" | "cad" | "check" | "make" | "finish" | "fit" | "test";
/** How a part is made, which decides the stages it goes through. */
export type BuildProcess = "cnc" | "print" | "laser" | "hand" | "bought";
/** What kind of part it is: for the tips that apply to it, and for matching the parts of a 3D model. */
export type PartKind = "body" | "nose" | "frontWing" | "rearWing" | "wheels" | "axles" | "tether" | "pods" | "halo" | "helmet" | "livery" | "ballast" | "other";
/** Something outside the team a part can be waiting on. */
export type WaitKey = "machine" | "print" | "paint" | "glue" | "delivery" | "teacher";

export interface BuildPart {
  id: Id;
  name: string;
  kind: PartKind;
  /** How many the car carries, like four wheels. */
  count: number;
  process: BuildProcess;
  stage: BuildStage;
  /** The last stage is done as well: built, fitted and tested. */
  done: boolean;
  ownerId: Id | null;
  /** The one thing that happens next, in the team's own words. */
  next: string;
  waiting: { on: WaitKey; days: number } | null;
  /** What its owner is stuck on, in their words, until somebody helps. Empty when nothing is. */
  stuck: string;
  /** Weighed, in grams, every copy together. */
  massG: number | null;
  /** Every time it was weighed, newest first: the stages ask for a weighing after making and after finishing. */
  weighings?: { grams: number; stage: BuildStage; at: number; byId: Id }[];
  /** Days since anything changed on it. */
  idleDays: number;
  /**
   * The last stint parked on it: who, when, for how long and what they did. Its next step is in
   * `next`. It stands until somebody picks the part up again.
   */
  handover?: { byId: Id; at: number; minutes: number; did: string } | null;
}

/**
 * A stint of work someone has started: what they are on, and what they said they will have done by
 * the end of it. Ending it is "parking" it, with a note for whoever picks the part up next.
 */
export interface WorkSession {
  memberId: Id;
  partId: Id | null;
  /** The version on the car when it started, which is the one the work is for. */
  versionId?: Id | null;
  goal: string;
  /** When it started, in milliseconds since 1970. */
  startedAt: number;
}

export interface BuildLogEntry {
  id: Id;
  memberId: Id;
  partId: Id | null;
  daysAgo: number;
  minutes: number;
  text: string;
  /** The stage the work moved the part on to, if it did. */
  moved: BuildStage | null;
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
  /** What the support in kind would cost to buy, so it counts next to cash; null when nobody has priced it. */
  inKindValue?: number | null;
  obligations: Obligation[];
}

export interface BudgetLine {
  key: string;
  planned: number;
  actual: number;
}

export type EvidenceSection = "design_engineering" | "project_management" | "enterprise";

export interface LinkRef {
  type: "task" | "version" | "run" | "sponsor" | "checkin" | "milestone" | "part";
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
  /** A photo taken in a session, as a small JPEG data URL until uploads go to team storage (T15). */
  image?: string;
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
  /** When it was sent, in milliseconds since 1970; what unread counts are worked out from. */
  at?: number;
  body: string;
  card: LinkRef | null;
}

/** One line in the team's trail: who changed what, so nobody has to ask what moved while they were out. */
export interface ActivityEntry {
  id: Id;
  byId: Id;
  /** Short, human time like "09:12" or "2 days ago". */
  when: string;
  /** When it happened, in milliseconds since 1970, for "since you were last here". */
  at?: number;
  /** "commented" is a chat message, which teachers never read; "comment" is a comment on the work, which they do. */
  kind: "created" | "status" | "assigned" | "commented" | "comment" | "due" | "checkin" | "evidence" | "sponsor" | "nudge" | "spec" | "run" | "build" | "test";
  /** Already composed from `messages`, because the store owns no copy of its own. */
  text: string;
  link: LinkRef | null;
  /** The reason given with the change, in the words of whoever made it, when there was one. */
  why?: string;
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
  /** The physical car checked, for a practice scrutineering. */
  carId?: Id | null;
  /** Who did the checking, which is what makes it a record rather than a guess. */
  checkedById?: Id | null;
  /** Each rule as it was measured, so a failed practice says what to fix. */
  rules?: { key: string; measured: number | boolean | null; pass: boolean; penalty: number; unset?: boolean; unpriced?: boolean; near?: boolean }[];
  /** The rule set it was checked against, and what the car would have scored out of its starting points. */
  rulesetId?: string;
  score?: number;
  at?: number;
}

export interface ChecklistCriterion {
  title: string;
  /** Evidence sub-tag that satisfies it. */
  tag: string;
}

export interface Portfolio {
  key: string;
  section: EvidenceSection;
  /** The team's own page limit; 0 when it has not set one and the rule set's applies. */
  pages: number;
  /** The team typed the limit in from its own rules, over whatever the rule set says. */
  pagesByTeam?: boolean;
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

/** One phase of the marketing plan, in the order the enterprise judges read it. */
export type MarketingPhase = "awareness" | "engagement" | "sponsorship" | "event";

export interface MarketingObjective {
  id: Id;
  phase: MarketingPhase;
  title: string;
  /** How success is measured, in the team's words: "500 followers by week 10". */
  measure: string;
  done: boolean;
  ownerId: Id | null;
}

/** A week of figures for one channel, typed in from the channel's own insights or imported. */
export interface ChannelWeek {
  week: number;
  followers: number;
  reach: number;
  posts: number;
  /** Likes, comments, saves and shares added up, which is what the channel calls engagement. */
  interactions: number;
}

/** A social channel the team runs, distinct from a chat channel inside the workspace. */
export interface SocialChannel {
  id: Id;
  name: string;
  handle: string;
  weeks: ChannelWeek[];
}

export type PostKind = "build" | "team" | "sponsor" | "event" | "behind";
export type PostStatus = "idea" | "drafted" | "scheduled" | "posted";

export interface Post {
  id: Id;
  channelId: Id;
  title: string;
  kind: PostKind;
  status: PostStatus;
  /** Days from today; negative is already published. */
  dayOffset: number;
  ownerId: Id | null;
  sponsorId: Id | null;
  /** Filled in once it is posted, from the channel's insights. */
  reach?: number;
  interactions?: number;
  /** Share of its views from people who do not follow the team yet, 0 to 100: growth, where followers are only size. */
  nonFollowerPct?: number;
}

export interface Marketing {
  objectives: MarketingObjective[];
  channels: SocialChannel[];
  posts: Post[];
  /** Posts per week the plan promised. */
  cadence: number;
}

export interface Season {
  team: { id: Id; name: string; prefix: string; className: string; inviteCode: string; event: { name: string; daysOut: number; deadlineDaysOut: number; /** False while a new team's event is still a placeholder, until the season is set up. Older seasons leave it out. */ set?: boolean };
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
  /** Timed runs down the track, newest first. */
  trackRuns: TrackRun[];
  /** Goes on the reaction trainer, newest first. */
  starts: StartTrial[];
  race: RaceGoals;
  /** The car being built now, part by part. */
  build: { versionId: Id; parts: BuildPart[] };
  /** Work logged against the car, newest first. */
  buildLog: BuildLogEntry[];
  /** Stints of work under way now, at most one each. */
  sessions: WorkSession[];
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
  marketing: Marketing;
  /** Teachers asked to join and not yet signed in. */
  teacherInvites: { email: string; when: string }[];
  /** Exam weeks and holidays, in the "8 Oct" form the rest of the app writes dates in. */
  blackouts: Blackout[];
  /** How the team is working through the playbook. */
  playbook: PlaybookState;
  /** Days at the track, newest first. */
  trackDays: TrackDay[];
  /** Drag figures per version, newest first. */
  aero: AeroResult[];
  /** Roll-downs and spin tests, newest first. */
  frictionTests: FrictionTest[];
  /** Dimensions and masses taken off made parts and finished cars, newest first. */
  measurements: Measurement[];
  /** The physical cars. */
  cars: RaceCar[];
  /** Drawings, renders and CAD files for the judges. */
  deliverables: Deliverable[];
  /** What the team learned, newest first. */
  handbook: HandbookPage[];
  /** The pre-event checklist's ticked items, by key. */
  preEvent: string[];
  /** The rule set the team races under, the figures it typed in from its own copy, and who checked them. */
  rules: TeamRules;
  /** The judged talk, part by part, in the order it is given. */
  talk: TalkPart[];
  /** Timed run-throughs of the talk, newest first. */
  rehearsals: Rehearsal[];
  /** Questions the judges may ask in the interviews, and who answers each. */
  questions: JudgeQuestion[];
  /** What goes on the stand, run like a second build. */
  standItems: StandItem[];
  /** The hand-carry list for the stand, ticked on the way out and on the way home. */
  packing: PackingItem[];
  /** The talk's time limit, the stand's frame and its risk assessment. */
  pitch: PitchMeta;
  /** The team's look, which the car, the stand, the talk and every document follow. */
  identity: Identity;
  /** Who holds each of the five jobs every team has, and who could step in for them. */
  cover: JobCover[];
  /** Timed wheel changes, newest first. */
  wheelChanges: WheelChange[];
  /** What the team says about its work, beside the work: on a task, a part, a car version or a run. */
  comments: Comment[];
}

/**
 * A comment on a piece of work, read by everyone on the team, teachers and mentors included, which
 * is why the team's discussion of the work lives here and not in chat. The first comment on
 * something starts a thread; replies point back at it.
 */
export interface Comment {
  id: Id;
  /** What it is about. */
  on: LinkRef;
  /** A point on the 3D car, in the model's own space, when the comment is pinned to one. */
  pin?: { point: [number, number, number]; normal: [number, number, number] } | null;
  /** The thread's first comment, when this is a reply. */
  replyTo?: Id | null;
  authorId: Id;
  body: string;
  /** People named with @, who are asked to read it. */
  mentions: Id[];
  /** When it was written, in milliseconds since 1970. */
  at: number;
  /** A thread someone marked done, on its first comment. */
  resolved?: { byId: Id; at: number } | null;
  /** The task made from it, when it was turned into work. */
  taskId?: Id | null;
}

/** One wheel off and back on, timed: practice for the pit-stop challenge. */
export interface WheelChange {
  id: Id;
  memberId: Id;
  seconds: number;
  at: number;
}

/** The five jobs every team has; one person can hold several. */
export type TeamJob = "manager" | "design" | "manufacturing" | "graphics" | "resources";

export interface JobCover {
  job: TeamJob;
  holderId: Id | null;
  backupId: Id | null;
}

/** What a part of the talk answers for the judges, so the outline covers every area they score. */
export type TalkArea = "team" | "design" | "testing" | "making" | "enterprise" | "management" | "sustainability" | "close";

export interface TalkPart {
  id: Id;
  title: string;
  area: TalkArea;
  speakerId: Id | null;
  /** How long it should take, in seconds. */
  seconds: number;
  /** What it must get across, in the speaker's own words: prompts, never a script to read. */
  notes: string;
}

export interface Rehearsal {
  id: Id;
  at: number;
  /** Seconds each part took, by part id. */
  parts: Record<Id, number>;
  totalS: number;
  /** Who watched: the team, a teacher, a sponsor, a class. */
  audience: string;
  feedback: string;
  byId: Id;
}

/** The judged interviews: one for each portfolio and one at the stand. */
export type Interview = "engineering" | "enterprise" | "management" | "stand";

export interface JudgeQuestion {
  id: Id;
  interview: Interview;
  question: string;
  ownerId: Id | null;
  /** What a good answer covers, as prompts. */
  points: string;
  /** When its owner last answered it out loud; null until they have. */
  practisedAt: number | null;
  /** How sure the owner is of it: 0 not yet, 3 solid. */
  confidence: 0 | 1 | 2 | 3;
}

export interface StandItem {
  id: Id;
  title: string;
  kind: "panel" | "screen" | "model" | "interactive" | "structure" | "other";
  ownerId: Id | null;
  status: "idea" | "designing" | "making" | "ready";
  /** What it should cost, in the team's currency. */
  cost: number;
  notes: string;
}

export interface PackingItem {
  id: Id;
  label: string;
  packed: boolean;
}

export interface PitchMeta {
  /** The talk's limit in seconds, from the event's own rules. */
  talkLimitS: number;
  /** The organiser's frame for the stand, in millimetres, as the event gives it. */
  frameMm: { width: number | null; depth: number | null; height: number | null };
  /** The risk assessment and method statement for building the stand is written. */
  riskAssessment: boolean;
}

export interface Identity {
  /** The team's colours, main one first. */
  colours: { id: Id; name: string; hex: string; use: string }[];
  fonts: { heading: string; body: string };
  /** One line that says what the team is about. */
  tagline: string;
  /** Where the logo and its versions are kept. */
  logoNote: string;
  /** Which of the car, the stand, the documents and the rest follow the look, by key. */
  follows: Record<string, boolean>;
}

/** A figure a team typed in from its own copy of the rules, over the rule set's value. */
export interface RuleOverride {
  /** Null takes the limit away; absent keeps the rule set's. */
  min?: number | null;
  max?: number | null;
  /** Points per unit for a measurement, or for a declaration the points it costs. */
  penalty?: number | null;
  clause?: string;
  critical?: boolean;
}

export interface TeamRules {
  /** The rule set chosen by id, or null to follow the newest one for the team's class. */
  rulesetId: string | null;
  /** By rule set id, then rule key, so figures typed for one set survive trying another. */
  overrides: Record<string, Record<string, RuleOverride>>;
  /** Who checked a set's values against the team's own copy of the rules, which copy and when. Changing a value clears it. */
  confirmed: { rulesetId: string; byId: Id; at: number; document: string } | null;
}

/** The team's own settings for the playbook: what is behind them, what they chose to leave out, how much time they have. */
export interface PlaybookState {
  /** Steps finished before the team kept them here, or left out on purpose. Steps with tasks need no mark. */
  marks: Record<string, "done" | "skip">;
  /** Hours each person can give in a normal week. Plans are checked against it. */
  hoursPerWeek: number;
  /** Set up from the start of a season, or part of the way through one. */
  stage: "starting" | "underway";
  /** Include the steps that winning teams add. */
  stretch: boolean;
}

export interface Blackout {
  id: Id;
  from: string;
  to: string;
  reason: string;
}
