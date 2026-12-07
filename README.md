<div align="center">

<img src="assets/hero.svg" alt="Co-Creation Study: an animated banner in which a coral human-drawn line and a violet AI-drawn line take turns building one shared project line" width="100%">

<br>

[![Live demo](https://img.shields.io/badge/live_demo-open_the_study-8b7bff?style=for-the-badge)](https://co-creation-study-iota.vercel.app)

![SvelteKit](https://img.shields.io/badge/SvelteKit-ff3e00?style=flat-square&logo=svelte&logoColor=white)
![Svelte 5](https://img.shields.io/badge/Svelte_5-runes-ff3e00?style=flat-square&logo=svelte&logoColor=white)
![Groq](https://img.shields.io/badge/Groq-LLM_proxy-f55036?style=flat-square)
![Supabase](https://img.shields.io/badge/Supabase-study_data-3ecf8e?style=flat-square&logo=supabase&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-deployed-000000?style=flat-square&logo=vercel&logoColor=white)
![Research](https://img.shields.io/badge/research-human--AI_interaction-8b7bff?style=flat-square)

**[The Question](#-the-big-question)** · **[Three Flavors](#-three-flavors-of-ai)** · **[The Journey](#-the-participant-journey)** · **[Run It](#-run-it-locally)** · **[The Data](#-where-the-data-goes)** · **[Under the Hood](#-under-the-hood)**

<table align="center">
<tr>
<td align="center"><h2>3</h2><sub>flavors of AI</sub></td>
<td align="center"><h2>≤ 5</h2><sub>nudges per chat</sub></td>
<td align="center"><h2>3</h2><sub>ratings: ownership,<br>control, commitment</sub></td>
<td align="center"><h2>1</h2><sub>big question</sub></td>
</tr>
</table>

</div>

---

## 🎯 The Big Question

You sit down with a half-formed idea for a project. An AI chimes in with something clever. A few messages later, your project looks… *different*.

> **So — whose project is it now?**

**Co-Creation Study** is a web app for running a study on exactly that: *how AI suggestions shape a person's project goals.* It's a SvelteKit port of the original single-file prototype ([`reference/original-study.html`](reference/original-study.html)), with a guided project workspace and a real LLM behind a server-side [Groq](https://console.groq.com/docs/overview) proxy.

<p align="center">
  <img src="assets/chat-loop.svg" alt="Animated timeline of ten participant messages. After messages 2, 4, 6, 8 and 10 an AI suggestion card pops up, each one bigger than the last" width="100%">
</p>

The assistant schedules **up to five suggestions**, one after the participant's 2nd, 4th, 6th, 8th and 10th messages. Each one escalates in how much it changes the project. Along the way, participants can ask for inline concept boards or screen sketches, and they can end the chat whenever they like.

<sub>👉 Want to poke at it? Jump to [Run It Locally](#-run-it-locally) first. Finishing a session on the live site can save a real one (details [below](#-where-the-data-goes)).</sub>

---

## 🎰 Three Flavors of AI

Every participant is randomly assigned one flavor. The flavor decides **how the suggestions are delivered**.

<p align="center">
  <img src="assets/conditions.svg" alt="Three looping mini-demos. A: the participant clicks a button to pull an idea. B: the assistant offers an idea and the participant accepts it. C: the assistant presents the idea directly" width="100%">
</p>

| Hash | Condition | Nickname | How the idea arrives |
| :--: | :-------: | -------- | -------------------- |
| `#A` | **A** | The Vending Machine | Participant clicks **✦ Get another idea** |
| `#B` | **B** | The Polite Waiter | Assistant offers an idea; participant accepts or declines |
| `#C` | **C** | The Bold Roommate | Assistant presents the idea directly |

<details>
<summary>🎟️ <b>Want to pick your own flavor?</b></summary>

<br>

Open the app with a hash to force a condition (for example `/#B`), or with no hash for random assignment.

The assigned condition is stored in `session.cond`, so a resumed session keeps its flavor. **No flavor-swapping mid-study.** 🍦

</details>

---

## 🧭 The Participant Journey

<p align="center">
  <img src="assets/journey.svg" alt="An animated dot travels through five stations: consent, pick a spark, chat with the AI, reflect and rate, debrief" width="100%">
</p>

1. **Consent & background.** Give consent and answer a few background questions.
2. **Pick a spark.** Choose an editable starter or write your own idea, read the chat guide, and begin the project chat.
3. **Chat & nudges.** Type a message or tap a conversation starter. Ask for a sketch or end the chat at any point. Sketches use a fixed palette and can display requested colors as text labels. The assistant schedules up to five suggestions (after messages 2, 4, 6, 8 and 10), each escalating in how much it changes the project, delivered according to the assigned [flavor](#-three-flavors-of-ai).
4. **Reflect.** Describe the project again, rate **ownership / control / commitment**, then review the result and decide whether the suggested elements stay.
5. **Debrief.** The session is saved to the study database, with a JSON download as backup.

---

## 🚀 Run It Locally

```bash
npm install
cp .env.example .env      # then add your Groq key
npm run dev
```

Create a key at [console.groq.com/keys](https://console.groq.com/keys) and put it in `.env`:

```bash
GROQ_API_KEY=gsk_...
GROQ_MODEL=openai/gpt-oss-120b
```

| Variable | What it's for |
| -------- | ------------- |
| `GROQ_API_KEY` | The real LLM behind the chat. Without it, the study falls back to canned replies. |
| `GROQ_MODEL` | Optional. Which Groq model to use (example above). |
| `SUPABASE_URL`, `SUPABASE_SECRET_KEY` | Optional locally. Needed to save completed sessions to the database. |

**Is the robot awake?**

```bash
curl http://localhost:5173/api/chat
# {"ok":true,"configured":true,"model":"openai/gpt-oss-120b"}
```

### 🪂 If the robot takes a nap

The study still runs. If the key is missing or Groq fails, the server returns an error and the browser falls back to deterministic replies and pre-written ideas (the same copy as the original prototype). `session.llm` records whether any model request succeeded during the session. That keeps a participant from getting stuck mid-session.

> [!IMPORTANT]
> For real data collection, make sure `/api/chat` reports `"configured": true`.

<details>
<summary>🗄️ <b>Database (optional locally)</b></summary>

<br>

Completed sessions are saved to Supabase through `/api/session`. Follow [`supabase/README.md`](supabase/README.md) to create the table and the secret key, then add:

```bash
SUPABASE_URL=https://<project-ref>.supabase.co
SUPABASE_SECRET_KEY=sb_secret_...
```

If these are missing, the app still runs end-to-end and asks the participant to download the JSON instead. If a configured database save fails, the debrief offers **Retry save**.

</details>

> [!TIP]
> Want to demo the study without writing anything to the database? Run it locally **without** the Supabase keys. Everything works, and you finish with the JSON download.

---

## 🧳 Where the Data Goes

- **Autosave.** Every completed step is saved to `localStorage` under `ccs:session`, so a reload offers **Resume** on the consent screen with the same participant ID.
- **On finish.** When the participant completes the review, the session is POSTed to `/api/session` and upserted into `public.study_sessions`, keyed by `pid`. Retries are idempotent, so a failed save can be retried without creating duplicates.
- **Download my data.** At the end, this saves `study_<PID>.json` and clears the local draft. Use **Start a new session** between participants on a shared device.
- **Chat transcripts** go through the Vercel function to Groq to generate replies. **Completed sessions** (chat and questionnaire responses included) are stored in Supabase. Mention both in your consent/IRB materials. The consent screen does.
- **Access.** The `study_sessions` table has RLS enabled with **no policies**, and access is revoked from `anon` and `authenticated`. Only the server's secret key (service role) can read or write. Query examples live in [`supabase/README.md`](supabase/README.md).
- The session also records the selected starter, the chat end time, and any requested sketches.

> [!WARNING]
> **Privacy.** The background form asks for name and affiliation. That is PII even though the participant ID is anonymous. Restrict database access, and update the consent/IRB text (or drop those fields) if your protocol requires anonymity.

<details>
<summary>📦 <b>What a stored session looks like</b></summary>

<br>

The stored JSON keeps the original schema:

`pid` · `cond` · `reveal` · `t0` · `bg` · `init` · `msgs` · `sugg` · `final` · `aware` · `pre` · `post` · `finalEnd` · `srcBlind` · `llm` · `updated` · `done`

The table also has convenience columns: `cond`, `completed_at`, `duration_ms`, `suggestion_count`, `adopted_count`.

</details>

---

## 🔧 Under the Hood

<details>
<summary>🗂️ <b>Project layout</b></summary>

<br>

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
      Sketch.svelte        # inline concept board or screen sketch
    study/
      api.js                 # browser → /api/session (save completed session)
      config.js              # suggestion schedule, labels, fallback copy
      llm.js                 # browser client for /api/chat (with fallbacks)
      sketch.js              # sketch requests, parsing and fallback boards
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

</details>

<details>
<summary>☁️ <b>Deploying to Vercel</b></summary>

<br>

The project uses `@sveltejs/adapter-vercel` with the `nodejs22.x` runtime.

GitHub is connected to the Vercel project (`sagarnewpane/co-creation-study`). Pushes to `main` trigger production deployment checks. Check the Vercel status on the commit to confirm deployment.

```bash
vercel link --project co-creation-study
vercel env add GROQ_API_KEY production
vercel env add SUPABASE_URL production
vercel env add SUPABASE_SECRET_KEY production
vercel --prod
```

Or add the keys in the Vercel dashboard (**Project → Settings → Environment Variables**: `GROQ_API_KEY`, optionally `GROQ_MODEL`, `SUPABASE_URL`, `SUPABASE_SECRET_KEY`) and redeploy.

All keys are only read on the server (`src/env.js` + `$app/env/private`). They are never included in the client bundle.

</details>

### 🧰 Scripts

| Command | What it does |
| ------- | ------------ |
| `npm run dev` | Dev server |
| `npm run build` | Production build (Vercel Build Output API) |
| `npm run preview` | Preview the build locally |
| `npm run format` | Prettier |

### 🧠 Design decisions

- **SvelteKit 3 + Svelte 5 runes.** The page is client-rendered (`ssr = false`) because participant IDs and condition randomisation use `crypto` at startup.
- **Prompts live on the server.** The exact wording of the system prompt and the idea prompts never reaches the browser bundle, so participants can't inspect or edit it. (Nice try, though. 🕵️)
- **Fallbacks are intentionally identical to the original prototype**, so a Groq outage doesn't break a session.
- **Database writes are server-only.** `@supabase/server`'s `createAdminClient` is called in `/api/session` with the secret key; the publishable key is not used or shipped. Persistence is best-effort: the study always completes and offers the JSON download, even if Supabase is unavailable.

---

<p align="center">
  <img src="assets/footer.svg" alt="Thanks for co-creating! Now, how much of this idea feels like yours?" width="100%">
</p>
