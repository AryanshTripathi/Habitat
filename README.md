# Habitat 🌱

A minimalist **habit & productivity tracker** built with React Native (Expo) and Supabase. Habitat helps you build lasting routines by combining habit tracking, to-dos, and a time-blocked daily routine view — all in one place.

---

## Features

### 🔁 Habits
- Create habits with daily, weekly, monthly, or custom frequency
- Assign per-weekday timeframes (e.g. gym at 7–8 AM on Mon/Wed/Fri)
- Track current and longest streaks
- Earn XP on each completion
- Color-code and tag habits for easy scanning

### ✅ Todos & Daily Todos
- Standard to-dos with due dates, XP rewards, tags, and optional timeframes
- **Daily todos** — ephemeral tasks scoped to a single day, useful for one-off items that don't repeat

### 📅 Routine (Timeline View)
- Full 24-hour scrollable timeline for today
- Habits, todos, and daily todos with timeframes appear as colour-coded blocks
- Tap any block to toggle completion with **optimistic UI updates** (instant feedback, synced to DB in background)



### 🔐 Auth & Data
- Supabase Auth (email/password)
- Row Level Security — users only ever access their own data
- Offline-first optimistic updates; DB sync happens in background

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | React Native (Expo SDK 54) |
| Language | TypeScript |
| Navigation | React Navigation v7 (native-stack + bottom-tabs) |
| State | Zustand |
| Backend | Supabase (PostgreSQL + Auth + RLS) |
| Date utils | date-fns |

---

## Project Structure

```
src/
├── components/     # Shared UI components (TaskCard, etc.)
├── contexts/       # Auth context
├── db/             # Supabase repository layer (habits, todos, daily todos, users)
├── hooks/          # Custom hooks (useHabitsWithTodayStatus, useDailyTodosForDate, …)
├── navigation/     # Stack & tab navigator definitions
├── routine/        # Routine snapshot writer
├── screens/        # App screens (Habits, Routine, Todos, Analytics, …)
├── state/          # Zustand stores
├── types/          # Shared TypeScript types & DB schema
├── ui/             # Theme tokens (colors, typography)
└── utils/          # Helper utilities
```

---

## Getting Started

### Prerequisites
- Node.js ≥ 18
- Expo CLI (`npm install -g expo-cli`)
- A [Supabase](https://supabase.com) project

### 1. Clone and install

```bash
git clone https://github.com/your-username/habitat.git
cd habitat
npm install
```

### 2. Set up Supabase

Run the migration in the Supabase SQL editor:

```bash
# Copy and paste the contents of supabase_migration.sql
# into Supabase Dashboard → SQL Editor → Run
```

### 3. Configure environment

Create a `.env.local` file in the project root:

```env
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

### 4. Start the development server

```bash
npm start          # Expo Go / dev client
npm run android    # Android emulator
npm run ios        # iOS simulator (macOS only)
```

---

## Database Schema (overview)

```
habits                  — user's recurring habits (frequency, streaks, XP, timeframes)
habit_weekday_timeframes — per-weekday time overrides for a habit
habit_completions       — one row per habit per day when completed
todos                   — standard tasks with due dates
daily_todos             — ephemeral day-scoped tasks
```

All tables use Row Level Security — each user can only read/write their own rows.

---

## Roadmap (Upcoming Features)

- [ ] **Push Notifications:** Local reminders based on habit timeframes using `expo-notifications`.
- [ ] **Drag-and-Drop Scheduling UI:** Interactive 24-hour timeline using `react-native-gesture-handler` and `reanimated` to assign times to unscheduled tasks.
- [ ] **Live Analytics Dashboard:** Supabase-powered completion heatmaps, streak tracking, and weekly/monthly reflections.
- [ ] **Gamification (XP & Levelling):** A user profile system that calculates global user level based on XP earned from completions.
- [ ] **Offline Persistence:** Caching routines and habits via `AsyncStorage` to allow offline viewing and background syncing.
- [ ] **Home Screen Widgets:** iOS/Android widgets displaying the daily routine snapshot.

---

## License

MIT
