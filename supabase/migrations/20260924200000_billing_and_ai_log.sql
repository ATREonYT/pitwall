-- Paying for Pro (docs/DECISIONS.md, 24 Sep 2026): one plan per team, written only by the payment
-- webhook with the service role, read by everyone on the team. Schools can ask for an invoice
-- instead. The AI log (SPEC §9.4) lives here too, because Pro is what raises a team's monthly
-- allowance of questions, and the log is what counts them.

create table if not exists public.team_plans (
  team_id uuid primary key references public.teams(id) on delete cascade,
  plan text not null default 'free',
  status text not null default 'none',
  via text,
  renews_at timestamptz,
  stripe_customer_id text,
  stripe_subscription_id text,
  updated_at timestamptz not null default now(),
  constraint team_plans_plan check (plan in ('free', 'pro')),
  constraint team_plans_status check (status in ('active', 'past_due', 'canceled', 'none')),
  constraint team_plans_via check (via is null or via in ('card', 'invoice', 'grant'))
);
--> statement-breakpoint
create unique index if not exists team_plans_subscription_idx on public.team_plans (stripe_subscription_id) where stripe_subscription_id is not null;
--> statement-breakpoint
alter table public.team_plans enable row level security;
--> statement-breakpoint
create policy team_plans_select_member on public.team_plans as permissive for select to authenticated using (public.is_member(team_id));
--> statement-breakpoint
grant select on table public.team_plans to authenticated;
--> statement-breakpoint
grant all privileges on table public.team_plans to service_role;
--> statement-breakpoint
create table if not exists public.invoice_requests (
  id uuid primary key default gen_random_uuid(),
  team_id uuid references public.teams(id) on delete set null,
  requested_by uuid references public.users(id) on delete set null,
  school text not null,
  email text not null,
  teams int not null default 1,
  note text not null default '',
  created_at timestamptz not null default now(),
  handled_at timestamptz,
  constraint invoice_requests_school check (length(btrim(school)) between 1 and 120),
  constraint invoice_requests_email check (email ~ '^[^\s@]+@[^\s@]+\.[^\s@]+$'),
  constraint invoice_requests_teams check (teams between 1 and 50),
  constraint invoice_requests_note check (length(note) <= 1000)
);
--> statement-breakpoint
alter table public.invoice_requests enable row level security;
--> statement-breakpoint
create policy invoice_requests_insert_self on public.invoice_requests as permissive for insert to authenticated
  with check (requested_by = (select auth.uid()) and (team_id is null or public.is_member(team_id)));
--> statement-breakpoint
create policy invoice_requests_select_self on public.invoice_requests as permissive for select to authenticated
  using (requested_by = (select auth.uid()));
--> statement-breakpoint
grant select, insert on table public.invoice_requests to authenticated;
--> statement-breakpoint
grant all privileges on table public.invoice_requests to service_role;
--> statement-breakpoint
-- Each payment event is handled once, however many times the provider sends it.
create table if not exists public.billing_events (
  id text primary key,
  type text not null,
  received_at timestamptz not null default now()
);
--> statement-breakpoint
alter table public.billing_events enable row level security;
--> statement-breakpoint
grant all privileges on table public.billing_events to service_role;
--> statement-breakpoint
create table if not exists public.ai_log (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  user_id uuid references public.users(id) on delete set null,
  feature text not null,
  model text not null,
  prompt_summary text not null default '',
  input_hash text not null default '',
  output_text text not null default '',
  tokens_in int not null default 0,
  tokens_out int not null default 0,
  cost_usd numeric(10, 6) not null default 0,
  how_used text,
  checked_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now(),
  constraint ai_log_summary check (length(prompt_summary) <= 300)
);
--> statement-breakpoint
create index if not exists ai_log_team_created_idx on public.ai_log (team_id, created_at);
--> statement-breakpoint
alter table public.ai_log enable row level security;
--> statement-breakpoint
-- Everyone on the team reads the log, the teacher included (SPEC §2). The person who asked writes it.
create policy ai_log_select_member on public.ai_log as permissive for select to authenticated using (public.is_member(team_id));
--> statement-breakpoint
create policy ai_log_insert_self on public.ai_log as permissive for insert to authenticated
  with check (user_id = (select auth.uid()) and public.is_member(team_id) and not public.is_teacher(team_id));
--> statement-breakpoint
create policy ai_log_update_member on public.ai_log as permissive for update to authenticated
  using (public.is_member(team_id) and not public.is_teacher(team_id))
  with check (public.is_member(team_id) and not public.is_teacher(team_id));
--> statement-breakpoint
grant select, insert, update on table public.ai_log to authenticated;
--> statement-breakpoint
grant all privileges on table public.ai_log to service_role;
