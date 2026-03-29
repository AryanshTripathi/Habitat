import { useEffect, useState } from "react";
import { Habit } from "../types/schema";
import { getAllHabits } from "../db/habitRepository";

export function useHabits(userId: string) {
	const [habits, setHabits] = useState<Habit[]>([]);
	const [habits_loading, setLoading] = useState(true);

	async function load() {
		setLoading(true);
		const data = await getAllHabits(userId);
		setHabits(data);
		setLoading(false);
	}

	useEffect(() => {
		load();
	}, []);

	return { habits, habits_loading, habit_fetch_reload: load };
}
