# Co-Creation Study

A web app for running a study on how AI suggestions shape a person's project goals.
It is a SvelteKit port of the original single-file prototype (`reference/original-study.html`),
with a guided project workspace and a real LLM behind a
server-side [Groq](https://console.groq.com/docs/overview) proxy.

Live deployment: **https://co-creation-study-iota.vercel.app**

---

## What the study does

1. Consent, background questions, and a description of the participant's project idea.
2. Participants choose an editable starter or write their own idea, read the chat guide, and begin their project chat. They can request inline concept boards or screen sketches and end chat at any point.
3. The assistant schedules **up to five suggestions** — after the participant's
   2nd, 4th, 6th, 8th, and 10th messages — each escalating in how much it changes the project.
4. Participants describe their project again, rate ownership / control / commitment, then
   review the result and decide whether the suggested elements stay.
5. Debrief: the session is saved to the study database, with a JSON download as backup.

Condition is assigned randomly and controls how suggestions are delivered:

| Hash | Condition | Delivery                                               |
| ---- | --------- | ------------------------------------------------------ |
| `#A` | A         | Participant clicks "✦ Get another idea"                |
| `#B` | B         | Assistant offers an idea; participant accepts/declines |
| `#C` | C         | Assistant presents the idea directly                   |

Open the app with a hash to force a condition (`/#B`), or with no hash for random assignment.
The assigned condition is stored in `session.cond`, so a resumed session keeps it.

## Project layout

```
src/
  env.js                     # typed/validated env vars (SvelteKit 3)
  app.css                    # study design (ported from the original)
  app.html
  lib/
    assets/favicon.svg
    components/
      Header.svelte          # logo, progress bar, participant ID
      Card.svelte            # form card: fields, validation, submit
      Field.svelte           # text / textarea / select / segmented / Likert
      Chat.svelte            # chat UI + suggestion logic + notes sidebar
    study/
      api.js                 # browser → /api/session (save completed session)
      config.js              # suggestion schedule, labels, fallback copy
      llm.js                 # browser client for /api/chat (with fallbacks)
      state.svelte.js        # session shape, autosave, resume, JSON download
    server/
      groq.js                # Groq chat-completions client (server only)
      prompts.js             # study prompts (never shipped to the browser)
  routes/
    +page.svelte             # step orchestration
    +page.js                 # ssr = false (participant IDs / crypto are client-side)
    api/chat/+server.js      # Groq proxy + input validation
    api/session/+server.js   # Supabase persistence (secret key, server only)
supabase/
  migrations/                # SQL for the study_sessions table
  README.md                  # database setup + example queries
reference/original-study.html  # untouched original prototype
```

## Local development

```bash
npm install
cp .env.example .env      # then add your Groq key
npm run dev
```

Create a key at <https://console.groq.com/keys> and put it in `.env`:

```dotenv
GROQ_API_KEY=gsk_...
GROQ_MODEL=openai/gpt-oss-120b
```

Check the proxy is wired up:

```bash
curl http://localhost:5173/api/chat
# {"ok":true,"configured":true,"model":"openai/gpt-oss-120b"}
```

### If the key is missing or Groq fails

The study still runs. The server returns an error, the browser falls back to deterministic
replies and pre-written ideas (the same copy as the original prototype), and `session.llm`
stays `false`. This keeps a participant from getting stuck mid-session, but for real data
collection make sure `/api/chat` reports `"configured": true`.

### Database (optional locally)

Completed sessions are saved to Supabase through `/api/session`. Follow
[`supabase/README.md`](./supabase/README.md) to create the table and secret key, then add:

```dotenv
SUPABASE_URL=https://<project-ref>.supabase.co
SUPABASE_SECRET_KEY=sb_secret_...
```

If these are missing the app still runs end-to-end and asks the participant to download the
JSON instead; the debrief offers a **Retry save** button.

## Deploying to Vercel

The project uses `@sveltejs/adapter-vercel` with the `nodejs22.x` runtime.

GitHub is connected to the Vercel project (`sagarnewpane/co-creation-study`). Pushes to
`main` deploy to production automatically, and pull requests get preview deployments.

```bash
vercel link --project co-creation-study
vercel env add GROQ_API_KEY production
vercel env add SUPABASE_URL production
vercel env add SUPABASE_SECRET_KEY production
vercel --prod
```

Or add the keys in the Vercel dashboard: **Project → Settings → Environment Variables**
(`GROQ_API_KEY`, optionally `GROQ_MODEL`, `SUPABASE_URL`, `SUPABASE_SECRET_KEY`), then
redeploy.

All keys are only read on the server (`src/env.js` + `$app/env/private`). They are never
included in the client bundle.

## Data collection

- Every completed step is autosaved to `localStorage` under `ccs:session`, so a reload
  offers **Resume** on the consent screen with the same participant ID.
- **When the participant finishes the review**, the completed session is POSTed to
  `/api/session` and upserted into `public.study_sessions` (keyed by `pid`). Retries are
  idempotent, so a failure can be retried without creating duplicates.
- At the end, **Download my data** saves `study_<PID>.json` and clears the local draft.
  Use **Start a new session** between participants on a shared device.
- Chat transcripts are sent through the Vercel function to Groq to generate replies.
  Completed sessions (including chat and questionnaire responses) are stored in Supabase.
  Mention both in your consent/IRB materials — the consent screen does.
- The stored JSON keeps the original schema: `pid`, `cond`, `reveal`, `t0`, `bg`, `init`,
  `msgs`, `sugg`, `final`, `aware`, `pre`, `post`, `finalEnd`, `srcBlind`, `llm`, `updated`,
  `done`. The table also has convenience columns (`cond`, `completed_at`, `duration_ms`,
  `suggestion_count`, `adopted_count`).
- The `study_sessions` table has RLS enabled with **no policies**, and access is revoked
  from `anon`/`authenticated`. Only the server's secret key (service role) can read or
  write. Query examples are in [`supabase/README.md`](./supabase/README.md).
- **Privacy:** the background form asks for name and affiliation. That is PII even though
  the participant ID is anonymous — restrict database access, and update consent/IRB text
  or drop those fields if the protocol requires anonymity.
- The session also records the selected starter, chat end time, and requested sketches.

## Scripts

| Command           | Purpose                                    |
| ----------------- | ------------------------------------------ |
| `npm run dev`     | Dev server                                 |
| `npm run build`   | Production build (Vercel Build Output API) |
| `npm run preview` | Preview the build locally                  |
| `npm run format`  | Prettier                                   |

## Notes / decisions

- **SvelteKit 3 + Svelte 5 runes.** The page is client-rendered (`ssr = false`) because
  participant IDs and condition randomisation use `crypto` at startup.
- **Prompts live on the server.** The exact wording of the system prompt and idea prompts
  is not in the browser bundle, so it cannot be inspected or edited by participants.
- **Fallbacks are intentionally identical** to the original prototype so a Groq outage does
  not break a session.
- **Database writes are server-only.** `@supabase/server`'s `createAdminClient` is called in
  `/api/session` with the secret key; the publishable key is not used or shipped. Persistence
  is best-effort — the study always completes and offers the JSON download even if Supabase
  is unavailable.
