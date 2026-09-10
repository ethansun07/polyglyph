# Polyglyph

ሰላም! **[polyglyph-theta.vercel.app](https://polyglyph-theta.vercel.app/)**

Learn to **read and write the Amharic Fidel script (Ethiopia)**, completely free, right in your browser.

## Why I built this

I started building this website a few months before my trip to Ethiopia and thought it'd be 
cool to actually be able to read the signs and characters around me. I searched far and wide 
for an app to teach me the Amharic alphabet and came up empty, so I built one. Maybe you have 
a similar reason for wanting to learn to read Amharic.

That said, the **main audience for this site is heritage speakers**: people who already speak
Amharic (many Ethiopian-Americans, for example) but never learned to read or write it. If
you're a complete beginner to the language, this is still a great place to start, since
learning the script is the natural first step before anything else.

**Note:** I don't speak Amharic myself. If you notice anything wrong in a note or lesson,
please let me know, I'd genuinely appreciate it!

## What it teaches (and what it doesn't)

This app is laser-focused on the **script itself**, not the spoken language. It won't teach
you Amharic grammar or vocabulary beyond a handful of common everyday phrases, which are
included specifically because they help reinforce the alphabet in real context, not to teach
you to hold a conversation. If you'd like to learn to navigate the script, that's exactly what
this is for.

## Features

- A structured, 7-level curriculum covering the full Fidel script
- Multiple choice quizzes (visual + audio) with spaced-repetition-based mastery tracking
- Handwriting practice with real stroke recognition, right on a canvas
- Flashcards and a common-phrases mode (~86 everyday phrases, plus a final test)
- A "Read" mode: curated sentences and dialogues, real Amharic children's stories, and
  live AI-generated sentences for extra practice
- Works great on both phone and computer, no account required (optional Google sign-in
  syncs your progress across devices)

## Feedback

This is a labor of love and I'm actively iterating on it. If something's confusing, broken,
or just not as good as it could be, please use the **feedback form under Settings** in the
app, or open a GitHub issue. I'd love to know what you think before expanding further.

## Roadmap

The name is a hint: I'd like Polyglyph to eventually teach more than one script. Once I've
gotten enough feedback on the current version, the plan is to expand into:

1. **Tigrinya and Ge'ez** first, since they're closely related to Amharic's Fidel script
2. Further out: **Arabic**, **Cyrillic**, and even **Mandarin**

For now, all the focus is on making the Amharic experience as good as it can be.

---

## Tech stack

- **Frontend**: React 18 + Vite (no router, state-based page switching)
- **Backend**: Node.js + Express, raw SQL via `pg` (no ORM)
- **Database**: PostgreSQL ([Neon](https://neon.tech) in production)
- **Auth**: Firebase Authentication (anonymous guest sessions + optional Google sign-in)
- **AI / Audio**: Google Gemini (live sentence generation) + Google Cloud Text-to-Speech
- **Hosting**: [Vercel](https://vercel.com) (frontend), [Render](https://render.com) (backend)

## Running it locally

Works the same way on **Windows, macOS, and Linux** — everything below is plain Node.js
and npm, no OS-specific steps required.

### Prerequisites

- [Node.js](https://nodejs.org) 18 or later (includes npm)
- A PostgreSQL database — either installed locally, or (recommended, especially on
  Windows, since it needs zero local setup) a free instance from
  [neon.tech](https://neon.tech)
- `git`

### 1. Clone the repo

```bash
git clone https://github.com/ethansun07/polyglyph.git
cd polyglyph
```

### 2. Run the frontend

```bash
npm install
npm run dev
```

Opens at **http://localhost:5173**. This alone is enough to click around the app —
Firebase auth works out of the box since its client config is public and already committed.
Anything that talks to the backend (saving progress across sessions, admin tools, live AI
sentence generation) needs step 3 too.

The default `.env.example` at the repo root already points `VITE_API_URL` at
`http://localhost:3001/api`, matching the backend's default port below — copy it to `.env`
only if you need to point at something else.

### 3. Run the backend

```bash
cd server
npm install
cp .env.example .env
```

Open `.env` and fill in:

- **Database**: either fill in `DB_HOST`/`DB_NAME`/`DB_USER`/`DB_PASSWORD` for a local
  Postgres install, or set `DATABASE_URL` to a connection string from a hosted database
  like Neon (simplest option on every OS, since there's nothing to install).
- **`GOOGLE_API_KEY`** (Google Cloud Text-to-Speech) and **`GEMINI_API_KEY`** (Gemini) are
  only needed for audio generation and the live "Generate a sentence" feature. Everything
  else in the app works fine without them.

Load the schema into your database once:

```bash
psql <your-db-name> -f ../db/schema.sql
```

(No local `psql` client, e.g. on Windows without one installed? Paste the contents of
`db/schema.sql` into your database provider's web SQL editor instead — Neon's console has
one built in.)

Then start the server:

```bash
npm run dev
```

Runs at **http://localhost:3001**. With both the frontend and backend running, everything
works end to end.

---

The site is completely free. If you, or anyone you know, would like to learn this
beautiful script, please try it out and share it. አመሰግናለሁ!
