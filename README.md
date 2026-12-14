# Fitness Planner 2027


<img src="screenshots/week.png" alt="Week view on a phone" width="300">
A private, mobile-first fitness planner. Everything is stored on your device (browser storage); there is no login, server or database.

- **Week**: 52 weeks from Jan 4, 2027. Jan 4 – Apr 4 is pre-filled from the January–March plan. Drag ⠿ to move workouts between days, tap to edit or move to another week, ＋ to add. SoulCycle can't go on Wednesday or weekends; Badminton is locked to its day (unlock in Edit).
- **Fun picks**: Tuesday and Friday (optional). Choose from the list or type your own; edit the list in Settings.
- **HIIT**: 40/20 interval timer and free YouTube video picks.
- **Tests**: Log strength, cardio and body tests and see progress charts.
- **Milestones**: Races and goals with dates.
- **Settings**: Export and import a JSON backup, fill empty weeks from the template, reset.

## Develop

```
npm install
npm run dev
```

`npm run build` writes a static site to `dist/`. Pushing to `main` deploys to GitHub Pages via `.github/workflows/deploy.yml` (set Settings → Pages → Source to "GitHub Actions").
