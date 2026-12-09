# Client Meetings

A separate small app for you (not for your LV People clients' staff). It records the discussion with a client, writes the transcript, a summary, and for every work area or focus area discussed, a strategy and a step-by-step plan.

Address after deploy: **https://lv-people.pages.dev/meetings/** (sign in with an LV People login whose e-mail is on the allowed list).

## What it does

1. **Add the discussion** in one of three ways: record in the browser (phone or laptop), upload a recording (mp3, m4a, wav, webm, up to 50 MB), or paste notes or a transcript.
2. **Transcript**: ElevenLabs Scribe turns the audio into text. It handles Hindi, English and Hinglish and separates the voices (Voice 0, Voice 1…). You name them ("Me", "Client").
3. **Summary & plan**: Claude writes:
   - Summary: headline, overview, client goals, key points, decisions, action items (who, by when), what you promised and what the client promised, concerns, open questions
   - Strategy: one card per focus area, with priority, objective, strategy, step-by-step plan (who, when), how to measure it, risks. Each step is marked **discussed** (said in the meeting) or **suggested** (expert suggestion to check with the client)
   - Plan: quick wins for the first 7 days, a phased roadmap, the agenda for the next meeting
   - A follow-up message for the client (copy, or send on WhatsApp)
   - Analysis: how much of the talk was on the agenda and how much off it, how much was positive, neutral and negative, time spent per topic, which agenda points were covered, and the main positive and negative moments.
     Claude only tags which lines are about which topic, on or off the agenda, and their tone; the percentages are worked out by the server from speaking time (recordings) or text length (pasted notes), so they add up to 100 and come out the same way every time. Without an agenda, the talk is judged against the meeting title and the purpose said at the start.
   The output language is your choice for each meeting: Hinglish, English or Hindi.
4. Print / save as PDF, copy as text, your own notes, play the recording from any line of the transcript, make the summary again (for example after naming the voices).

**More than one recording in a meeting.** On a meeting that has a transcript, "＋ Add another recording" uploads one more file (for example the second half, or a WhatsApp voice note about the meeting). Its transcript is added after the current one as part 2, 3 …, with its own voices ("Voice 0 (part 2)"); then "Make summary & plan" makes one summary of all parts. The transcript shows each part with its own player. The files are `<user>/<meeting>-p2.<ext>` and are listed in `meetings.extra_audio`.

If the page closes during a recording, the recording is kept on that device and offered again on the Meetings page.

## Parts

| Part | File |
|---|---|
| Screen | `app/meetings/index.html` (one page, does not touch LV People) |
| Database | `server/meetings.sql`: tables `meetings`, `meeting_members`, security rules, private bucket `meetings` |
| Server function | `supabase/functions/meeting-assistant/` (`index.ts` steps and checks, `analyse.ts` ElevenLabs + Claude, `analyse_test.ts`) |

**Security**: each person sees only their own meetings. Only e-mails in `meeting_members` can use the app. Recordings are in a private bucket in each person's own folder. The browser cannot write a transcript or summary; only the server function writes them. The API keys stay in Supabase secrets.

## Setup (one time)

1. **Database.** Supabase > SQL Editor > paste `server/meetings.sql` > Run (safe to run again). Then add yourself:
   ```sql
   insert into public.meeting_members (email, name) values ('your-login-email', 'Your name');
   ```
2. **ElevenLabs key.** elevenlabs.io > Developers > API keys > create a key with the Speech to Text permission.
3. **Secrets.** Supabase > Edge Functions > Secrets: add `ELEVENLABS_API_KEY`. `ANTHROPIC_API_KEY` is already there if the HR Assistant is set up (secrets are shared by all functions). Other settings and their defaults are in `supabase/functions/meeting-assistant/.env.example`.
4. **Function.** On your computer, in this repository:
   ```
   supabase functions deploy meeting-assistant
   ```
5. **Screen.** Push to the branch that Cloudflare Pages deploys; the page is in `app/meetings/`.

## Costs (approximate, check current prices)

- ElevenLabs Scribe: billed per hour of audio (see your ElevenLabs plan).
- Claude Opus 5.5 ($4 per million input tokens, $20 per million output tokens): a 1-hour meeting is about 15,000–25,000 tokens in and 6,000–12,000 out, plus thinking, so roughly ₹20–50 per meeting. To spend less, set `MEETING_LLM_EFFORT=medium` or `MEETING_LLM_MODEL=claude-sonnet-5-5`.

## Meetings and interviews

The list has two buttons: **＋ New meeting** and **＋ New interview**. Filter chips show all, only meetings or only interviews.

**New meeting**: client, date and time, language, title, background, agenda.
**New interview**: client company, date and time, language, interviewee name, designation, job description (JD), questions.
- **JD**: paste it, or load a PDF / Word (.docx) / .txt file. Choosing a designation that was saved before fills in its JD and questions.
- **Questions**: write your own (one per line), load a saved template, or **Suggest questions from the JD** (Claude writes about 10 open questions that check the JD's requirements; edit them as you like).
- **Save as template** keeps the JD and questions for that designation, for the next candidate.

Then **Save & start now**, or **Save for later**: it appears under **Upcoming** on the list (by date and time) with a **Start** button. On a saved interview, **⧉ Copy for next candidate** opens a new form with the same company, designation, JD and questions, and an empty name and time.

**Start** offers:
- 🧑‍🤝‍🧑 **Face to face**: one recording from this device's mic (phone or laptop).
- 💻 **Online (Google Meet)**: two recordings (see below).
- 📁 **Upload recording**.
- 📝 **Paste notes** (meetings only).

For an interview the questions show one by one while recording; **Next question** marks when each was asked.

### Online (Google Meet)

From a laptop or computer (Chrome or Edge), not a phone (on a phone the call app holds the mic):
1. Open Google Meet in a **Chrome tab**, put on **earphones**.
2. **Start → Online** → Chrome asks what to share: choose the **Meet tab** and tick **Share tab audio**.
3. The app records **two separate recordings**: your mic (you) and the Meet tab's sound (the other people).
4. **Stop & save** uploads both (in resumable pieces) and starts the transcript: both are transcribed side by side and put on one timeline, your lines as "Me". In an interview with one voice on the call, that voice is named the interviewee; in a meeting, name the voices with **Who is who**. Without earphones the mic also hears the call; a mic line that overlaps a call line in time and shares at least half of its words is dropped as that echo.

### What the report has

- **Meeting**: summary, agenda covered, decisions, action items, follow-up message, strategy and plan (as above).
- **Interview**: for each question the answer in short, 1–2 exact quotes with their time and observations; strengths, concerns, themes about the company, follow-up questions and the mood. With a JD, a **Fit for <designation>** table: each main requirement of the JD with ✅ Good / 🟡 Partly / ❌ Weak / ⚪ Not asked, the evidence and quotes, and a short fit summary. There is no percentage or score and no hire / reject verdict: it is a suggestion from the answers, the decision is yours. Without a JD, the report has a **Draft JD** instead: purpose, responsibilities, skills and experience, made from the questions, the answers and the whole talk (it describes the job, not the candidate), plus points to add that did not come up (salary, timing…). **Copy JD**, or **Save as JD for <designation>** (saved in the designation's template, so the next interview for it fills in this JD and gets the fit check). Claude is told to judge only on evidence about the work, never on age, gender, religion, caste, family, health or looks.

Data: `meetings.kind` (`meeting` / `interview`), `scheduled_at`, `started_at` (empty while it is upcoming), `interviewee`, `interviewee_role`, `jd`, `questions`, `question_marks` ([{i, t}] seconds), `guest_audio_path` (`<user>/<meeting>-guest.<ext>`), `guest_offset_ms`; templates (designation, JD, questions) in `interview_templates`. Server action `suggest_questions` writes the suggested questions. Cost: an online recording is two recordings, so ElevenLabs bills about twice its length.

## How the summary is made (long meetings)

The Supabase free plan stops a server call after about 150 seconds, and one call writing everything for a 1-hour meeting takes longer. So the summary is made in parts, each in its own server call, side by side:

| Part | What it writes |
|---|---|
| Summary | summary, follow-up message, agenda points covered, mood |
| Interview report (interviews, in place of Summary, Strategy and Plan) | the answers, JD fit and overall view |
| Strategy | the work areas with steps, KPIs and risks (then starts the Plan) |
| Plan | the roadmap, quick wins and next meeting agenda, from the strategy |
| Analysis 1, 2, … | topic, on/off agenda and tone of about 200 transcript lines each |

The part that finishes last puts them together. A part stops itself after 135 seconds with "took too long" instead of being cut off silently; a part that shows "running" for more than 3 minutes is treated as stopped. "Start again" runs only the parts that did not finish. A 1-hour meeting takes about 2–3 minutes.
Logic: `supabase/functions/meeting-assistant/parts.ts` (tests in `parts_test.ts`); state in `meetings.jobs`.

## Limits

- 50 MB per recording (the Supabase free-plan file limit). A browser recording uses about 15 MB per hour, so about 3 hours fit.
- Each step runs in the background of the server function. If a step shows "running" for more than 10 minutes, the page offers to start it again.
- The AI can mishear words or mix up voices. Read the summary before you share it; check every "suggested" step with the client.
- Always tell the client the meeting is being recorded and take their permission.
