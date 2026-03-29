import AsyncStorage from "@react-native-async-storage/async-storage";
import type { DailyTodo } from "../types/schema";
import { mockDailyTodos } from "../mock";

// Logging utility
const logStorage = (operation: string, data?: any, error?: any) => {
	const timestamp = new Date().toISOString();
	if (error) {
		console.error(`[STORAGE:${operation}] ${timestamp} - ERROR:`, error);
	} else {
		console.log(`[STORAGE:${operation}] ${timestamp} - DATA:`, data);
	}
};

const KEYS = {
	DAILY_TODOS: "daily_todos",
} as const;

export async function getStoredDailyTodos(): Promise<DailyTodo[]> {
	logStorage("getStoredDailyTodos_START");
	try {
		const stored = await AsyncStorage.getItem(KEYS.DAILY_TODOS);
		if (stored) {
			const parsed = JSON.parse(stored);
			logStorage("getStoredDailyTodos_SUCCESS", { count: parsed.length });
			return parsed;
		}
		logStorage("getStoredDailyTodos_NO_DATA", "Using mock data");
		return mockDailyTodos;
	} catch (error) {
		logStorage("getStoredDailyTodos_ERROR", null, error);
		return mockDailyTodos;
	}
}

export async function setStoredDailyTodos(dailyTodos: DailyTodo[]): Promise<void> {
	logStorage("setStoredDailyTodos_START", { count: dailyTodos.length });
	try {
		await AsyncStorage.setItem(KEYS.DAILY_TODOS, JSON.stringify(dailyTodos));
		logStorage("setStoredDailyTodos_SUCCESS", { count: dailyTodos.length });
	} catch (error) {
		logStorage("setStoredDailyTodos_ERROR", null, error);
	}
}

export async function clearStoredDailyTodos(): Promise<void> {
	logStorage("clearStoredDailyTodos_START");
	try {
		await AsyncStorage.removeItem(KEYS.DAILY_TODOS);
		logStorage("clearStoredDailyTodos_SUCCESS");
	} catch (error) {
		logStorage("clearStoredDailyTodos_ERROR", null, error);
	}
}
