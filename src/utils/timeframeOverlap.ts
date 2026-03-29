/**
 * Timeframe overlap check for habits.
 * Ensures a habit's time window does not overlap with any other habit's timeframes.
 */

import type {
	Habit,
	HabitWeekdayTimeframe,
	FrequencyType,
	Weekday,
} from "../types/schema";

const WEEKDAY_NUM_TO_STR: Record<number, Weekday> = {
	0: "Sun",
	1: "Mon",
	2: "Tue",
	3: "Wed",
	4: "Thu",
	5: "Fri",
	6: "Sat",
};

/** "HH:MM" or "H:MM" → minutes since midnight (0–1439). */
export function timeToMinutes(time: string): number {
	const parts = time.trim().split(":");
	const h = parseInt(parts[0] ?? "0", 10);
	const m = parseInt(parts[1] ?? "0", 10);
	return Math.max(0, Math.min(1439, h * 60 + m));
}

/** Two time ranges overlap iff (startA < endB && startB < endA). End is exclusive for same-minute boundaries. */
export function rangesOverlap(
	startA: string,
	endA: string,
	startB: string,
	endB: string,
): boolean {
	const a0 = timeToMinutes(startA);
	const a1 = timeToMinutes(endA);
	const b0 = timeToMinutes(startB);
	const b1 = timeToMinutes(endB);
	return a0 < b1 && b0 < a1;
}

export type TimeSlot = { weekday: number; start: string; end: string };

/**
 * Which weekdays (0–6) is the habit scheduled on?
 * - daily: all 7
 * - weekly: single day (from start_date)
 * - monthly: single day (from start_date)
 * - custom: provided customWeekdays
 */
export function getScheduledWeekdays(
	frequency: FrequencyType,
	startDate: Date,
	customWeekdays: number[],
): number[] {
	switch (frequency) {
		case "daily":
			return [0, 1, 2, 3, 4, 5, 6];
		case "weekly":
		case "monthly":
			return [startDate.getDay()];
		case "custom":
			return customWeekdays.length > 0 ? [...customWeekdays] : [];
		default:
			return [];
	}
}

/**
 * Build time slots for the habit being created/edited from form state.
 * Uses a single base timeframe for all scheduled weekdays.
 */
export function getSlotsForCurrentHabit(
	frequency: FrequencyType,
	startDate: Date,
	customWeekdays: number[],
	timeframeStart: string,
	timeframeEnd: string,
): TimeSlot[] {
	if (!timeframeStart.trim() || !timeframeEnd.trim()) return [];
	const weekdays = getScheduledWeekdays(frequency, startDate, customWeekdays);
	return weekdays.map((weekday) => ({
		weekday,
		start: timeframeStart.trim(),
		end: timeframeEnd.trim(),
	}));
}

/**
 * Build time slots for an existing habit (from DB).
 * Uses weekday-specific timeframes when present, otherwise base timeframe.
 */
export function getSlotsForExistingHabit(
	habit: Habit,
	weekdayTimeframes: HabitWeekdayTimeframe[],
): TimeSlot[] {
	const baseStart = habit.base_timeframe_start;
	const baseEnd = habit.base_timeframe_end;
	if (!baseStart && !baseEnd && weekdayTimeframes.length === 0) return [];

	let scheduledWeekdays: number[] = [];
	if (habit.frequency_type === "daily") {
		scheduledWeekdays = [0, 1, 2, 3, 4, 5, 6];
	} else if (
		habit.frequency_type === "weekly" ||
		habit.frequency_type === "monthly"
	) {
		const d = new Date(habit.start_date + "T00:00:00");
		scheduledWeekdays = [d.getDay()];
	} else if (habit.frequency_type === "custom" && habit.custom_days) {
		try {
			const days = JSON.parse(habit.custom_days) as Weekday[];
			const numToDay: Record<string, number> = {
				Sun: 0,
				Mon: 1,
				Tue: 2,
				Wed: 3,
				Thu: 4,
				Fri: 5,
				Sat: 6,
			};
			scheduledWeekdays = days
				.map((d) => numToDay[d] ?? 0)
				.filter((n) => n >= 0 && n <= 6);
		} catch {
			return [];
		}
	}

	const slots: TimeSlot[] = [];
	for (const wd of scheduledWeekdays) {
		const weekdayStr = WEEKDAY_NUM_TO_STR[wd];
		const override = weekdayTimeframes.find((tf) => tf.weekday === weekdayStr);
		const start = override?.timeframe_start ?? baseStart;
		const end = override?.timeframe_end ?? baseEnd;
		if (start && end) {
			slots.push({ weekday: wd, start, end });
		}
	}
	return slots;
}

export type OverlapResult =
	| { overlaps: false }
	| { overlaps: true; conflictingHabitName: string };

/**
 * Check if the current habit's slots overlap any other habit's slots.
 * Exclude habitIdToExclude when editing (current habit).
 */
export function checkHabitTimeframeOverlap(
	currentSlots: TimeSlot[],
	otherHabits: Array<{
		habit: Habit;
		weekdayTimeframes: HabitWeekdayTimeframe[];
	}>,
	habitIdToExclude?: string,
): OverlapResult {
	for (const slot of currentSlots) {
		for (const { habit, weekdayTimeframes } of otherHabits) {
			if (habitIdToExclude && habit.habit_id === habitIdToExclude) continue;
			const otherSlots = getSlotsForExistingHabit(habit, weekdayTimeframes);
			for (const other of otherSlots) {
				if (other.weekday !== slot.weekday) continue;
				if (rangesOverlap(slot.start, slot.end, other.start, other.end)) {
					return { overlaps: true, conflictingHabitName: habit.habit_name };
				}
			}
		}
	}
	return { overlaps: false };
}
