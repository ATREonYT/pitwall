CREATE TYPE "public"."member_role" AS ENUM('manager', 'member', 'teacher');--> statement-breakpoint
CREATE TYPE "public"."team_class" AS ENUM('entry', 'development', 'professional');--> statement-breakpoint
CREATE TABLE "invites" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"team_id" uuid NOT NULL,
	"email" text NOT NULL,
	"role" "member_role" DEFAULT 'teacher' NOT NULL,
	"token" uuid DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"accepted_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "invites" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "members" (
	"team_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"role" "member_role" DEFAULT 'member' NOT NULL,
	"joined_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "members_team_id_user_id_pk" PRIMARY KEY("team_id","user_id")
);
--> statement-breakpoint
ALTER TABLE "members" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "teams" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"country" text NOT NULL,
	"class" "team_class" NOT NULL,
	"season_label" text NOT NULL,
	"timezone" text NOT NULL,
	"invite_code" text NOT NULL,
	"ruleset_id" text,
	"fundraising_target" numeric(12, 2),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "teams_name_length" CHECK (length(btrim("teams"."name")) between 1 and 80),
	CONSTRAINT "teams_country_iso2" CHECK ("teams"."country" ~ '^[A-Z]{2}$'),
	CONSTRAINT "teams_invite_code_format" CHECK ("teams"."invite_code" ~ '^[A-HJ-NP-Z2-9]{6}$')
);
--> statement-breakpoint
ALTER TABLE "teams" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY NOT NULL,
	"email" text NOT NULL,
	"display_name" text NOT NULL,
	"avatar_url" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "users" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "invites" ADD CONSTRAINT "invites_team_id_teams_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members" ADD CONSTRAINT "members_team_id_teams_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members" ADD CONSTRAINT "members_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_id_users_id_fk" FOREIGN KEY ("id") REFERENCES "auth"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "invites_token_idx" ON "invites" USING btree ("token");--> statement-breakpoint
CREATE INDEX "invites_team_id_idx" ON "invites" USING btree ("team_id");--> statement-breakpoint
CREATE INDEX "members_user_id_idx" ON "members" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "teams_invite_code_idx" ON "teams" USING btree ("invite_code");--> statement-breakpoint
CREATE POLICY "invites_select_member" ON "invites" AS PERMISSIVE FOR SELECT TO "authenticated" USING (public.is_member("invites"."team_id"));--> statement-breakpoint
CREATE POLICY "invites_insert_manager" ON "invites" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (public.is_manager("invites"."team_id"));--> statement-breakpoint
CREATE POLICY "invites_update_manager" ON "invites" AS PERMISSIVE FOR UPDATE TO "authenticated" USING (public.is_manager("invites"."team_id")) WITH CHECK (public.is_manager("invites"."team_id"));--> statement-breakpoint
CREATE POLICY "invites_delete_manager" ON "invites" AS PERMISSIVE FOR DELETE TO "authenticated" USING (public.is_manager("invites"."team_id"));--> statement-breakpoint
CREATE POLICY "members_select_member" ON "members" AS PERMISSIVE FOR SELECT TO "authenticated" USING (public.is_member("members"."team_id"));--> statement-breakpoint
CREATE POLICY "members_insert_manager" ON "members" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (public.is_manager("members"."team_id"));--> statement-breakpoint
CREATE POLICY "members_update_manager" ON "members" AS PERMISSIVE FOR UPDATE TO "authenticated" USING (public.is_manager("members"."team_id")) WITH CHECK (public.is_manager("members"."team_id"));--> statement-breakpoint
CREATE POLICY "members_delete_manager" ON "members" AS PERMISSIVE FOR DELETE TO "authenticated" USING (public.is_manager("members"."team_id"));--> statement-breakpoint
CREATE POLICY "teams_select_member" ON "teams" AS PERMISSIVE FOR SELECT TO "authenticated" USING (public.is_member("teams"."id"));--> statement-breakpoint
CREATE POLICY "teams_update_manager" ON "teams" AS PERMISSIVE FOR UPDATE TO "authenticated" USING (public.is_manager("teams"."id")) WITH CHECK (public.is_manager("teams"."id"));--> statement-breakpoint
CREATE POLICY "teams_delete_manager" ON "teams" AS PERMISSIVE FOR DELETE TO "authenticated" USING (public.is_manager("teams"."id"));--> statement-breakpoint
CREATE POLICY "users_select_self_or_teammate" ON "users" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("users"."id" = (select auth.uid()) or public.shares_team_with("users"."id"));--> statement-breakpoint
CREATE POLICY "users_update_self" ON "users" AS PERMISSIVE FOR UPDATE TO "authenticated" USING ("users"."id" = (select auth.uid())) WITH CHECK ("users"."id" = (select auth.uid()));