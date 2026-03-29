// import { create } from 'zustand';
// import type { Habit } from '../types/schema';
// import { calculateStreak } from '../core/habits';
// import type { IsoDate } from '../core/dates';
// import { startOfToday, toIsoDate } from '../core/dates';
// import { initDb } from '../db/db';
// import {
//   completeHabit,
//   getCompletionsForHabits,
//   getXpTotal,
//   listHabits,
//   softDeleteHabit,
//   uncompleteHabit,
//   upsertHabit,
// } from '../db/habitsRepo';

// export type HabitView = Habit & {
//   isCompletedToday: boolean;
//   streak: number;
// };

// type State = {
//   isHydrated: boolean;
//   habits: HabitView[];
//   xpTotal: number;
//   hydrate: () => Promise<void>;
//   addHabit: (habit: Habit) => Promise<void>;
//   updateHabit: (habit: Habit) => Promise<void>;
//   deleteHabit: (habitId: number) => Promise<void>;
//   toggleCompleteToday: (habitId: number) => Promise<void>;
// };

// function recomputeViews(habits: Habit[], completions: Array<{ habitId: number; isoDate: IsoDate }>) {
//   const today = startOfToday();
//   const todayIso = toIsoDate(today);
//   const map = new Map<number, Set<IsoDate>>();
//   for (const c of completions) {
//     const set = map.get(c.habitId) ?? new Set<IsoDate>();
//     set.add(c.isoDate);
//     map.set(c.habitId, set);
//   }

//   return habits.map((h) => {
//     const set = map.get(h.habit_id) ?? new Set<IsoDate>();
//     return {
//       ...h,
//       isCompletedToday: set.has(todayIso),
//       streak: calculateStreak(h, set, today),
//     };
//   });
// }

// export const useHabitsStore = create<State>((set, get) => ({
//   isHydrated: false,
//   habits: [],
//   xpTotal: 0,
//   hydrate: async () => {
//     await initDb();
//     const habits = await listHabits();
//     const completions = await getCompletionsForHabits(habits.map((h) => h.habit_id));
//     const xpTotal = await getXpTotal();
//     set({
//       isHydrated: true,
//       xpTotal,
//       habits: recomputeViews(
//         habits,
//         completions.map((c) => ({ habitId: c.habitId, isoDate: c.isoDate }))
//       ),
//     });
//   },
//   addHabit: async (habit) => {
//     await upsertHabit(habit);
//     await get().hydrate();
//   },
//   updateHabit: async (habit) => {
//     await upsertHabit(habit);
//     await get().hydrate();
//   },
//   deleteHabit: async (habitId) => {
//     await softDeleteHabit(habitId);
//     await get().hydrate();
//   },
//   toggleCompleteToday: async (habitId) => {
//     const todayIso = toIsoDate(startOfToday());
//     const habit = get().habits.find((h) => h.habit_id === habitId);
//     if (!habit) return;
//     if (habit.isCompletedToday) {
//       await uncompleteHabit(habitId, todayIso);
//     } else {
//       await completeHabit(habitId, todayIso, habit.xp_per_completion);
//     }
//     await get().hydrate();
//   },
// }));

