# DayFlow

A fluid, motion-rich daily task & habit timeline in a warm nude palette — with accounts and cloud sync (Supabase).

- Day switcher (Yesterday / Today / Tomorrow / Next Tomorrow, arrows, any-date picker, swipe, ← →)
- Predictive cue pills (starter dictionary + learned cues, Tab to accept, Enter to add) and one-tap category chips: Gym, Content, Build, Life, Study
- Habits (daily / weekdays / chosen days) with streaks
- Drag to reorder, tap to edit, soft-confirm delete, undo after ticking, "Move to today"
- Time badges with live countdown, in-app chime/banner, optional browser notifications, missed-reminder summary
- Past Logs drawer, JSON export/import
- Animated SVG illustration per task, live icon preview, greeting scenes, Day Complete celebration, optional sounds, long-press / right-click quick actions
- **Accounts & sync**: sign up / log in / reset password, data tied to your account, live updates across devices, offline queue

## Deploy on Vercel

This project has **no framework** (it's one HTML file plus a tiny build script), so on Vercel choose the **"Other"** preset — `vercel.json` already sets the build command and output folder.

Add these **Environment Variables** (Project → Settings → Environment Variables, for Production *and* Preview):

| Name | Value |
| --- | --- |
| `SUPABASE_URL` | your project URL, e.g. `https://abcd1234.supabase.co` |
| `SUPABASE_ANON_KEY` | the **anon / public** key (Supabase → Project Settings → API) |

Only the anon key ever goes to the browser — the build refuses to run if it's given a `service_role` or secret key.

### One-time Supabase setup

1. Run the schema SQL (profiles, habits, tasks + RLS policies).
2. **Turn on Realtime for the two tables** so changes appear live on other devices:
   ```sql
   alter publication supabase_realtime add table public.tasks, public.habits;
   ```
   (or Database → Publications → `supabase_realtime` → enable `tasks` and `habits`).
3. **Auth → URL Configuration**: set *Site URL* to your Vercel URL (e.g. `https://dayflow.vercel.app`) and add it to *Redirect URLs*. Password-reset and confirm-email links come back here.
4. Email confirmation can be on or off — the app handles both ("check your inbox to confirm").

## Local development

```bash
npm ci
SUPABASE_URL=https://abcd1234.supabase.co SUPABASE_ANON_KEY=eyJ... npm run build
npx serve dist        # or any static server
```

Opening `index.html` directly (no build) runs DayFlow in **local-only mode**: no accounts, data in this browser's `localStorage` (`dayflow:v1`). `DAYFLOW_LOCAL_ONLY=1 npm run build` builds that mode on purpose.

## Home screen app

`apple-touch-icon.png` (180×180) and `icon-192.png` / `icon-512.png` (in `manifest.json`) are full-bleed terracotta squares with the cream checkmark — iPhone rounds the corners itself. If DayFlow is already on a home screen with the old gray icon, delete it and add it again (Share → Add to Home Screen); iOS only reads the icon when the shortcut is created.

When you change anything in the page's `<head>`, bump `CACHE` in `sw.js` so installed copies drop the old cached page.

## How sync works

- Every change updates the screen first, then is written to a durable **outbox** in `localStorage` and sent to Supabase. If you're offline or a save fails, it stays queued and retries automatically (with backoff, and immediately when you're back online). The header shows **saved ✓**, **saving…** or **offline, will sync**.
- Supabase is the source of truth; a local cache (`dayflow:cache:<user id>`) makes the app open instantly and work offline. The cache is only written after the first load finished, so an empty state can never overwrite saved data.
- Realtime subscriptions on `tasks` and `habits` bring changes from your other devices in live; the app also re-syncs when it regains focus or connection.
- A habit's task for a given day uses a deterministic id and is created with an upsert on `(habit_id, day)`, so two devices can never create duplicates.
- Learned cues and settings (sounds) live on your `profiles` row; browser-notification permission stays per device.
- "Move to today" keeps the original row and sets `carried_to`, then creates the new row on today.
- If you used DayFlow before accounts, the first login shows **"bring my existing tasks into my account"** — tapping it uploads everything, then clears the old local-only copy.
