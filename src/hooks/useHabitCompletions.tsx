import { useEffect, useState } from "react";
import { HabitCompletion } from "../types/schema";
import { getCompletionForDate } from "../db/habitRepository";

export function useHabitCompletions(habitId: string, dateStr: string) {
	const [completion, setCompletion] = useState<HabitCompletion | null>(null);
	const [loading, setLoading] = useState(true);

	useEffect(() => {
		let cancelled = false;
		async function load() {
			setLoading(true);
			const data = await getCompletionForDate(habitId, dateStr);
			if (!cancelled) {
				setCompletion(data);
				setLoading(false);
			}
		}
		load();

		return () => {
			cancelled = true;
		};
	}, [habitId, dateStr]);

	return { completion, completions_loading: loading };
}
