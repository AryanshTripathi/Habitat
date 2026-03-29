import { useState, useEffect } from "react";
import { getDailyTodosForDate } from "../db/dailyTodoRepository";
import type { DailyTodo } from "../types/schema";

export function useDailyTodosForDate(userId: string, dateStr: string) {
	const [dailyTodos, setDailyTodos] = useState<DailyTodo[]>([]);
	const [loading, setLoading] = useState(true);

	const fetchDailyTodos = async () => {
		try {
			setLoading(true);
			const todos = await getDailyTodosForDate(userId, dateStr);
			setDailyTodos(todos);
		} catch (error) {
			console.error("Error fetching daily todos:", error);
		} finally {
			setLoading(false);
		}
	};

	useEffect(() => {
		fetchDailyTodos();
	}, [userId, dateStr]);

	const refresh = () => {
		fetchDailyTodos();
	};

	return { dailyTodos, loading, refresh };
}
