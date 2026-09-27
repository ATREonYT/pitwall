import type { Season } from "@/lib/season/types";

const DAY = 86_400_000;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function isoDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function label(date: Date): string {
  return `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]}`;
}

/**
 * The example season rides the real calendar: today is today, and the team is in week 6 of 14, so
 * the timeline, the countdowns and every date on screen stay honest however long this sits unused.
 */
function anchor() {
  const now = new Date();
  const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const mondayOffset = (today.getUTCDay() + 6) % 7;
  const thisMonday = new Date(today.getTime() - mondayOffset * DAY);
  return { today, start: new Date(thisMonday.getTime() - 5 * 7 * DAY), mondayOffset };
}

const ANCHOR = anchor();
/** A date `days` before today, written the way the product writes dates. */
const ago = (days: number) => label(new Date(ANCHOR.today.getTime() - days * DAY));
/** A date `days` after today. */
const ahead = (days: number) => label(new Date(ANCHOR.today.getTime() + days * DAY));
/** The afternoon `days` ago, in epoch milliseconds, for records that keep a real time. */
const at = (days: number) => ANCHOR.today.getTime() - days * DAY + 15.5 * 3_600_000;
/** A time of day `days` ago, in epoch milliseconds, never later than now. */
const clock = (days: number, hour: number, minute: number) => Math.min(Date.now() - 60_000 * (days + 1), ANCHOR.today.getTime() - days * DAY + (hour * 60 + minute) * 60_000);
/** Where Noa pinned the comment: the outer face of the front wing's endplate, in the viewer's own space for car-v4. */
const FRONT_WING_PIN = { point: [-0.4403, -0.1079, 0.1462] as [number, number, number], normal: [0, 0, 1] as [number, number, number] };
/** The regional final is on the Saturday of week 14, the last week of the season. */
const EVENT_DAYS = 8 * 7 + 5 - ANCHOR.mondayOffset;
/** Portfolios are uploaded by the Friday of week 12, a fortnight before it. */
const DEADLINE_DAYS = 6 * 7 + 4 - ANCHOR.mondayOffset;


const BLACKOUTS = [
  { id: "b1", from: ahead(4), to: ahead(6), reason: "Maths exam" },
  { id: "b2", from: ahead(25), to: ahead(29), reason: "Mock exams" },
];

/**
 * The example season: Falcon Racing, week 6 of 14, with the regional final on the last Saturday. Every id
 * here is referenced somewhere else here, so the screens can link to each other.
 */
export function exampleSeason(): Season {
  return {
    team: { id: "team-fr", name: "Falcon Racing", prefix: "FR", className: "Professional", inviteCode: "H7K2QX", event: { name: "Regional final", daysOut: EVENT_DAYS, deadlineDaysOut: DEADLINE_DAYS }, startDate: isoDay(ANCHOR.start), today: isoDay(ANCHOR.today), week: 6, totalWeeks: 14, fundraisingTarget: 3000 },
    me: "u-alex",
    members: [
      { id: "u-alex", name: "Alex", email: "alex@example.com", role: "manager", job: "Team manager", joinedWeek: 1 },
      { id: "u-noa", name: "Noa", email: "noa@example.com", role: "member", job: "Design engineer", joinedWeek: 1 },
      { id: "u-maya", name: "Maya", email: "maya@example.com", role: "member", job: "Manufacturing", joinedWeek: 1 },
      { id: "u-dan", name: "Dan", email: "dan@example.com", role: "member", job: "Marketing and sponsorship", joinedWeek: 2 },
    ],
    milestones: [
      { id: "m-kickoff", title: "Kick-off", ownerRole: "Team manager", ownerId: "u-alex", start: 1, end: 1, bufferWeeks: 0, dependsOn: [], critical: false, point: true, phase: "setup" },
      { id: "m-concept", title: "Concept chosen", ownerRole: "Design", ownerId: "u-noa", start: 1, end: 2, bufferWeeks: 1, dependsOn: ["m-kickoff"], critical: false, phase: "concept" },
      { id: "m-cfd", title: "CFD iterations", ownerRole: "Design", ownerId: "u-noa", start: 3, end: 5, bufferWeeks: 1, dependsOn: ["m-concept"], critical: true, phase: "design" },
      { id: "m-cadfreeze", title: "CAD freeze", ownerRole: "Design", ownerId: "u-noa", start: 6, end: 6, bufferWeeks: 1, dependsOn: ["m-cfd"], critical: true, phase: "design", playId: "cad-freeze" },
      { id: "m-cncbooked", title: "CNC booked", ownerRole: "Manufacturing", ownerId: "u-maya", start: 5, end: 6, bufferWeeks: 0, dependsOn: [], critical: false, phase: "make" },
      { id: "m-machining", title: "Machining", ownerRole: "Manufacturing", ownerId: "u-maya", start: 7, end: 8, bufferWeeks: 2, dependsOn: ["m-cadfreeze", "m-cncbooked"], critical: true, phase: "make" },
      { id: "m-cars", title: "Cars finished", ownerRole: "Manufacturing", ownerId: "u-maya", start: 9, end: 10, bufferWeeks: 1, dependsOn: ["m-machining"], critical: true, phase: "make" },
      { id: "m-testing", title: "Testing complete", ownerRole: "Test", ownerId: "u-maya", start: 10, end: 11, bufferWeeks: 1, dependsOn: ["m-cars"], critical: true, phase: "test" },
      { id: "m-portfolio", title: "Portfolio draft", ownerRole: "Marketing", ownerId: "u-dan", start: 9, end: 11, bufferWeeks: 1, dependsOn: ["m-testing"], critical: false, phase: "portfolio" },
      { id: "m-sponsor", title: "Sponsorship 50 %", ownerRole: "Marketing", ownerId: "u-dan", start: 4, end: 9, bufferWeeks: 0, dependsOn: [], critical: false, phase: "identity" },
      { id: "m-submission", title: "Digital submission", ownerRole: "Team manager", ownerId: "u-alex", start: 12, end: 12, bufferWeeks: 0, dependsOn: ["m-portfolio", "m-testing"], critical: true, point: true, phase: "portfolio", playId: "submit" },
    ],
    tasks: [
      { id: "t-1", key: "FR-12", title: "Book the CNC slot for body v4", description: "Northgate's router. Ask for the Tuesday 13:00 slot; the buffer ends week 9.", status: "todo", assigneeId: "u-alex", milestoneId: "m-cncbooked", estimateMin: 20, dueInDays: 1, priority: 3, blockedBy: [], idleDays: 1, threadId: "ch-th-fr12", playId: "book-machine" },
      { id: "t-2", key: "FR-14", title: "Upload the wing bracket STL", description: "Export from the v4 assembly at 0.05 mm chord tolerance.", status: "todo", assigneeId: "u-alex", milestoneId: "m-cadfreeze", estimateMin: 15, dueInDays: 2, priority: 2, blockedBy: [], idleDays: 2, threadId: null, playId: "wheels-wings" },
      { id: "t-3", key: "FR-15", title: "Run CFD on v4 rear wing", description: "Three angles, same mesh as v3 so the numbers compare.", status: "doing", assigneeId: "u-noa", milestoneId: "m-cfd", estimateMin: 90, dueInDays: 3, priority: 3, blockedBy: [], idleDays: 0, threadId: "ch-th-v4", playId: "cfd" },
      { id: "t-4", key: "FR-16", title: "Photograph the test rig for evidence", description: "Wide shot plus the sensor mount. Tag design engineering, testing.", status: "todo", assigneeId: "u-maya", milestoneId: "m-testing", estimateMin: 10, dueInDays: 4, priority: 1, blockedBy: [], idleDays: 3, threadId: null, playId: "test-evidence" },
      { id: "t-5", key: "FR-9", title: "Machine the body", description: "Two bodies, A and B. Toolpath tp-4 after the foam dry run.", status: "blocked", assigneeId: "u-noa", milestoneId: "m-machining", estimateMin: 180, dueInDays: 8, priority: 3, blockedBy: ["t-1"], idleDays: 4, threadId: "ch-th-fr9", playId: "machine-body" },
      { id: "t-6", key: "FR-17", title: "Draft the sponsor thank-you letter", description: "", status: "todo", assigneeId: null, milestoneId: "m-sponsor", estimateMin: 30, dueInDays: 6, priority: 1, blockedBy: [], idleDays: 6, threadId: null },
      { id: "t-7", key: "FR-13", title: "Compare v3 and v4 drag", description: "Same test protocol, note the mass difference.", status: "doing", assigneeId: "u-dan", milestoneId: "m-cfd", estimateMin: 45, dueInDays: 2, priority: 2, blockedBy: [], idleDays: 8, threadId: "ch-th-v4", playId: "iterate" },
      { id: "t-8", key: "FR-3", title: "Write the project charter", description: "", status: "done", assigneeId: "u-alex", milestoneId: "m-kickoff", estimateMin: 120, dueInDays: -30, priority: 2, blockedBy: [], idleDays: 30, doneWeek: 2, threadId: null, playId: "project-charter" },
      { id: "t-9", key: "FR-6", title: "Sponsor pack v2", description: "", status: "done", assigneeId: "u-maya", milestoneId: "m-sponsor", estimateMin: 240, dueInDays: -9, priority: 2, blockedBy: [], idleDays: 9, doneWeek: 5, threadId: null, playId: "sponsor-pack" },
      { id: "t-10", key: "FR-8", title: "Order model blocks", description: "", status: "done", assigneeId: "u-dan", milestoneId: "m-machining", estimateMin: 15, dueInDays: -12, priority: 1, blockedBy: [], idleDays: 12, doneWeek: 4, threadId: null, playId: "order-blocks" },
      { id: "t-11", key: "FR-18", title: "Portfolio: resource plan section", description: "", status: "todo", assigneeId: null, milestoneId: "m-portfolio", estimateMin: 60, dueInDays: 20, priority: 2, blockedBy: [], idleDays: 2, threadId: null, playId: "pm-evidence" },
      { id: "t-12", key: "FR-19", title: "Portfolio: communication plan", description: "", status: "todo", assigneeId: null, milestoneId: "m-portfolio", estimateMin: 45, dueInDays: 20, priority: 2, blockedBy: [], idleDays: 2, threadId: null, playId: "pm-evidence" },
      { id: "t-13", key: "FR-20", title: "Portfolio: change log", description: "", status: "todo", assigneeId: null, milestoneId: "m-portfolio", estimateMin: 30, dueInDays: 22, priority: 1, blockedBy: [], idleDays: 2, threadId: null, playId: "pm-evidence" },
      { id: "t-14", key: "FR-11", title: "Dry run tp-4 on foam", description: "", status: "todo", assigneeId: "u-dan", milestoneId: "m-machining", estimateMin: 60, dueInDays: 3, priority: 2, blockedBy: [], idleDays: 0, threadId: null, playId: "dry-run" },
      { id: "t-15", key: "FR-10", title: "Log the drag numbers for v4", description: "", status: "todo", assigneeId: "u-alex", milestoneId: "m-cfd", estimateMin: 10, dueInDays: 7, priority: 1, blockedBy: ["t-3"], idleDays: 1, threadId: null, playId: "iterate" },
    ],
    versions: [
      { id: "v4", name: "v4-front-wing", byId: "u-noa", date: ago(6), source: "onshape", massG: 49.1, dragN: 0.142, bestS: 1.198, decision: "Keep for CNC", why: "Front wing at +2 degrees gained 0.009 N over v3 with 0.7 g added. Rear unchanged.", changelog: "Front wing +2 degrees, nose fillet 3 mm", parts: 14, bboxMm: { length: 210.0, width: 65.0, height: 58.0 }, threadId: "ch-th-v4" },
      { id: "v3", name: "v3-slim-nose", byId: "u-noa", date: ago(13), source: "upload", massG: 48.4, dragN: 0.151, bestS: 1.212, decision: "Superseded", why: "Nose too fragile at the tip; two broke on the rig.", changelog: "Nose narrowed 4 mm", parts: 13, bboxMm: { length: 210.0, width: 65.0, height: 57.0 }, threadId: null },
      { id: "v2", name: "v2-shroud", byId: "u-dan", date: ago(20), source: "upload", massG: 50.2, dragN: 0.158, bestS: 1.231, decision: "Superseded", why: "Shroud adds 1.8 g without enough drag gain.", changelog: "Rear wheel shroud", parts: 15, bboxMm: { length: 210.0, width: 66.0, height: 60.0 }, threadId: null },
      { id: "v1", name: "v1-baseline", byId: "u-alex", date: ago(29), source: "fusion", massG: 52.0, dragN: 0.171, bestS: 1.262, decision: "Baseline", why: "Straight from the template block.", changelog: "Baseline", parts: 11, bboxMm: { length: 210.0, width: 68.0, height: 62.0 }, threadId: null },
    ],
    runs: [
      { id: "run-3", versionId: "v4", toolpath: "tp-3", machine: "CNC router", result: "failed", error: "Tool broke at the rear wing root", fix: "Slower plunge rate, 0.6 mm stepover", date: ago(7) },
      { id: "run-4", versionId: "v4", toolpath: "tp-4", machine: "CNC router", result: "ok", error: "", fix: "", date: ago(5) },
    ],
    // The gate's times: every version's best run is the best time its record quotes.
    trackRuns: [
      { id: "tr-18", versionId: "v4", daysAgo: 2, timeS: 1.201, reactionS: 0.188, starterId: "u-alex", note: "", sessionId: "td-4", lane: "1", carId: "car-a" },
      { id: "tr-17", versionId: "v4", daysAgo: 2, timeS: 1.224, reactionS: 0.194, starterId: "u-alex", note: "Rear guide rubbing; reseated after this run", sessionId: "td-4", lane: "2", carId: "car-a" },
      { id: "tr-16", versionId: "v4", daysAgo: 2, timeS: 1.198, reactionS: 0.186, starterId: "u-alex", note: "Fresh cartridge from the new box", sessionId: "td-4", lane: "1", carId: "car-a" },
      { id: "tr-15", versionId: "v4", daysAgo: 3, timeS: 1.205, reactionS: 0.168, starterId: "u-maya", note: "", sessionId: "td-3", lane: "2", carId: "car-a" },
      { id: "tr-14", versionId: "v4", daysAgo: 3, timeS: 1.211, reactionS: 0.171, starterId: "u-maya", note: "New box of cartridges", sessionId: "td-3", lane: "1", carId: "car-a" },
      { id: "tr-13", versionId: "v4", daysAgo: 3, timeS: 1.203, reactionS: 0.165, starterId: "u-maya", note: "", sessionId: "td-3", lane: "2", carId: "car-a" },
      { id: "tr-12", versionId: "v3", daysAgo: 9, timeS: 1.219, reactionS: 0.183, starterId: "u-alex", note: "", sessionId: "td-2", lane: "1", carId: "car-d" },
      { id: "tr-11", versionId: "v3", daysAgo: 9, timeS: 1.212, reactionS: 0.179, starterId: "u-alex", note: "", sessionId: "td-2", lane: "2", carId: "car-d" },
      { id: "tr-10", versionId: "v3", daysAgo: 9, timeS: 1.226, reactionS: 0.19, starterId: "u-alex", note: "", sessionId: "td-2", lane: "1", carId: "car-d" },
      { id: "tr-9", versionId: "v3", daysAgo: 10, timeS: 1.231, reactionS: null, starterId: null, note: "Nose tip chipped on the stop", sessionId: "td-1", lane: "2", carId: "car-d" },
      { id: "tr-8", versionId: "v3", daysAgo: 10, timeS: 1.215, reactionS: 0.172, starterId: "u-maya", note: "", sessionId: "td-1", lane: "1", carId: "car-d" },
      { id: "tr-7", versionId: "v3", daysAgo: 10, timeS: 1.221, reactionS: 0.176, starterId: "u-maya", note: "", sessionId: "td-1", lane: "2", carId: "car-d" },
      { id: "tr-6", versionId: "v2", daysAgo: 17, timeS: 1.238, reactionS: 0.192, starterId: "u-alex", note: "" },
      { id: "tr-5", versionId: "v2", daysAgo: 17, timeS: 1.231, reactionS: 0.185, starterId: "u-alex", note: "" },
      { id: "tr-4", versionId: "v2", daysAgo: 18, timeS: 1.244, reactionS: 0.198, starterId: "u-alex", note: "" },
      { id: "tr-3", versionId: "v1", daysAgo: 26, timeS: 1.27, reactionS: 0.205, starterId: "u-alex", note: "" },
      { id: "tr-2", versionId: "v1", daysAgo: 26, timeS: 1.262, reactionS: 0.199, starterId: "u-alex", note: "" },
      { id: "tr-1", versionId: "v1", daysAgo: 27, timeS: 1.281, reactionS: null, starterId: null, note: "First run: launcher pin not seated" },
    ],
    // The reaction trainer, in milliseconds; null is a jump start.
    starts: [
      { id: "st-24", memberId: "u-maya", ms: 162, daysAgo: 1 },
      { id: "st-23", memberId: "u-maya", ms: 171, daysAgo: 1 },
      { id: "st-22", memberId: "u-maya", ms: null, daysAgo: 1 },
      { id: "st-21", memberId: "u-maya", ms: 158, daysAgo: 1 },
      { id: "st-20", memberId: "u-dan", ms: 183, daysAgo: 1 },
      { id: "st-19", memberId: "u-dan", ms: 176, daysAgo: 1 },
      { id: "st-18", memberId: "u-dan", ms: 190, daysAgo: 1 },
      { id: "st-17", memberId: "u-alex", ms: 188, daysAgo: 2 },
      { id: "st-16", memberId: "u-alex", ms: 195, daysAgo: 2 },
      { id: "st-15", memberId: "u-alex", ms: 181, daysAgo: 2 },
      { id: "st-14", memberId: "u-noa", ms: 214, daysAgo: 2 },
      { id: "st-13", memberId: "u-noa", ms: 205, daysAgo: 2 },
      { id: "st-12", memberId: "u-noa", ms: 221, daysAgo: 2 },
      { id: "st-11", memberId: "u-maya", ms: 176, daysAgo: 4 },
      { id: "st-10", memberId: "u-maya", ms: 165, daysAgo: 4 },
      { id: "st-9", memberId: "u-maya", ms: 169, daysAgo: 4 },
      { id: "st-8", memberId: "u-alex", ms: 202, daysAgo: 4 },
      { id: "st-7", memberId: "u-alex", ms: 190, daysAgo: 4 },
      { id: "st-6", memberId: "u-alex", ms: 186, daysAgo: 4 },
      { id: "st-5", memberId: "u-dan", ms: null, daysAgo: 5 },
      { id: "st-4", memberId: "u-dan", ms: 179, daysAgo: 5 },
      { id: "st-3", memberId: "u-dan", ms: 185, daysAgo: 5 },
      { id: "st-2", memberId: "u-noa", ms: 199, daysAgo: 5 },
      { id: "st-1", memberId: "u-noa", ms: 230, daysAgo: 5 },
    ],
    race: { targetS: 1.15, massG: 48.3, dragN: 0.135 },
    // The race car being built from v4 in CAD-freeze week: the body waits for its CNC slot, the
    // front wing is printing, the wheels are being finished, and the tether guides have no owner.
    build: {
      versionId: "v4",
      parts: [
        { id: "bp-body", name: "Body", kind: "body", count: 1, process: "cnc", stage: "check", done: false, ownerId: "u-noa", next: "Check the wall round the cartridge chamber before the CNC slot", waiting: null, stuck: "", massG: 31.4, weighings: [{ grams: 31.4, stage: "check", at: at(1), byId: "u-noa" }], idleDays: 1 },
        { id: "bp-front-wing", name: "Front wing", kind: "frontWing", count: 1, process: "print", stage: "make", done: false, ownerId: "u-noa", next: "Pick up the resin print and cure it", waiting: { on: "print", days: 1 }, stuck: "", massG: null, idleDays: 0 },
        { id: "bp-rear-wing", name: "Rear wing", kind: "rearWing", count: 1, process: "print", stage: "cad", done: false, ownerId: "u-noa", next: "Stiffen the endplates: the last one flexed on the rig", waiting: null, stuck: "", massG: null, idleDays: 3 },
        { id: "bp-wheels", name: "Wheels", kind: "wheels", count: 4, process: "print", stage: "finish", done: false, ownerId: "u-maya", next: "Spin each wheel on its axle and set aside any that wobble", waiting: null, stuck: "The bearings will not press into two of the wheels: the seats came out tight", massG: 5.2, weighings: [{ grams: 5.2, stage: "finish", at: at(0), byId: "u-maya" }, { grams: 5.6, stage: "make", at: at(2), byId: "u-maya" }], idleDays: 0 },
        { id: "bp-axles", name: "Axles and bearings", kind: "axles", count: 2, process: "bought", stage: "make", done: false, ownerId: "u-maya", next: "Cut both axles to length and take the burr off the ends", waiting: { on: "delivery", days: 4 }, stuck: "", massG: null, idleDays: 4 },
        { id: "bp-tether", name: "Tether line guides", kind: "tether", count: 2, process: "bought", stage: "check", done: false, ownerId: null, next: "Check the line runs through both guides without touching the body", waiting: null, stuck: "", massG: 0.62, weighings: [{ grams: 0.62, stage: "check", at: at(9), byId: "u-maya" }], idleDays: 9 },
        { id: "bp-halo", name: "Halo", kind: "halo", count: 1, process: "print", stage: "cad", done: false, ownerId: "u-alex", next: "Model it at the size the rules give", waiting: null, stuck: "", massG: null, idleDays: 5 },
        { id: "bp-helmet", name: "Driver helmet", kind: "helmet", count: 1, process: "print", stage: "design", done: false, ownerId: "u-dan", next: "Sketch the helmet in the team colours", waiting: null, stuck: "", massG: null, idleDays: 6 },
        { id: "bp-livery", name: "Livery and decals", kind: "livery", count: 1, process: "hand", stage: "design", done: false, ownerId: "u-dan", next: "Send the decal artwork to the printer by Friday", waiting: null, stuck: "", massG: null, idleDays: 2 },
      ],
    },
    // Noa is at the printer now, and said what she would have done by the end of it.
    sessions: [{ memberId: "u-noa", partId: "bp-front-wing", goal: "Supports off and the wing cured", startedAt: Date.now() - 35 * 60_000 }],
    buildLog: [
      { id: "bl-1", memberId: "u-noa", partId: "bp-front-wing", daysAgo: 0, minutes: 45, text: "Set the front wing printing, supports on the underside", moved: "make" },
      { id: "bl-2", memberId: "u-maya", partId: "bp-wheels", daysAgo: 0, minutes: 35, text: "Sanded all four wheels to 400 grit", moved: "finish" },
      { id: "bl-3", memberId: "u-noa", partId: "bp-body", daysAgo: 1, minutes: 60, text: "Moved the body to the checks: CAD frozen at v4", moved: "check" },
      { id: "bl-4", memberId: "u-dan", partId: "bp-livery", daysAgo: 2, minutes: 40, text: "First pass at the livery, two colourways", moved: null },
      { id: "bl-5", memberId: "u-maya", partId: "bp-wheels", daysAgo: 2, minutes: 50, text: "Printed the second set of wheels; the first set was oval", moved: null },
      { id: "bl-6", memberId: "u-alex", partId: null, daysAgo: 3, minutes: 30, text: "Booked the CNC for Thursday of week 8", moved: null },
      { id: "bl-7", memberId: "u-noa", partId: "bp-rear-wing", daysAgo: 3, minutes: 55, text: "Rear wing in CFD: endplate flex shows up at 20 m/s", moved: null },
      { id: "bl-8", memberId: "u-maya", partId: "bp-axles", daysAgo: 4, minutes: 20, text: "Ordered axles and bearings", moved: "make" },
      { id: "bl-9", memberId: "u-alex", partId: "bp-halo", daysAgo: 5, minutes: 30, text: "Halo sketches from the rules drawing", moved: "cad" },
      { id: "bl-10", memberId: "u-dan", partId: "bp-helmet", daysAgo: 6, minutes: 25, text: "Helmet ideas on the board", moved: null },
      { id: "bl-11", memberId: "u-noa", partId: "bp-front-wing", daysAgo: 7, minutes: 70, text: "Front wing at +2 degrees, three CFD runs", moved: null },
      { id: "bl-12", memberId: "u-maya", partId: "bp-wheels", daysAgo: 8, minutes: 45, text: "Wheel CAD checked against the axle", moved: "make" },
      { id: "bl-13", memberId: "u-alex", partId: null, daysAgo: 10, minutes: 40, text: "Build list written, an owner on every part but the guides", moved: null },
      { id: "bl-14", memberId: "u-noa", partId: "bp-body", daysAgo: 11, minutes: 90, text: "Nose fillet 3 mm, re-ran CFD", moved: null },
      { id: "bl-15", memberId: "u-maya", partId: "bp-wheels", daysAgo: 12, minutes: 40, text: "Wheel profile modelled", moved: "cad" },
    ],
    bookings: [
      { id: "b-1", machine: "3D printer", week: 6, day: 0, startHour: 10, hours: 2, label: "Wing brackets", memberId: "u-dan", versionId: "v4" },
      { id: "b-2", machine: "CNC router", week: 12, day: 1, startHour: 13, hours: 2, label: "Body v4, cars A and B", memberId: "u-noa", versionId: "v4" },
      { id: "b-3", machine: "Test track", week: 6, day: 3, startHour: 14, hours: 2, label: "Runs 13 to 18", memberId: "u-maya", versionId: "v4" },
    ],
    sponsors: [
      { id: "s-1", name: "Northgate Tools", contact: "Priya S.", stage: "received", amount: 800, inKind: "", obligations: [{ label: "Logo on car", done: true }, { label: "Pit display", done: true }, { label: "Instagram post", done: true }, { label: "Thank-you letter", done: false }, { label: "Portfolio mention", done: false }] },
      { id: "s-2", name: "Harbour Print", contact: "Tom L.", stage: "received", amount: 0, inKind: "Pit display print", inKindValue: 120, obligations: [{ label: "Logo on car", done: true }, { label: "Pit display", done: true }, { label: "Thank-you letter", done: false }, { label: "Portfolio mention", done: false }] },
      { id: "s-3", name: "Fenwick Engineering", contact: "Ravi K.", stage: "pledged", amount: 1200, inKind: "", obligations: [{ label: "Logo on car", done: false }, { label: "Pit display", done: false }, { label: "Instagram post", done: false }, { label: "Thank-you letter", done: false }, { label: "Portfolio mention", done: false }] },
      { id: "s-4", name: "Corner Bakery", contact: "Ella M.", stage: "contacted", amount: 150, inKind: "", obligations: [{ label: "Logo on car", done: false }, { label: "Thank-you letter", done: false }, { label: "Portfolio mention", done: false }] },
      { id: "s-5", name: "Ridge Composites", contact: "Sam O.", stage: "prospect", amount: 0, inKind: "Carbon offcuts", obligations: [{ label: "Logo on car", done: false }, { label: "Pit display", done: false }, { label: "Portfolio mention", done: false }] },
    ],
    budget: [
      { key: "registration", planned: 250, actual: 250 },
      { key: "materials", planned: 400, actual: 312 },
      { key: "machining", planned: 600, actual: 380 },
      { key: "travel", planned: 900, actual: 0 },
      { key: "accommodation", planned: 500, actual: 0 },
      { key: "pit", planned: 350, actual: 120 },
      { key: "uniforms", planned: 300, actual: 300 },
      { key: "other", planned: 100, actual: 42 },
    ],
    evidence: [
      { id: "e-1", type: "decision", title: "Keep v4 for CNC", section: "design_engineering", when: ago(6), byId: "u-alex", linked: { type: "version", id: "v4" } },
      { id: "e-2", type: "photo", title: "Test rig, run 14", section: "design_engineering", when: ago(7), byId: "u-maya", linked: { type: "task", id: "t-4" } },
      { id: "e-3", type: "note", title: "Toolpath tp-3 failed at the rear wing root", section: "design_engineering", when: ago(7), byId: "u-noa", linked: { type: "run", id: "run-3" } },
      { id: "e-4", type: "file", title: "Sponsor pack v2.pdf", section: "enterprise", when: ago(9), byId: "u-maya", linked: { type: "task", id: "t-9" } },
      { id: "e-5", type: "decision", title: "Weekly check-in, week 5", section: "project_management", when: ago(10), byId: "u-alex", linked: { type: "checkin", id: "c-5" } },
      { id: "e-6", type: "photo", title: "Receipt, model blocks", section: "enterprise", when: ago(12), byId: "u-dan", linked: { type: "task", id: "t-10" } },
      { id: "e-7", type: "file", title: "Project charter v1.pdf", section: "project_management", when: ago(27), byId: "u-alex", linked: { type: "task", id: "t-8" } },
      { id: "e-8", type: "decision", title: "Concept B chosen over A", section: "design_engineering", when: ago(24), byId: "u-noa", linked: { type: "milestone", id: "m-concept" } },
    ],
    channels: [
      { id: "ch-general", name: "general", kind: "channel", linked: null, unread: 0 },
      { id: "ch-design", name: "design", kind: "channel", linked: null, unread: 2 },
      { id: "ch-manufacturing", name: "manufacturing", kind: "channel", linked: null, unread: 5 },
      { id: "ch-marketing", name: "marketing", kind: "channel", linked: null, unread: 0 },
      { id: "ch-th-v4", name: "v4-front-wing", kind: "thread", linked: { type: "version", id: "v4" }, unread: 4 },
      { id: "ch-th-fr12", name: "FR-12", kind: "thread", linked: { type: "task", id: "t-1" }, unread: 2 },
      { id: "ch-th-fr9", name: "FR-9", kind: "thread", linked: { type: "task", id: "t-5" }, unread: 0 },
      { id: "ch-dm-noa", name: "Noa", kind: "dm", linked: null, unread: 0 },
      { id: "ch-dm-maya", name: "Maya", kind: "dm", linked: null, unread: 1 },
    ],
    messages: [
      { id: "msg-1", channelId: "ch-manufacturing", authorId: "u-noa", when: "09:12", body: "tp-3 broke the tool at the rear wing root. Slowing the plunge and going 0.6 mm stepover for tp-4.", card: null },
      { id: "msg-2", channelId: "ch-manufacturing", authorId: "u-dan", when: "09:20", body: "Can someone check the toolpath before Friday? I can do a dry run on foam Thursday.", card: null },
      { id: "msg-3", channelId: "ch-manufacturing", authorId: "u-alex", when: "09:24", body: "/task Dry run tp-4 on foam", card: { type: "task", id: "t-14" } },
      { id: "msg-4", channelId: "ch-manufacturing", authorId: "u-maya", when: "10:02", body: "Photos from run 14 are in evidence, tagged design engineering.", card: null },
      { id: "msg-5", channelId: "ch-manufacturing", authorId: "u-noa", when: "10:15", body: "@Alex the CNC slot is Tuesday 13:00 in week 12. That is after the buffer, we need to know by tomorrow.", card: null },
      { id: "msg-6", channelId: "ch-th-v4", authorId: "u-noa", when: "Yesterday", body: "v4 rear wing at three angles, mesh matched to v3.", card: null },
      { id: "msg-7", channelId: "ch-th-v4", authorId: "u-dan", when: "Yesterday", body: "0.142 N at 0 degrees. Best we have had.", card: null },
      { id: "msg-8", channelId: "ch-th-v4", authorId: "u-alex", when: "Today", body: "/decision Keep v4 for CNC", card: null },
      { id: "msg-9", channelId: "ch-th-fr12", authorId: "u-alex", when: "Today", body: "Northgate can only do Tuesday 13:00. Checking with Noa if that breaks the buffer.", card: null },
      { id: "msg-10", channelId: "ch-design", authorId: "u-noa", when: "08:40", body: "Nose fillet at 3 mm looks right in the render.", card: null },
      { id: "msg-11", channelId: "ch-design", authorId: "u-alex", when: "08:52", body: "Freeze it after the CFD comes back.", card: null },
      { id: "msg-12", channelId: "ch-dm-maya", authorId: "u-maya", when: "07:30", body: "Can you review the sponsor letter draft tonight?", card: null },
    ],
    risks: [
      { id: "r-1", title: "CNC slot lost to another school", impact: 5, probability: 3, response: "mitigate", ownerId: "u-noa", status: "open" },
      { id: "r-2", title: "Model block density out of spec", impact: 3, probability: 2, response: "accept", ownerId: "u-dan", status: "watching" },
      { id: "r-3", title: "Portfolio draft has no owner", impact: 4, probability: 4, response: "avoid", ownerId: "u-alex", status: "open" },
      { id: "r-4", title: "Wind tunnel booking cancelled", impact: 2, probability: 2, response: "transfer", ownerId: "u-maya", status: "closed" },
    ],
    checkins: [
      { id: "c-5", memberId: "u-alex", week: 5, done: "Charter signed off, sponsor pack sent to Fenwick.", doing: "CNC booking, CAD freeze prep.", stuck: "Northgate only has one slot." },
      { id: "c-5n", memberId: "u-noa", week: 5, done: "CFD v3 complete.", doing: "CFD v4 rear wing.", stuck: "" },
      { id: "c-5m", memberId: "u-maya", week: 5, done: "Sponsor pack v2.", doing: "Evidence photos.", stuck: "" },
      { id: "c-3d", memberId: "u-dan", week: 3, done: "Model blocks ordered.", doing: "Drag comparison.", stuck: "" },
    ],
    specRecords: [{ id: "sr-1", versionId: "v3", when: ago(12), passed: 9, total: 10, penalty: 10 }],
    activity: [
      { id: "a-9", byId: "u-maya", when: "10:05", at: clock(0, 10, 5), kind: "build", text: "Maya moved Wheels to Finished", link: { type: "part", id: "bp-wheels" } },
      { id: "a-1", byId: "u-noa", when: "09:12", at: clock(0, 9, 12), kind: "commented", text: "Noa wrote in #design: the rear wing endplates flexed on the rig", link: null },
      { id: "a-2", byId: "u-noa", when: "08:40", at: clock(0, 8, 40), kind: "build", text: "Noa moved Front wing to Made", link: { type: "part", id: "bp-front-wing" } },
      { id: "a-8", byId: "u-noa", when: ago(1), at: clock(1, 17, 20), kind: "build", text: "Noa moved Body to Checked", link: { type: "part", id: "bp-body" } },
      { id: "a-3", byId: "u-maya", when: ago(1), at: clock(1, 16, 45), kind: "evidence", text: "Maya added evidence: Test rig, run 14", link: null },
      { id: "a-4", byId: "u-alex", when: ago(1), at: clock(1, 12, 30), kind: "assigned", text: "Alex gave FR-15 to Noa", link: { type: "task", id: "t-3" } },
      { id: "a-11", byId: "u-alex", when: ago(2), at: clock(2, 17, 30), kind: "status", text: "Alex changed the decision on v4-front-wing", link: { type: "version", id: "v4" }, why: "Keep it for CNC: the best run yet and 0.009 N less drag than v3, for 0.7 g." },
      { id: "a-10", byId: "u-alex", when: ago(2), at: clock(2, 16, 50), kind: "run", text: "Alex logged a 1.198 s run on v4-front-wing", link: { type: "version", id: "v4" }, why: "Fresh cartridge from the new box" },
      { id: "a-5", byId: "u-dan", when: ago(2), at: clock(2, 15, 10), kind: "status", text: "Dan moved FR-13 to Doing", link: { type: "task", id: "t-7" } },
      { id: "a-6", byId: "u-maya", when: ago(3), at: clock(3, 16, 0), kind: "checkin", text: "Maya checked in for week 5", link: null },
      { id: "a-12", byId: "u-alex", when: ago(4), at: clock(4, 13, 5), kind: "status", text: "Alex moved FR-9 to Blocked", link: { type: "task", id: "t-5" }, why: "No CNC slot until FR-12 is booked with Northgate." },
      { id: "a-13", byId: "u-alex", when: ago(5), at: clock(5, 12, 40), kind: "assigned", text: "Alex took FR-12", link: { type: "task", id: "t-1" } },
      { id: "a-14", byId: "u-noa", when: ago(6), at: clock(6, 16, 30), kind: "created", text: "Noa added v4-front-wing", link: { type: "version", id: "v4" }, why: "Front wing at +2 degrees gained 0.009 N over v3 with 0.7 g added. Rear unchanged." },
    ],
    portfolios: [
      { key: "pm", section: "project_management", pages: 7, draftPages: 5, criteria: [{ title: "Project charter", tag: "charter" }, { title: "Stakeholder register", tag: "stakeholders" }, { title: "Scope and WBS", tag: "scope" }, { title: "Gantt with critical path", tag: "gantt" }, { title: "Resource plan", tag: "resources" }, { title: "Budget planned vs actual", tag: "budget" }, { title: "RACI", tag: "raci" }, { title: "Communication plan", tag: "comms" }, { title: "Risk register", tag: "risks" }, { title: "Status reports", tag: "status" }, { title: "Change log", tag: "changes" }, { title: "Lessons learned", tag: "lessons" }, { title: "Peer assessment", tag: "peer" }] },
      { key: "de", section: "design_engineering", pages: 11, draftPages: 8, criteria: [{ title: "Design brief", tag: "brief" }, { title: "Concept sketches", tag: "concepts" }, { title: "CFD iterations", tag: "cfd" }, { title: "Manufacturing plan", tag: "manufacturing" }, { title: "Testing and results", tag: "testing" }, { title: "Regulation compliance", tag: "compliance" }] },
      { key: "en", section: "enterprise", pages: 12, draftPages: 6, criteria: [{ title: "Brand identity", tag: "brand" }, { title: "Sponsorship proposal", tag: "sponsorship" }, { title: "Financial summary", tag: "finance" }, { title: "Marketing plan", tag: "marketing" }, { title: "Pit display", tag: "pit" }] },
    ],
    exports: [
      { id: "x-1", portfolioKey: "pm", label: "PM draft v2", when: ago(14), pages: 5, byId: "u-alex" },
      { id: "x-2", portfolioKey: "de", label: "D&E draft v1", when: ago(21), pages: 6, byId: "u-noa" },
    ],
    marketing: {
      cadence: 3,
      objectives: [
        { id: "mo-1", phase: "awareness", title: "Team name, colours and mark agreed", measure: "Brand sheet in the handbook", done: true, ownerId: "u-dan" },
        { id: "mo-2", phase: "awareness", title: "Account live with a pinned intro post", measure: "First 100 followers", done: true, ownerId: "u-dan" },
        { id: "mo-3", phase: "engagement", title: "Three posts a week through the build", measure: "Cadence held for 6 weeks", done: false, ownerId: "u-dan" },
        { id: "mo-4", phase: "engagement", title: "Reach 500 followers", measure: "500 by week 10", done: false, ownerId: "u-dan" },
        { id: "mo-5", phase: "sponsorship", title: "Sponsor deck sent to twelve local businesses", measure: "12 sent, replies logged in Money", done: true, ownerId: "u-alex" },
        { id: "mo-6", phase: "sponsorship", title: "Every sponsor mentioned as promised", measure: "Obligations ticked in Money", done: false, ownerId: "u-dan" },
        { id: "mo-7", phase: "event", title: "Pit display designed and printed", measure: "Banner, table cloth, car stand", done: false, ownerId: "u-maya" },
        { id: "mo-8", phase: "event", title: "Two-minute team film for the display", measure: "Filmed and cut", done: false, ownerId: null },
      ],
      channels: [
        {
          id: "ch-ig",
          name: "Instagram",
          handle: "@falconracing",
          weeks: [
            { week: 1, followers: 62, reach: 410, posts: 2, interactions: 38 },
            { week: 2, followers: 118, reach: 1240, posts: 3, interactions: 96 },
            { week: 3, followers: 171, reach: 980, posts: 3, interactions: 74 },
            { week: 4, followers: 204, reach: 1620, posts: 4, interactions: 141 },
            { week: 5, followers: 233, reach: 870, posts: 1, interactions: 52 },
            { week: 6, followers: 268, reach: 2210, posts: 3, interactions: 188 },
          ],
        },
      ],
      posts: [
        { id: "p-1", channelId: "ch-ig", title: "Meet the team", kind: "team", status: "posted", dayOffset: -34, ownerId: "u-dan", sponsorId: null, reach: 640, interactions: 58, nonFollowerPct: 22 },
        { id: "p-2", channelId: "ch-ig", title: "First CFD result, colour map", kind: "build", status: "posted", dayOffset: -22, ownerId: "u-noa", sponsorId: null, reach: 1310, interactions: 120, nonFollowerPct: 48 },
        { id: "p-3", channelId: "ch-ig", title: "Northgate Tools on the sidepod", kind: "sponsor", status: "posted", dayOffset: -15, ownerId: "u-dan", sponsorId: "s-1", reach: 720, interactions: 44, nonFollowerPct: 31 },
        { id: "p-4", channelId: "ch-ig", title: "v4 body off the CNC", kind: "build", status: "posted", dayOffset: -9, ownerId: "u-maya", sponsorId: null, reach: 1880, interactions: 171, nonFollowerPct: 63 },
        { id: "p-5", channelId: "ch-ig", title: "Test runs 13 to 18, slow-mo", kind: "behind", status: "posted", dayOffset: -3, ownerId: "u-maya", sponsorId: null, reach: 2210, interactions: 188, nonFollowerPct: 71 },
        { id: "p-6", channelId: "ch-ig", title: "Wing bracket print, timelapse", kind: "build", status: "scheduled", dayOffset: 2, ownerId: "u-dan", sponsorId: null },
        { id: "p-7", channelId: "ch-ig", title: "Thank you post for every sponsor", kind: "sponsor", status: "drafted", dayOffset: 5, ownerId: "u-dan", sponsorId: null },
        { id: "p-8", channelId: "ch-ig", title: "Countdown: 10 days to the regional final", kind: "event", status: "idea", dayOffset: EVENT_DAYS - 10, ownerId: null, sponsorId: null },
      ],
    },
    teacherInvites: [],
    blackouts: BLACKOUTS,
    // Six weeks in, the team has done most of the opening steps without keeping them here, and
    // cut the toolpaths already. What is left is what the playbook tab shows as missing.
    playbook: {
      marks: { "team-roles": "done", "read-rules": "done", register: "done", "season-plan": "done", "meeting-rhythm": "done", "risk-register": "done", "team-identity": "done", budget: "done", "social-accounts": "done", "marketing-plan": "done", "sponsor-outreach": "done", "aero-research": "done", "design-goals": "done", concepts: "done", "cad-model": "done", cam: "done" },
      hoursPerWeek: 6,
      stage: "underway",
      stretch: false,
    },
    evidenceTags: { "e-1": "cfd", "e-2": "testing", "e-3": "manufacturing", "e-4": "sponsorship", "e-5": "status", "e-6": "budget", "e-7": "charter", "e-8": "concepts" },
    // Four afternoons at the school track: the runs above were logged against them.
    trackDays: [
      { id: "td-4", at: at(2), venue: "School track", tempC: 19, cartridges: "Box B", note: "Rear guide reseated after run 17" },
      { id: "td-3", at: at(3), venue: "School track", tempC: 18, cartridges: "Box B", note: "New box opened before run 14" },
      { id: "td-2", at: at(9), venue: "School track", tempC: 16, cartridges: "Box A", note: "" },
      { id: "td-1", at: at(10), venue: "School track", tempC: 15, cartridges: "Box A", note: "Nose chipped on the stop in run 9" },
    ],
    // Every version through the same CFD set-up, and v4 once in the tunnel to check it.
    aero: [
      { id: "ae-8", versionId: "v4", method: "tunnel", speedMs: 20, dragN: 0.146, liftN: null, setup: "University tunnel, sting balance", note: "Within 3 % of the CFD", byId: "u-noa", at: at(5) },
      { id: "ae-7", versionId: "v4", method: "cfd", speedMs: 20, dragN: 0.142, liftN: -0.004, setup: "Same mesh, 20 m/s, symmetry plane", note: "Wing at +2 degrees", byId: "u-noa", at: at(7) },
      { id: "ae-6", versionId: "v4", method: "cfd", speedMs: 20, dragN: 0.141, liftN: -0.004, setup: "Same mesh, 20 m/s, symmetry plane", note: "Finer mesh round the wing", byId: "u-noa", at: at(7) },
      { id: "ae-5", versionId: "v4", method: "cfd", speedMs: 20, dragN: 0.144, liftN: -0.003, setup: "Same mesh, 20 m/s, symmetry plane", note: "", byId: "u-noa", at: at(8) },
      { id: "ae-4", versionId: "v3", method: "cfd", speedMs: 20, dragN: 0.151, liftN: -0.002, setup: "Same mesh, 20 m/s, symmetry plane", note: "", byId: "u-noa", at: at(13) },
      { id: "ae-3", versionId: "v3", method: "cfd", speedMs: 20, dragN: 0.150, liftN: -0.002, setup: "Same mesh, 20 m/s, symmetry plane", note: "Nose narrowed", byId: "u-noa", at: at(14) },
      { id: "ae-2", versionId: "v2", method: "cfd", speedMs: 20, dragN: 0.158, liftN: null, setup: "Same mesh, 20 m/s, symmetry plane", note: "Shroud", byId: "u-dan", at: at(20) },
      { id: "ae-1", versionId: "v1", method: "cfd", speedMs: 20, dragN: 0.171, liftN: null, setup: "Coarse mesh, 20 m/s", note: "Template block", byId: "u-alex", at: at(29) },
    ],
    // Two roll-downs off a 150 mm ramp, and a spin test that found the rear left wheel dragging.
    frictionTests: [
      { id: "ft-6", kind: "spin", versionId: "v4", heightMm: null, distanceMm: null, wheel: "Rear left", seconds: 6.1, note: "Bearing seat tight", byId: "u-maya", at: at(1) },
      { id: "ft-5", kind: "spin", versionId: "v4", heightMm: null, distanceMm: null, wheel: "Rear right", seconds: 9.9, note: "", byId: "u-maya", at: at(1) },
      { id: "ft-4", kind: "spin", versionId: "v4", heightMm: null, distanceMm: null, wheel: "Front right", seconds: 10.4, note: "", byId: "u-maya", at: at(1) },
      { id: "ft-3", kind: "spin", versionId: "v4", heightMm: null, distanceMm: null, wheel: "Front left", seconds: 9.8, note: "", byId: "u-maya", at: at(1) },
      { id: "ft-2", kind: "rolldown", versionId: "v4", heightMm: 150, distanceMm: 5200, wheel: "", seconds: null, note: "Corridor floor", byId: "u-maya", at: at(2) },
      { id: "ft-1", kind: "rolldown", versionId: "v4", heightMm: 150, distanceMm: 4900, wheel: "", seconds: null, note: "Corridor floor", byId: "u-maya", at: at(2) },
    ],
    // Car A measured when its body came off the machine, against the CAD.
    measurements: [
      { id: "ms-4", key: "mass_g", label: "Mass", nominal: null, measured: 49.3, unit: "g", carId: "car-a", partId: null, stage: "made", byId: "u-maya", at: at(4) },
      { id: "ms-3", key: "wheelbase_mm", label: "Wheelbase", nominal: 128, measured: 128.2, unit: "mm", carId: "car-a", partId: null, stage: "made", byId: "u-maya", at: at(4) },
      { id: "ms-2", key: "height_mm", label: "Height", nominal: 58, measured: 58.1, unit: "mm", carId: "car-a", partId: null, stage: "made", byId: "u-maya", at: at(4) },
      { id: "ms-1", key: "width_mm", label: "Width", nominal: 65, measured: 65.2, unit: "mm", carId: "car-a", partId: null, stage: "made", byId: "u-maya", at: at(4) },
    ],
    cars: [
      { id: "car-a", label: "A", versionId: "v4", status: "building", note: "The race car" },
      { id: "car-b", label: "B", versionId: "v4", status: "building", note: "The spare, raced if A is damaged" },
      { id: "car-d", label: "Display", versionId: "v3", status: "ready", note: "On the pit display stand" },
    ],
    deliverables: [
      { id: "dl-1", kind: "drawing", title: "Side, plan and front drawings of v4", versionId: "v4", status: "draft", ownerId: "u-noa", checkedById: null },
      { id: "dl-2", kind: "render", title: "Hero render of v4 in the livery", versionId: "v4", status: "todo", ownerId: "u-dan", checkedById: null },
      { id: "dl-3", kind: "cad", title: "CAD files for the submission", versionId: "v4", status: "todo", ownerId: "u-noa", checkedById: null },
    ],
    handbook: [
      { id: "hb-2", title: "CNC: toolpath tp-3 failed", body: "Tool broke at the rear wing root. Fix: slower plunge rate, 0.6 mm stepover.", auto: true, linked: { type: "version", id: "v4" }, byId: "u-noa", at: at(7) },
      { id: "hb-1", title: "Print wheels standing up", body: "The first set came out oval printed flat. Standing up, with the seam on the inside face, they came out round.", auto: false, linked: { type: "part", id: "bp-wheels" }, byId: "u-maya", at: at(2) },
    ],
    preEvent: [],
    // The sample races the top class under the international final's rules, not yet checked against a copy.
    rules: { rulesetId: "final-2026", overrides: {}, confirmed: null },
    talk: [
      { id: "tp-1", title: "Who we are and how we work", area: "team", speakerId: "u-alex", seconds: 60, notes: "Four of us, one job each, the weekly check-in" },
      { id: "tp-2", title: "The design and the thinking behind it", area: "design", speakerId: "u-noa", seconds: 90, notes: "Four versions, what each one changed, why v4" },
      { id: "tp-3", title: "Analysis and testing: what the numbers said", area: "testing", speakerId: "u-maya", seconds: 90, notes: "CFD against the tunnel, 18 timed runs, the spin tests" },
      { id: "tp-4", title: "Making the car", area: "making", speakerId: "u-maya", seconds: 60, notes: "Two sides on the CNC, the tool that broke and what we changed" },
      { id: "tp-5", title: "Our brand, marketing and sponsors", area: "enterprise", speakerId: "u-dan", seconds: 90, notes: "The look, who we reached, what sponsors got back" },
      { id: "tp-6", title: "Planning, money and risks", area: "management", speakerId: "u-alex", seconds: 60, notes: "The plan against what happened, the budget, the top risk" },
      { id: "tp-7", title: "Sustainability and reaching others", area: "sustainability", speakerId: "u-dan", seconds: 45, notes: "Reused stand panels, the primary school visit" },
      { id: "tp-8", title: "What we learned, and the close", area: "close", speakerId: "u-alex", seconds: 45, notes: "Three lessons, thank the sponsors, one line to remember" },
    ],
    rehearsals: [
      { id: "rh-3", at: at(2), parts: { "tp-1": 62, "tp-2": 92, "tp-3": 95, "tp-4": 61, "tp-5": 88, "tp-6": 62, "tp-7": 46, "tp-8": 68 }, totalS: 574, audience: "A year 9 class", feedback: "Clear. They asked how we balance the wheels and nobody had the answer ready.", byId: "u-alex" },
      { id: "rh-2", at: at(5), parts: { "tp-1": 66, "tp-2": 104, "tp-3": 98, "tp-4": 64, "tp-5": 92, "tp-6": 64, "tp-7": 48, "tp-8": 85 }, totalS: 621, audience: "Our teacher", feedback: "Show the car before the CFD. The close ran on: cut it to three points.", byId: "u-alex" },
      { id: "rh-1", at: at(9), parts: { "tp-1": 75, "tp-2": 128, "tp-3": 110, "tp-4": 70, "tp-5": 85, "tp-6": 72, "tp-7": 55, "tp-8": 67 }, totalS: 662, audience: "The team", feedback: "Far too long on CFD, and the enterprise part felt rushed after it.", byId: "u-alex" },
    ],
    questions: [
      { id: "q-1", interview: "engineering", question: "Why did you choose this shape over the others you tried?", ownerId: "u-noa", points: "Three noses in CFD, the drag of each, why v4", practisedAt: at(2), confidence: 3 },
      { id: "q-2", interview: "engineering", question: "How did you check that your simulation results were right?", ownerId: "u-noa", points: "The tunnel run on v3 against its CFD figure", practisedAt: at(9), confidence: 2 },
      { id: "q-3", interview: "engineering", question: "What would you change if you started the design again?", ownerId: "u-noa", points: "", practisedAt: null, confidence: 0 },
      { id: "q-4", interview: "engineering", question: "How did you make sure both race cars came out the same?", ownerId: "u-maya", points: "Same toolpath, weighed after each stage, A and B within 0.3 g", practisedAt: at(4), confidence: 1 },
      { id: "q-13", interview: "engineering", question: "How do you balance the wheels?", ownerId: "u-maya", points: "Spin test each wheel, reprint any that drag", practisedAt: null, confidence: 0 },
      { id: "q-5", interview: "enterprise", question: "What do your sponsors get back from you, and how do you know?", ownerId: "u-dan", points: "Logo on the car and the stand, two posts a month, the reach report", practisedAt: at(3), confidence: 2 },
      { id: "q-6", interview: "enterprise", question: "Who is your audience, and how did you reach people who did not already follow you?", ownerId: "u-dan", points: "", practisedAt: at(12), confidence: 1 },
      { id: "q-7", interview: "enterprise", question: "How did you spend your budget, and what would you do differently?", ownerId: "u-alex", points: "The budget lines, the machining saving, what we would cut", practisedAt: null, confidence: 0 },
      { id: "q-8", interview: "management", question: "How did you plan the season, and what changed from the plan?", ownerId: "u-alex", points: "The plan from the playbook, the freeze that moved a week and why", practisedAt: at(1), confidence: 3 },
      { id: "q-9", interview: "management", question: "What was your biggest risk, and what did you do about it?", ownerId: "u-alex", points: "", practisedAt: at(6), confidence: 2 },
      { id: "q-10", interview: "management", question: "How did you share the work, and what happened when someone was away?", ownerId: null, points: "", practisedAt: null, confidence: 0 },
      { id: "q-11", interview: "stand", question: "Talk me through your stand: what should a visitor take away?", ownerId: "u-dan", points: "", practisedAt: null, confidence: 0 },
      { id: "q-12", interview: "stand", question: "How did you decide what goes on the stand?", ownerId: "u-noa", points: "", practisedAt: null, confidence: 0 },
    ],
    standItems: [
      { id: "si-1", title: "Header with the team name and logo", kind: "panel", ownerId: "u-dan", status: "ready", cost: 45, notes: "" },
      { id: "si-2", title: "The design story, v1 to v4", kind: "panel", ownerId: "u-noa", status: "designing", cost: 30, notes: "Four versions, one number each" },
      { id: "si-3", title: "Screen with the CFD fly-through", kind: "screen", ownerId: "u-noa", status: "idea", cost: 0, notes: "Borrow the school's monitor" },
      { id: "si-4", title: "Car on a turntable visitors can spin", kind: "interactive", ownerId: "u-maya", status: "making", cost: 60, notes: "" },
      { id: "si-5", title: "Sponsor wall", kind: "panel", ownerId: "u-dan", status: "designing", cost: 35, notes: "" },
    ],
    packing: [
      { id: "pk-1", label: "Both race cars in their case", packed: false },
      { id: "pk-2", label: "Spare wheels, wings and nose", packed: false },
      { id: "pk-3", label: "Printed portfolios, and the digital copies", packed: false },
      { id: "pk-4", label: "Laptop with the CAD files and the talk", packed: false },
      { id: "pk-5", label: "Stand panels and their fixings", packed: false },
      { id: "pk-6", label: "Team clothing", packed: true },
    ],
    pitch: { talkLimitS: 600, frameMm: { width: 2000, depth: 1000, height: 2400 }, riskAssessment: false },
    identity: {
      colours: [
        { id: "c-1", name: "Falcon blue", hex: "#1F4FD8", use: "Car body, headings, the stand header" },
        { id: "c-2", name: "Graphite", hex: "#23262B", use: "Text, the stand frame" },
        { id: "c-3", name: "Signal amber", hex: "#F2A900", use: "One highlight a page, the car's nose" },
      ],
      fonts: { heading: "Space Grotesk", body: "Inter" },
      tagline: "Fast because we measure",
      logoNote: "Team drive, Brand folder: logo, logo on dark, icon",
      follows: { car: true, stand: false, portfolios: true, slides: true, social: true, clothing: false },
    },
    // Four people, five jobs: Alex holds two, and two jobs have nobody behind them yet.
    cover: [
      { job: "manager", holderId: "u-alex", backupId: "u-dan" },
      { job: "design", holderId: "u-noa", backupId: "u-maya" },
      { job: "manufacturing", holderId: "u-maya", backupId: "u-noa" },
      { job: "graphics", holderId: "u-dan", backupId: null },
      { job: "resources", holderId: "u-alex", backupId: null },
    ],
    wheelChanges: [
      { id: "wc-3", memberId: "u-maya", seconds: 52.4, at: at(2) },
      { id: "wc-2", memberId: "u-noa", seconds: 71.8, at: at(2) },
      { id: "wc-1", memberId: "u-maya", seconds: 64.1, at: at(3) },
    ],
    // The team talking about its work where the work is: on the car, a run, a part and a task.
    comments: [
      { id: "cm-1", on: { type: "version", id: "v4" }, pin: FRONT_WING_PIN, replyTo: null, authorId: "u-noa", body: "The front wing's endplate flexed on the rig at 20 m/s. @Alex can we go 0.4 mm thicker here before the freeze?", mentions: ["u-alex"], at: clock(0, 9, 12) },
      { id: "cm-2", on: { type: "version", id: "v4" }, replyTo: "cm-1", authorId: "u-maya", body: "0.4 mm puts about 0.3 g on. We still have 0.9 g to lose, so it is worth it.", mentions: [], at: clock(0, 9, 40) },
      { id: "cm-3", on: { type: "run", id: "tr-17" }, replyTo: null, authorId: "u-maya", body: "This one was the rear guide rubbing, not the car. I reseated it straight after.", mentions: [], at: clock(2, 16, 5) },
      { id: "cm-4", on: { type: "part", id: "bp-wheels" }, replyTo: null, authorId: "u-dan", body: "@Maya the 6 mm reamer in the D&T cupboard fits these seats.", mentions: ["u-maya"], at: clock(0, 11, 30) },
      { id: "cm-5", on: { type: "task", id: "t-1" }, replyTo: null, authorId: "u-noa", body: "Northgate said Tuesday 13:00 is still free if we confirm by tomorrow.", mentions: [], at: clock(1, 15, 20) },
    ],
  };
}

/** Example settings for the signed-in member (SPEC §4.9). Replaced by the profile tables in T4. */
export function exampleSettings() {
  return {
    name: "Alex",
    email: "alex@example.com",
    blackouts: BLACKOUTS,
    quiet: { from: "21:00", to: "07:00" },
    notify: { mentions: true, digest: true, warnings: false },
  };
}
