import type { IsoDate } from "./dates";
import { addDays, toIsoDate, daysBetween } from "./dates";
import type { Habit, HabitWeekdayTimeframe, Weekday } from "../types/schema";

export function isDueOnDate(habit: Habit, date: Date): boolean {
	const dow = date.getDay();
	if (habit.frequency_type === "daily") return true;
	if (habit.frequency_type === "weekly") {
		// For weekly habits, check if the current day matches the start date's day
		const startDate = new Date(habit.start_date);
		return dow === startDate.getDay();
	}
	if (habit.frequency_type === "custom") {
		try {
			const days = JSON.parse(habit.custom_days) as string[];
			const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
			return days.includes(weekdays[dow]);
		} catch {
			return false;
		}
	}
	if (habit.frequency_type === "monthly") {
		return date.getDate() === new Date(habit.start_date).getDate();
	}
	return false;
}

export function normalizeWeekdays(input: number[]): number[] {
	const uniq = Array.from(new Set(input.map((n) => Math.floor(n)))).filter(
		(n) => n >= 0 && n <= 6,
	);
	uniq.sort((a, b) => a - b);
	return uniq;
}

/**
 * Streak = number of consecutive *due* days that were completed, counting backwards
 * from the latest due day <= `today`.
 *
 * Example (weekly Mon/Wed/Fri):
 * - If today is Thu, we evaluate streak ending at Wed.
 * - Missing a due day breaks the streak; non-due days are ignored.
 */
export function calculateStreak(
	habit: Habit,
	completedDates: Set<IsoDate>,
	today: Date,
): number {
	// Find the latest due date <= today.
	let cursor = new Date(today);
	cursor.setHours(0, 0, 0, 0);

	// If today isn't due, walk back to the previous due date.
	while (!isDueOnDate(habit, cursor)) {
		cursor = addDays(cursor, -1);
		// Safety: we don't consider dates before habit creation.
		if (cursor.getTime() < new Date(habit.created_at).getTime()) return 0;
	}

	let streak = 0;
	while (true) {
		if (cursor.getTime() < new Date(habit.created_at).getTime()) return streak;
		const iso = toIsoDate(cursor);
		if (!completedDates.has(iso)) return streak;
		streak += 1;

		// Move to previous due date.
		do {
			cursor = addDays(cursor, -1);
			if (cursor.getTime() < new Date(habit.created_at).getTime())
				return streak;
		} while (!isDueOnDate(habit, cursor));
	}
}

export function isHabitScheduledForDate(
	habit: Habit,
	dateStr: string,
): boolean {
	if (habit.frequency_type === "daily") return true;
	const date = new Date(dateStr);
	const dayOfWeek = date.getDay();

	console.log("Date:", dateStr, "Day of week:", dayOfWeek);

	if (habit.frequency_type === "weekly") {
		const startDate = new Date(habit.start_date);
		return dayOfWeek === startDate.getDay();
	}

	if (habit.frequency_type === "custom") {
		try {
			const days = JSON.parse(habit.custom_days) as string[];
			const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
			return days.includes(weekdays[dayOfWeek]);
		} catch {
			return false;
		}
	}

	if (habit.frequency_type === "monthly") {
		return (
			daysBetween(new Date(dateStr), new Date(habit.start_date)) % 28 === 0
		);
	}

	return false;
}

export function getHabitTimeframe(
	habit: Habit,
	dateStr: string,
	weekdayTimeframes: HabitWeekdayTimeframe[],
): { start: string; end: string } | null {
	const date = new Date(dateStr);
	const dayOfWeek = date.getDay();
	const weekdays: string[] = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
	const weekdayString = weekdays[dayOfWeek];

	const timeframe = weekdayTimeframes.find(
		(tf) => tf.habit_id === habit.habit_id && tf.weekday === weekdayString,
	);

	if (timeframe) {
		return { start: timeframe.timeframe_start, end: timeframe.timeframe_end };
	}

	return null;
}
