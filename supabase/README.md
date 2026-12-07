# Supabase setup

The app saves one row per completed session to `public.study_sessions` through the
server-side route `src/routes/api/session/+server.js`. The browser never receives a
Supabase key.

## 1. Create the table

Open your project → **SQL Editor** → paste and run
[`migrations/20261207000000_study_sessions.sql`](./migrations/20261207000000_study_sessions.sql).

That creates the table, enables RLS, revokes access from `anon`/`authenticated`, and adds
indexes. Only the secret key (server-side) can read or write.

## 2. Create a secret key

Supabase dashboard → **Project Settings → API Keys → Secret keys → Create new secret key**.
Copy it once — it is not shown again.

## 3. Environment variables

| Variable              | Where       | Notes                               |
| --------------------- | ----------- | ----------------------------------- |
| `SUPABASE_URL`        | server      | `https://<project-ref>.supabase.co` |
| `SUPABASE_SECRET_KEY` | server only | `sb_secret_...`, bypasses RLS       |

Local `.env`:

```dotenv
SUPABASE_URL=https://<project-ref>.supabase.co
SUPABASE_SECRET_KEY=sb_secret_...
```

Vercel:

```bash
vercel env add SUPABASE_URL production
vercel env add SUPABASE_SECRET_KEY production
vercel --prod
```

`SUPABASE_PUBLISHABLE_KEY` is **not** needed: there is no client-side Supabase access.

## 4. Verify

```bash
curl https://<your-app>/api/session
# {"ok":true,"configured":true}
```

Complete a session; the debrief should say “Your responses were saved to the research
database.” A reload at the debrief re-saves (upsert on `pid`), so retries are idempotent.

If the key is missing or Supabase is unreachable, the study still finishes and the
participant is asked to download the JSON instead; the debrief shows a **Retry save** button.

## Reading the data

```sql
-- one row per participant
select pid, cond, completed_at, duration_ms, suggestion_count, adopted_count
from study_sessions
order by completed_at desc;

-- full payload
select data from study_sessions where pid = 'PXXXXXX';

-- adopted suggestions, flattened
select s.pid, s.cond, item->>'level' as level, item->>'text' as idea
from study_sessions s
cross join lateral jsonb_array_elements(s.data->'sugg') as item
where (item->>'adopted')::boolean is true;
```

## Privacy note

`data` includes the background form, which currently asks for **name** and **affiliation**.
That is personally identifiable information, even though the participant ID is anonymous.
Either remove those fields from the study form or restrict database access to the research
team, and make sure your consent/IRB materials mention database storage.
