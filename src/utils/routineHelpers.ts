import type { Habit, HabitWeekdayTimeframe, Weekday } from "../types/schema";

const WEEKDAYS: Weekday[] = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/**
 * Checks if a habit is scheduled for a given date based on its frequency type.
 */
export function isHabitScheduledForDate(
	habit: Habit,
	dateStr: string,
): boolean {
	const targetDate = new Date(dateStr);
	const startDate = new Date(habit.start_date);

	// Reset times for date comparison
	targetDate.setHours(0, 0, 0, 0);
	startDate.setHours(0, 0, 0, 0);

	if (targetDate < startDate) return false;

	switch (habit.frequency_type) {
		case "daily":
			return true;
		case "weekly":
			// Assuming weekly means "same day of the week as start date"
			return targetDate.getDay() === startDate.getDay();
		case "custom": {
			if (!habit.custom_days) return false;
			try {
				const days = JSON.parse(habit.custom_days) as Weekday[];
				const dayName = WEEKDAYS[targetDate.getDay()];
				return days.includes(dayName);
			} catch {
				return false;
			}
		}
		case "monthly":
			// Same day of month as start date
			return targetDate.getDate() === startDate.getDate();
		default:
			return false;
	}
}

/**
 * Gets the specific timeframe for a habit on a given date, checking for overrides.
 */
export function getHabitTimeframe(
	habit: Habit,
	dateStr: string,
	overrides: HabitWeekdayTimeframe[] = [],
): { start: string; end: string } | null {
	if (!isHabitScheduledForDate(habit, dateStr)) return null;

	const targetDate = new Date(dateStr);
	const dayName = WEEKDAYS[targetDate.getDay()];

	// Check for override
	const override = overrides.find(
		(o) => o.habit_id === habit.habit_id && o.weekday === dayName,
	);

	if (override) {
		return {
			start: override.timeframe_start,
			end: override.timeframe_end,
		};
	}

	// Fallback to base
	if (habit.base_timeframe_start && habit.base_timeframe_end) {
		return {
			start: habit.base_timeframe_start,
			end: habit.base_timeframe_end,
		};
	}

	return null;
}
