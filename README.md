# PROJECT RESET 1.0 // NOX

An offline-first personal productivity, self-discipline, habit tracking, and study command centre PWA.

## Core Modules
- **Dashboard**: Daily completion metrics, daily mission, study tracker, habit check-offs, focus timer, RESET-15 shortcut, and weekly performance chart.
- **Study Management**: Subjects & chapters/topics, 25/50/90-minute focus timer (paused time never counted), manual session logging, and session history.
- **RESET-15 Protocol**: Calming 15-minute urge & distraction reset countdown, breathing animation, 7-step guided protocol, and private reflection log.
- **Habit Tracker**: 8 editable default habits, custom habits, weekly calendar, streaks, and 14-day history.
- **Daily Routine**: Editable 6:00 AM–10:30 PM visual timeline with completion tracking.
- **Private Journal & Trigger Tracker**: Local-only journal with mood, energy level, search, and date/mood filters.
- **Analytics Centre**: Real-data Recharts visualizations calculated strictly from stored user activity.
- **NOX Assistant**: Local rule-based daily summaries, study reminders, habit insights, and next-action suggestions.
- **Settings & Data Management**: Profile/targets, sound/theme preferences, JSON export/import, and explicit reset.

## Local Development

```bash
npm install
npm run dev
```

## Production Build

```bash
npm run build
npm run preview
```

## Deploy & Install on Android Chrome (PWA)
1. Deploy this repository to any static HTTPS host (Vercel, Netlify, Cloudflare Pages, or GitHub Pages) with build command `npm run build` and output directory `dist`.
2. Open the deployed `https://` URL in **Chrome on Android**.
3. Tap **⋮** → **Install app** (or **Add to Home screen**).
