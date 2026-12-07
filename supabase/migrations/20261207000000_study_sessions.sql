-- Study sessions: one row per completed participant session.
-- Run this in the Supabase SQL editor (Dashboard → SQL Editor → New query).

create table if not exists public.study_sessions (
	pid text primary key check (pid ~ '^P[A-Z0-9]{6}$'),
	cond text not null check (cond in ('A', 'B', 'C')),
	reveal text,
	llm boolean not null default false,
	started_at timestamptz,
	completed_at timestamptz not null,
	duration_ms bigint,
	suggestion_count integer not null default 0,
	adopted_count integer not null default 0,
	data jsonb not null,
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now()
);

comment on table public.study_sessions is
	'Completed sessions of the co-creation study. Written only by the server (secret key); no public access.';

comment on column public.study_sessions.data is
	'Full session JSON (same schema as the participant download). Contains background answers, chat transcript and questionnaire responses.';

-- Only the server (secret key / service role) may read or write.
alter table public.study_sessions enable row level security;
revoke all on table public.study_sessions from anon, authenticated;

create index if not exists study_sessions_cond_completed_idx
	on public.study_sessions (cond, completed_at desc);

create index if not exists study_sessions_completed_idx
	on public.study_sessions (completed_at desc);

-- For ad-hoc analysis queries over the JSON payload.
create index if not exists study_sessions_data_gin_idx
	on public.study_sessions using gin (data jsonb_path_ops);
