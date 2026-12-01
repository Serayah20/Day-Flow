# DayFlow

A fluid, motion-rich daily task & habit timeline in a warm nude palette. One file: open `index.html` in a browser. React and Babel load from a CDN, so you need to be online.

- Day switcher (Yesterday / Today / Tomorrow / Next Tomorrow, arrows, any-date picker, swipe, ← →)
- Predictive cue pills (starter dictionary + learned cues, Tab to accept, Enter to add) and one-tap category chips: Gym, Content, Build, Life, Study
- Habits (daily / weekdays / chosen days) with streaks
- Drag to reorder, tap to edit, soft-confirm delete, undo after ticking, "Move to today"
- Time badges with live countdown, in-app chime/banner, optional browser notifications, and a missed-reminders summary when you reopen the app
- Past Logs drawer, plus JSON export/import in Settings (includes your name)
- Animated SVG illustration per task (runner, dumbbell, pot, book, camera, pencil, laptop, glass, moon, broom, candle, phone, star) with a one-time "done" moment, plus a live preview in the input bar
- Welcome screen, time-of-day greeting scene, Day Complete celebration, optional Web Audio sounds, long-press / right-click quick actions

All data stays in your browser's `localStorage` (key `dayflow:v1`), stored under local-time `YYYY-MM-DD` day keys.
