import AsyncStorage from "@react-native-async-storage/async-storage";

import type { Habit, Todo, DailyTodo } from "../types/schema";

export type RoutineSnapshotItem = {
	id: string;
	type: "habit" | "todo" | "daily";
	name: string;
	start: string;
	end: string;
	done: boolean;
	color: string;
};

export type RoutineSnapshot = {
	date: string; // YYYY-MM-DD
	items: RoutineSnapshotItem[];
};

const SNAPSHOT_KEY = "routine_today_snapshot";

export async function writeRoutineSnapshot(
	date: string,
	items: RoutineSnapshotItem[],
): Promise<void> {
	const snapshot: RoutineSnapshot = {
		date,
		items: items
			.slice()
			.sort((a, b) => a.start.localeCompare(b.start)),
	};

	try {
		await AsyncStorage.setItem(SNAPSHOT_KEY, JSON.stringify(snapshot));
	} catch (e) {
		console.error("Failed to write routine snapshot", e);
	}
}

export async function readRoutineSnapshot(): Promise<RoutineSnapshot | null> {
	try {
		const raw = await AsyncStorage.getItem(SNAPSHOT_KEY);
		if (!raw) return null;
		const parsed = JSON.parse(raw) as RoutineSnapshot;
		return parsed;
	} catch (e) {
		console.error("Failed to read routine snapshot", e);
		return null;
	}
}

