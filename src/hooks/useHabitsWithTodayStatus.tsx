import { useEffect, useState, useCallback } from "react";
import { Habit } from "../types/schema";
import {
	getAllCompletionsForDate,
	getAllHabits,
	markHabitComplete,
} from "../db/habitRepository";

export function useHabitsWithTodayStatus(userId: string, dateStr: string) {
	const [data, setData] = useState<(Habit & { completedToday: boolean })[]>([]);
	const [loading, setLoading] = useState(true);
	const [refreshTrigger, setRefreshTrigger] = useState(0);

	const refresh = useCallback(() => {
		setRefreshTrigger((prev) => prev + 1);
	}, []);

	useEffect(() => {
		async function load() {
			if (data.length === 0) {
				setLoading(true);
			}

			const habits = await getAllHabits(userId);
			const completions = await getAllCompletionsForDate(dateStr);

			const completionMap = new Map(completions.map((c) => [c.habit_id, true]));

			const merged = habits.map((habit) => ({
				...habit,
				completedToday: completionMap.has(habit.habit_id),
			}));

			setData(merged);
			setLoading(false);
		}

		load();
	}, [userId, dateStr, refreshTrigger]);

	return { habits: data, loading, refresh };
}
