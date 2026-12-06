# Co-Creation Study

A web app for running a study on how AI suggestions shape a person's project goals.
It is a SvelteKit port of the original single-file prototype (`reference/original-study.html`),
with the same visual design, study flow, and data schema — plus a real LLM behind a
server-side [Groq](https://console.groq.com/docs/overview) proxy.

Live deployment: **https://co-creation-study-iota.vercel.app**

---

## What the study does

1. Consent, background questions, and a description of the participant's project idea.
2. A short practice chat (not analysed), then the real chat about their project.
3. The assistant gives **five pre-planned suggestions** — after the participant's
   2nd, 4th, 6th, 8th, and 10th messages — each escalating in how much it changes the project.
4. Participants describe their project again, rate ownership / control / commitment, then
   review the result and decide whether the suggested elements stay.
5. Debrief and a JSON download of the session.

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

## Deploying to Vercel

The project uses `@sveltejs/adapter-vercel` with the `nodejs22.x` runtime.

```bash
vercel link --project co-creation-study
vercel env add GROQ_API_KEY production
vercel --prod
```

Or add the key in the Vercel dashboard: **Project → Settings → Environment Variables**
(`GROQ_API_KEY`, optionally `GROQ_MODEL`), then redeploy.

The API key is only read on the server (`src/env.js` + `$app/env/private`). It is never
included in the client bundle.

## Data collection

- Every completed step is autosaved to `localStorage` under `ccs:session`, so a reload
  offers **Resume** on the consent screen with the same participant ID.
- At the end, **Download my data** saves `study_<PID>.json` and clears the local draft.
  Use **Start a new session** between participants on a shared device.
- No data is stored on the server. Chat transcripts are sent through the Vercel function
  to Groq to generate replies — mention this in your consent/IRB materials (the consent
  screen already does).
- The downloaded JSON keeps the original schema: `pid`, `cond`, `reveal`, `t0`, `bg`,
  `init`, `msgs`, `sugg`, `final`, `aware`, `pre`, `post`, `finalEnd`, `srcBlind`, `llm`,
  `updated`, `done`.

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
- **Practice suggestions are discarded.** Only real-chat suggestions are stored, matching
  the original study logic.
- **Fallbacks are intentionally identical** to the original prototype so a Groq outage does
  not break a session.
