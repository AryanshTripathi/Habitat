import AsyncStorage from "@react-native-async-storage/async-storage";
import type {
	Habit,
	HabitWeekdayTimeframe,
	HabitCompletion,
} from "../types/schema";
import {
	mockHabits,
	mockHabitWeekdayTimeframes,
	mockHabitCompletions,
} from "../mock";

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
	HABITS: "habits",
	TIMEFRAMES: "habit_weekday_timeframes",
	COMPLETIONS: "habit_completions",
} as const;

export async function getStoredHabits(): Promise<Habit[]> {
	logStorage("getStoredHabits_START");
	try {
		const raw = await AsyncStorage.getItem(KEYS.HABITS);
		if (!raw) {
			logStorage("getStoredHabits_NO_DATA", {
				usingMock: false,
			});
			return [];
		}
		const parsed = JSON.parse(raw) as Habit[];
		logStorage("getStoredHabits_SUCCESS", {
			count: parsed.length,
			data: parsed,
		});
		return parsed;
	} catch (error) {
		logStorage("getStoredHabits_ERROR", null, error);
		return [];
	}
}

export async function setStoredHabits(habits: Habit[]): Promise<void> {
	logStorage("setStoredHabits_START", { count: habits.length });
	try {
		await AsyncStorage.setItem(KEYS.HABITS, JSON.stringify(habits));
		logStorage("setStoredHabits_SUCCESS", { count: habits.length });
	} catch (error) {
		logStorage("setStoredHabits_ERROR", { count: habits.length }, error);
		throw error;
	}
}

export async function getStoredTimeframes(): Promise<HabitWeekdayTimeframe[]> {
	logStorage("getStoredTimeframes_START");
	try {
		const raw = await AsyncStorage.getItem(KEYS.TIMEFRAMES);
		if (!raw) {
			logStorage("getStoredTimeframes_NO_DATA", {
				usingMock: false,
			});
			return [];
		}
		const parsed = JSON.parse(raw) as HabitWeekdayTimeframe[];
		logStorage("getStoredTimeframes_SUCCESS", { count: parsed.length });
		return parsed;
	} catch (error) {
		logStorage("getStoredTimeframes_ERROR", null, error);
		return [];
	}
}

export async function setStoredTimeframes(
	timeframes: HabitWeekdayTimeframe[],
): Promise<void> {
	logStorage("setStoredTimeframes_START", { count: timeframes.length });
	try {
		await AsyncStorage.setItem(KEYS.TIMEFRAMES, JSON.stringify(timeframes));
		logStorage("setStoredTimeframes_SUCCESS", { count: timeframes.length });
	} catch (error) {
		logStorage(
			"setStoredTimeframes_ERROR",
			{ count: timeframes.length },
			error,
		);
		throw error;
	}
}

export async function getStoredCompletions(): Promise<HabitCompletion[]> {
	logStorage("getStoredCompletions_START");
	try {
		const raw = await AsyncStorage.getItem(KEYS.COMPLETIONS);
		if (!raw) {
			logStorage("getStoredCompletions_NO_DATA", {
				usingMock: false,
			});
			return [];
		}
		const parsed = JSON.parse(raw) as HabitCompletion[];
		logStorage("getStoredCompletions_SUCCESS", { count: parsed.length });
		return parsed;
	} catch (error) {
		logStorage("getStoredCompletions_ERROR", null, error);
		return [];
	}
}

export async function setStoredCompletions(
	completions: HabitCompletion[],
): Promise<void> {
	logStorage("setStoredCompletions_START", { count: completions.length });
	try {
		await AsyncStorage.setItem(KEYS.COMPLETIONS, JSON.stringify(completions));
		logStorage("setStoredCompletions_SUCCESS", { count: completions.length });
	} catch (error) {
		logStorage(
			"setStoredCompletions_ERROR",
			{ count: completions.length },
			error,
		);
		throw error;
	}
}
