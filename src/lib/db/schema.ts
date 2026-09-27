import { sql } from "drizzle-orm";
import {
  check,
  index,
  numeric,
  pgEnum,
  pgPolicy,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { authUid, authUsers, authenticatedRole } from "drizzle-orm/supabase";

/**
 * SubOne data model, T2 slice: users, teams, members, invites (SPEC §10).
 * Row-level security is declared here so `pnpm db:generate` emits it into supabase/migrations.
 * The predicates it calls (is_member, is_manager, shares_team_with) and the RPC functions are
 * hand-written custom migrations in the same folder.
 */

export const memberRole = pgEnum("member_role", ["manager", "member", "teacher", "mentor"]);
export const teamClass = pgEnum("team_class", ["entry", "development", "professional"]);

export const users = pgTable(
  "users",
  {
    id: uuid("id")
      .primaryKey()
      .references(() => authUsers.id, { onDelete: "cascade" }),
    email: text("email").notNull(),
    displayName: text("display_name").notNull(),
    avatarUrl: text("avatar_url"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    pgPolicy("users_select_self_or_teammate", {
      for: "select",
      to: authenticatedRole,
      using: sql`${t.id} = ${authUid} or public.shares_team_with(${t.id})`,
    }),
    pgPolicy("users_update_self", {
      for: "update",
      to: authenticatedRole,
      using: sql`${t.id} = ${authUid}`,
      withCheck: sql`${t.id} = ${authUid}`,
    }),
  ],
).enableRLS();

export const teams = pgTable(
  "teams",
  {
    id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
    name: text("name").notNull(),
    /** ISO 3166-1 alpha-2, upper case. */
    country: text("country").notNull(),
    class: teamClass("class").notNull(),
    seasonLabel: text("season_label").notNull(),
    /** IANA zone, e.g. Asia/Jerusalem. Countdowns use it (SPEC §4.2). */
    timezone: text("timezone").notNull(),
    inviteCode: text("invite_code").notNull(),
    rulesetId: text("ruleset_id"),
    fundraisingTarget: numeric("fundraising_target", { precision: 12, scale: 2 }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("teams_invite_code_idx").on(t.inviteCode),
    check("teams_name_length", sql`length(btrim(${t.name})) between 1 and 80`),
    check("teams_country_iso2", sql`${t.country} ~ '^[A-Z]{2}$'`),
    check("teams_invite_code_format", sql`${t.inviteCode} ~ '^[A-HJ-NP-Z2-9]{6}$'`),
    pgPolicy("teams_select_member", { for: "select", to: authenticatedRole, using: sql`public.is_member(${t.id})` }),
    pgPolicy("teams_update_manager", {
      for: "update",
      to: authenticatedRole,
      using: sql`public.is_manager(${t.id})`,
      withCheck: sql`public.is_manager(${t.id})`,
    }),
    pgPolicy("teams_delete_manager", { for: "delete", to: authenticatedRole, using: sql`public.is_manager(${t.id})` }),
  ],
).enableRLS();

export const members = pgTable(
  "members",
  {
    teamId: uuid("team_id")
      .notNull()
      .references(() => teams.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: memberRole("role").notNull().default("member"),
    joinedAt: timestamp("joined_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.teamId, t.userId] }),
    index("members_user_id_idx").on(t.userId),
    pgPolicy("members_select_member", { for: "select", to: authenticatedRole, using: sql`public.is_member(${t.teamId})` }),
    pgPolicy("members_insert_manager", { for: "insert", to: authenticatedRole, withCheck: sql`public.is_manager(${t.teamId})` }),
    pgPolicy("members_update_manager", {
      for: "update",
      to: authenticatedRole,
      using: sql`public.is_manager(${t.teamId})`,
      withCheck: sql`public.is_manager(${t.teamId})`,
    }),
    pgPolicy("members_delete_manager", { for: "delete", to: authenticatedRole, using: sql`public.is_manager(${t.teamId})` }),
  ],
).enableRLS();

export const invites = pgTable(
  "invites",
  {
    id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
    teamId: uuid("team_id")
      .notNull()
      .references(() => teams.id, { onDelete: "cascade" }),
    email: text("email").notNull(),
    role: memberRole("role").notNull().default("teacher"),
    token: uuid("token").notNull().default(sql`gen_random_uuid()`),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    acceptedAt: timestamp("accepted_at", { withTimezone: true }),
  },
  (t) => [
    uniqueIndex("invites_token_idx").on(t.token),
    index("invites_team_id_idx").on(t.teamId),
    pgPolicy("invites_select_member", { for: "select", to: authenticatedRole, using: sql`public.is_member(${t.teamId})` }),
    pgPolicy("invites_insert_manager", { for: "insert", to: authenticatedRole, withCheck: sql`public.is_manager(${t.teamId})` }),
    pgPolicy("invites_update_manager", {
      for: "update",
      to: authenticatedRole,
      using: sql`public.is_manager(${t.teamId})`,
      withCheck: sql`public.is_manager(${t.teamId})`,
    }),
    pgPolicy("invites_delete_manager", { for: "delete", to: authenticatedRole, using: sql`public.is_manager(${t.teamId})` }),
  ],
).enableRLS();

export type User = typeof users.$inferSelect;
export type Team = typeof teams.$inferSelect;
export type Member = typeof members.$inferSelect;
export type Invite = typeof invites.$inferSelect;
export type MemberRole = (typeof memberRole.enumValues)[number];
export type TeamClass = (typeof teamClass.enumValues)[number];

/** Beta sign-ups from the public site (SPEC §4.10). RLS on, no policies: only the server's admin connection writes. */
export const betaRequests = pgTable("beta_requests", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  email: text("email").notNull(),
  teamName: text("team_name").notNull(),
  country: text("country").notNull(),
  message: text("message"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}).enableRLS();

export type BetaRequest = typeof betaRequests.$inferSelect;
