import { supabase } from "../utils/supabase";
import {
	getStoredHabits,
	setStoredHabits,
	getStoredTimeframes,
	setStoredTimeframes,
	getStoredCompletions,
	setStoredCompletions,
} from "./habitStorage";
import type {
	Habit,
	HabitWeekdayTimeframe,
	HabitCompletion,
	CreateHabitInput,
	UpdateHabitInput,
	Weekday,
} from "../types/schema";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const WEEKDAY_MAP: Record<number, Weekday> = {
	0: "Sun",
	1: "Mon",
	2: "Tue",
	3: "Wed",
	4: "Thu",
	5: "Fri",
	6: "Sat",
};

function nowISO(): string {
	return new Date().toISOString();
}

function todayDate(): string {
	return new Date().toISOString().split("T")[0];
}

function daysBetween(date1: Date, date2: Date): number {
	const MS_PER_DAY = 1000 * 60 * 60 * 24;
	const utc1 = Date.UTC(date1.getFullYear(), date1.getMonth(), date1.getDate());
	const utc2 = Date.UTC(date2.getFullYear(), date2.getMonth(), date2.getDate());
	return Math.abs(utc2 - utc1) / MS_PER_DAY;
}

function getWeekdayFromDate(dateStr: string): Weekday {
	const date = new Date(dateStr + "T00:00:00");
	return WEEKDAY_MAP[date.getDay()];
}

export function isDayScheduled(habit: Habit, dateStr: string): boolean {
	if (habit.frequency_type === "daily") return true;

	if (habit.frequency_type === "custom" || habit.frequency_type === "weekly") {
		const weekday = getWeekdayFromDate(dateStr);
		const customDays: Weekday[] = JSON.parse(habit.custom_days);
		return customDays.includes(weekday);
	}

	if (habit.frequency_type === "monthly") {
		return (
			daysBetween(new Date(dateStr), new Date(habit.start_date)) % 28 === 0
		);
	}

	return false;
}

/** Map a raw Supabase row to a Habit object */
function mapRowToHabit(row: any): Habit {
	return {
		habit_id: row.habit_id,
		user_id: row.user_id,
		habit_name: row.habit_name,
		start_date: row.start_date,
		frequency_type: row.frequency_type,
		// Supabase JSONB returns actual arrays; ensure string for compatibility
		custom_days: Array.isArray(row.custom_days)
			? JSON.stringify(row.custom_days)
			: (row.custom_days ?? "[]"),
		current_streak: row.current_streak,
		max_streak: row.max_streak,
		xp_per_completion: row.xp_per_completion,
		total_xp_earned: row.total_xp_earned,
		base_timeframe_start: row.base_timeframe_start,
		base_timeframe_end: row.base_timeframe_end,
		is_active: row.is_active,
		tags: Array.isArray(row.tags) ? row.tags : JSON.parse(row.tags ?? "[]"),
		color: row.color,
		created_at: row.created_at,
		updated_at: row.updated_at,
	};
}

function mapRowToTimeframe(row: any): HabitWeekdayTimeframe {
	return {
		timeframe_id: row.timeframe_id,
		habit_id: row.habit_id,
		weekday: row.weekday,
		timeframe_start: row.timeframe_start,
		timeframe_end: row.timeframe_end,
		created_at: row.created_at,
		updated_at: row.updated_at,
	};
}

function mapRowToCompletion(row: any): HabitCompletion {
	return {
		completion_id: row.completion_id,
		habit_id: row.habit_id,
		completion_date: row.completion_date,
		was_scheduled: row.was_scheduled,
		xp_earned: row.xp_earned,
		completed_at: row.completed_at,
	};
}

// ---------------------------------------------------------------------------
// CREATE
// ---------------------------------------------------------------------------

export async function createHabit(input: CreateHabitInput): Promise<Habit> {
	const now = nowISO();
	const customDays = JSON.parse(JSON.stringify(input.custom_days)); // keep as array for JSONB
	const { data, error } = await supabase
		.from("habits")
		.insert({
			user_id: input.user_id,
			habit_name: input.habit_name,
			start_date: input.start_date,
			frequency_type: input.frequency_type,
			custom_days: customDays,
			current_streak: 0,
			max_streak: 0,
			xp_per_completion: input.xp_per_completion,
			total_xp_earned: 0,
			base_timeframe_start: input.base_timeframe_start,
			base_timeframe_end: input.base_timeframe_end,
			is_active: true,
			tags: input.tags,
			color: input.color,
		})
		.select()
		.single();

	if (error) throw new Error(`createHabit failed: ${error.message}`);

	const newHabit = mapRowToHabit(data);

	// Insert weekday timeframes
	if (input.weekday_timeframes.length > 0) {
		const { error: tfError } = await supabase
			.from("habit_weekday_timeframes")
			.insert(
				input.weekday_timeframes.map((tf) => ({
					habit_id: newHabit.habit_id,
					weekday: tf.weekday,
					timeframe_start: tf.timeframe_start,
					timeframe_end: tf.timeframe_end,
				})),
			);
		if (tfError)
			throw new Error(`createHabit timeframes failed: ${tfError.message}`);
	}

	// Update in-memory cache
	const stored = await getStoredHabits();
	stored.push(newHabit);
	await setStoredHabits(stored);

	return newHabit;
}

// ---------------------------------------------------------------------------
// READ
// ---------------------------------------------------------------------------

export async function getAllHabits(userId: string): Promise<Habit[]> {
	// Try cache first
	const stored = await getStoredHabits();
	const activeForUser = stored.filter((h) => h.user_id === userId && h.is_active);
	if (activeForUser.length > 0) return activeForUser;

	// Fallback to Supabase
	const { data, error } = await supabase
		.from("habits")
		.select("*")
		.eq("user_id", userId)
		.eq("is_active", true);

	if (error) throw new Error(`getAllHabits failed: ${error.message}`);

	const habits = (data ?? []).map(mapRowToHabit);

	// Update cache
	const allStored = await getStoredHabits();
	const otherHabits = allStored.filter(
		(h) => h.user_id !== userId || !h.is_active,
	);
	await setStoredHabits([...otherHabits, ...habits]);

	return habits;
}

export async function getHabitById(habitId: string): Promise<Habit | null> {
	const stored = await getStoredHabits();
	const found = stored.find((h) => h.habit_id === habitId);
	if (found) return found;

	const { data, error } = await supabase
		.from("habits")
		.select("*")
		.eq("habit_id", habitId)
		.single();

	if (error || !data) return null;

	const habit = mapRowToHabit(data);
	stored.push(habit);
	await setStoredHabits(stored);

	return habit;
}

export async function getHabitsForDate(
	userId: string,
	dateStr: string,
): Promise<(Habit & { timeframe: HabitWeekdayTimeframe | null })[]> {
	const habits = await getAllHabits(userId);
	const weekday = getWeekdayFromDate(dateStr);
	const allTimeframes = await getTimeframesForHabits(
		habits.map((h) => h.habit_id),
	);

	const result: (Habit & { timeframe: HabitWeekdayTimeframe | null })[] = [];

	for (const habit of habits) {
		if (!isDayScheduled(habit, dateStr)) continue;
		if (habit.start_date > dateStr) continue;

		const habitTimeframes = allTimeframes.filter(
			(tf) => tf.habit_id === habit.habit_id,
		);
		const dayTimeframe =
			habitTimeframes.find((tf) => tf.weekday === weekday) || null;

		result.push({ ...habit, timeframe: dayTimeframe });
	}

	return result;
}

export async function getTimeframesForHabit(
	habitId: string,
): Promise<HabitWeekdayTimeframe[]> {
	const stored = await getStoredTimeframes();
	const found = stored.filter((tf) => tf.habit_id === habitId);
	if (found.length > 0) return found;

	return syncTimeframesFromDb(habitId);
}

async function getTimeframesForHabits(
	habitIds: string[],
): Promise<HabitWeekdayTimeframe[]> {
	if (habitIds.length === 0) return [];

	const stored = await getStoredTimeframes();
	const found = stored.filter((tf) => habitIds.includes(tf.habit_id));

	const missingIds = habitIds.filter(
		(id) => !found.some((tf) => tf.habit_id === id),
	);

	if (missingIds.length === 0) return found;

	const { data, error } = await supabase
		.from("habit_weekday_timeframes")
		.select("*")
		.in("habit_id", missingIds);

	if (error) throw new Error(`getTimeframesForHabits failed: ${error.message}`);

	const dbTimeframes = (data ?? []).map(mapRowToTimeframe);

	const allStored = await getStoredTimeframes();
	allStored.push(...dbTimeframes);
	await setStoredTimeframes(allStored);

	return [...found, ...dbTimeframes];
}

export async function getCompletionsForHabit(
	habitId: string,
	startDate?: string,
	endDate?: string,
): Promise<HabitCompletion[]> {
	const stored = await getStoredCompletions();
	let found = stored.filter((c) => c.habit_id === habitId);

	if (found.length > 0) {
		if (startDate) found = found.filter((c) => c.completion_date >= startDate);
		if (endDate) found = found.filter((c) => c.completion_date <= endDate);
		return found;
	}

	let query = supabase
		.from("habit_completions")
		.select("*")
		.eq("habit_id", habitId);

	if (startDate) query = query.gte("completion_date", startDate);
	if (endDate) query = query.lte("completion_date", endDate);

	const { data, error } = await query;
	if (error) throw new Error(`getCompletionsForHabit failed: ${error.message}`);

	const completions = (data ?? []).map(mapRowToCompletion);

	const allStored = await getStoredCompletions();
	const existingIds = new Set(allStored.map((c) => c.completion_id));
	const newOnes = completions.filter((c) => !existingIds.has(c.completion_id));
	if (newOnes.length > 0) {
		allStored.push(...newOnes);
		await setStoredCompletions(allStored);
	}

	return completions;
}

export async function getCompletionForDate(
	habitId: string,
	dateStr: string,
): Promise<HabitCompletion | null> {
	const stored = await getStoredCompletions();
	const found = stored.find(
		(c) => c.habit_id === habitId && c.completion_date === dateStr,
	);
	if (found) return found;

	const { data, error } = await supabase
		.from("habit_completions")
		.select("*")
		.eq("habit_id", habitId)
		.eq("completion_date", dateStr)
		.maybeSingle();

	if (error) throw new Error(`getCompletionForDate failed: ${error.message}`);
	if (!data) return null;

	const completion = mapRowToCompletion(data);
	stored.push(completion);
	await setStoredCompletions(stored);

	return completion;
}

export async function getAllCompletionsForDate(
	dateStr: string,
): Promise<HabitCompletion[]> {
	const stored = await getStoredCompletions();
	const found = stored.filter((c) => c.completion_date === dateStr);
	if (found.length > 0) return found;

	const { data, error } = await supabase
		.from("habit_completions")
		.select("*")
		.eq("completion_date", dateStr);

	if (error)
		throw new Error(`getAllCompletionsForDate failed: ${error.message}`);

	const completions = (data ?? []).map(mapRowToCompletion);

	if (completions.length > 0) {
		stored.push(...completions);
		await setStoredCompletions(stored);
	}

	return completions;
}

// ---------------------------------------------------------------------------
// UPDATE
// ---------------------------------------------------------------------------

export async function updateHabit(
	habitId: string,
	updates: UpdateHabitInput,
): Promise<Habit | null> {
	const now = nowISO();

	const storedHabits = await getStoredHabits();
	const habitIndex = storedHabits.findIndex((h) => h.habit_id === habitId);
	if (habitIndex === -1) {
		const fromDb = await getHabitById(habitId);
		if (!fromDb) return null;
		return updateHabit(habitId, updates);
	}

	const habit = { ...storedHabits[habitIndex] };

	if (updates.habit_name !== undefined) habit.habit_name = updates.habit_name;
	if (updates.frequency_type !== undefined)
		habit.frequency_type = updates.frequency_type;
	if (updates.custom_days !== undefined)
		habit.custom_days = JSON.stringify(updates.custom_days);
	if (updates.xp_per_completion !== undefined)
		habit.xp_per_completion = updates.xp_per_completion;
	if (updates.base_timeframe_start !== undefined)
		habit.base_timeframe_start = updates.base_timeframe_start;
	if (updates.base_timeframe_end !== undefined)
		habit.base_timeframe_end = updates.base_timeframe_end;
	if (updates.is_active !== undefined) habit.is_active = updates.is_active;
	if (updates.tags !== undefined) habit.tags = updates.tags;
	if (updates.color !== undefined) habit.color = updates.color;
	habit.updated_at = now;

	storedHabits[habitIndex] = habit;
	await setStoredHabits(storedHabits);

	const dbUpdates: Record<string, any> = { updated_at: now };
	if (updates.habit_name !== undefined) dbUpdates.habit_name = updates.habit_name;
	if (updates.frequency_type !== undefined) dbUpdates.frequency_type = updates.frequency_type;
	if (updates.custom_days !== undefined) dbUpdates.custom_days = updates.custom_days; // array for JSONB
	if (updates.xp_per_completion !== undefined) dbUpdates.xp_per_completion = updates.xp_per_completion;
	if (updates.base_timeframe_start !== undefined) dbUpdates.base_timeframe_start = updates.base_timeframe_start;
	if (updates.base_timeframe_end !== undefined) dbUpdates.base_timeframe_end = updates.base_timeframe_end;
	if (updates.is_active !== undefined) dbUpdates.is_active = updates.is_active;
	if (updates.tags !== undefined) dbUpdates.tags = updates.tags;
	if (updates.color !== undefined) dbUpdates.color = updates.color;

	const { error } = await supabase
		.from("habits")
		.update(dbUpdates)
		.eq("habit_id", habitId);

	if (error) throw new Error(`updateHabit failed: ${error.message}`);

	if (updates.weekday_timeframes !== undefined) {
		await updateWeekdayTimeframes(habitId, updates.weekday_timeframes);
	}

	return habit;
}

async function updateWeekdayTimeframes(
	habitId: string,
	timeframes: {
		weekday: Weekday;
		timeframe_start: string;
		timeframe_end: string;
	}[],
): Promise<void> {
	const now = nowISO();

	// Update cache
	const storedTimeframes = await getStoredTimeframes();
	const otherTimeframes = storedTimeframes.filter(
		(tf) => tf.habit_id !== habitId,
	);
	const newTimeframes: HabitWeekdayTimeframe[] = timeframes.map((tf, idx) => ({
		timeframe_id: `temp-${idx}`,
		habit_id: habitId,
		weekday: tf.weekday,
		timeframe_start: tf.timeframe_start,
		timeframe_end: tf.timeframe_end,
		created_at: now,
		updated_at: now,
	}));
	await setStoredTimeframes([...otherTimeframes, ...newTimeframes]);

	// Delete existing timeframes and re-insert
	const { error: deleteError } = await supabase
		.from("habit_weekday_timeframes")
		.delete()
		.eq("habit_id", habitId);

	if (deleteError)
		throw new Error(`updateWeekdayTimeframes delete failed: ${deleteError.message}`);

	if (timeframes.length > 0) {
		const { error: insertError } = await supabase
			.from("habit_weekday_timeframes")
			.insert(
				timeframes.map((tf) => ({
					habit_id: habitId,
					weekday: tf.weekday,
					timeframe_start: tf.timeframe_start,
					timeframe_end: tf.timeframe_end,
				})),
			);
		if (insertError)
			throw new Error(`updateWeekdayTimeframes insert failed: ${insertError.message}`);
	}

	// Sync actual UUIDs from DB back to cache
	await syncTimeframesFromDb(habitId);
}

// ---------------------------------------------------------------------------
// DELETE (soft)
// ---------------------------------------------------------------------------

export async function deleteHabit(habitId: string): Promise<boolean> {
	const now = nowISO();

	const storedHabits = await getStoredHabits();
	const habitIndex = storedHabits.findIndex((h) => h.habit_id === habitId);
	if (habitIndex !== -1) {
		storedHabits[habitIndex].is_active = false;
		storedHabits[habitIndex].updated_at = now;
		await setStoredHabits(storedHabits);
	}

	const { error } = await supabase
		.from("habits")
		.update({ is_active: false, updated_at: now })
		.eq("habit_id", habitId);

	if (error) throw new Error(`deleteHabit failed: ${error.message}`);
	return true;
}

// ---------------------------------------------------------------------------
// COMPLETION LOGIC
// ---------------------------------------------------------------------------

export async function markHabitComplete(
	habitId: string,
	dateStr?: string,
): Promise<HabitCompletion | null> {
	const completionDate = dateStr || todayDate();
	const now = nowISO();

	const existing = await getCompletionForDate(habitId, completionDate);
	if (existing) return existing;

	const habit = await getHabitById(habitId);
	if (!habit) return null;

	const wasScheduled = isDayScheduled(habit, completionDate);
	const xpEarned = wasScheduled
		? habit.xp_per_completion
		: Math.floor(habit.xp_per_completion * 0.5);

	// Insert completion
	const { data: completionData, error: completionError } = await supabase
		.from("habit_completions")
		.insert({
			habit_id: habitId,
			completion_date: completionDate,
			was_scheduled: wasScheduled,
			xp_earned: xpEarned,
		})
		.select()
		.single();

	if (completionError)
		throw new Error(`markHabitComplete insert failed: ${completionError.message}`);

	const newCompletion = mapRowToCompletion(completionData);

	// Update streak and XP
	const newStreak = wasScheduled ? habit.current_streak + 1 : habit.current_streak;
	const newMaxStreak = Math.max(habit.max_streak, newStreak);
	const newTotalXp = habit.total_xp_earned + xpEarned;

	const { error: updateError } = await supabase
		.from("habits")
		.update({
			current_streak: newStreak,
			max_streak: newMaxStreak,
			total_xp_earned: newTotalXp,
			updated_at: now,
		})
		.eq("habit_id", habitId);

	if (updateError)
		throw new Error(`markHabitComplete update failed: ${updateError.message}`);

	// Update caches
	const storedCompletions = await getStoredCompletions();
	storedCompletions.push(newCompletion);
	await setStoredCompletions(storedCompletions);

	const storedHabits = await getStoredHabits();
	const habitIndex = storedHabits.findIndex((h) => h.habit_id === habitId);
	if (habitIndex !== -1) {
		storedHabits[habitIndex].current_streak = newStreak;
		storedHabits[habitIndex].max_streak = newMaxStreak;
		storedHabits[habitIndex].total_xp_earned = newTotalXp;
		storedHabits[habitIndex].updated_at = now;
		await setStoredHabits(storedHabits);
	}

	return newCompletion;
}

export async function unmarkHabitComplete(
	habitId: string,
	dateStr?: string,
): Promise<boolean> {
	const completionDate = dateStr || todayDate();
	const now = nowISO();

	const completion = await getCompletionForDate(habitId, completionDate);
	if (!completion) return false;

	const { error: deleteError } = await supabase
		.from("habit_completions")
		.delete()
		.eq("habit_id", habitId)
		.eq("completion_date", completionDate);

	if (deleteError)
		throw new Error(`unmarkHabitComplete delete failed: ${deleteError.message}`);

	// Update cache
	const storedCompletions = await getStoredCompletions();
	const filtered = storedCompletions.filter(
		(c) => !(c.habit_id === habitId && c.completion_date === completionDate),
	);
	await setStoredCompletions(filtered);

	// Update streak/XP
	const habit = await getHabitById(habitId);
	if (habit) {
		const xpToRemove = completion.xp_earned;
		let newStreak = habit.current_streak;
		if (completion.was_scheduled && newStreak > 0) {
			newStreak = newStreak - 1;
		}
		const newTotalXp = Math.max(0, habit.total_xp_earned - xpToRemove);

		const { error: updateError } = await supabase
			.from("habits")
			.update({ current_streak: newStreak, total_xp_earned: newTotalXp, updated_at: now })
			.eq("habit_id", habitId);

		if (updateError)
			throw new Error(`unmarkHabitComplete update failed: ${updateError.message}`);

		const storedHabits = await getStoredHabits();
		const habitIndex = storedHabits.findIndex((h) => h.habit_id === habitId);
		if (habitIndex !== -1) {
			storedHabits[habitIndex].current_streak = newStreak;
			storedHabits[habitIndex].total_xp_earned = newTotalXp;
			storedHabits[habitIndex].updated_at = now;
			await setStoredHabits(storedHabits);
		}
	}

	return true;
}

// ---------------------------------------------------------------------------
// STREAK MANAGEMENT
// ---------------------------------------------------------------------------

export async function checkAndResetMissedStreaks(userId: string): Promise<void> {
	const now = nowISO();
	const yesterday = new Date();
	yesterday.setDate(yesterday.getDate() - 1);
	const yesterdayStr = yesterday.toISOString().split("T")[0];

	const habits = await getAllHabits(userId);

	for (const habit of habits) {
		if (!isDayScheduled(habit, yesterdayStr)) continue;
		if (habit.start_date > yesterdayStr) continue;

		const completion = await getCompletionForDate(habit.habit_id, yesterdayStr);

		if (!completion && habit.current_streak > 0) {
			const { error } = await supabase
				.from("habits")
				.update({ current_streak: 0, updated_at: now })
				.eq("habit_id", habit.habit_id);

			if (error) console.error("checkAndResetMissedStreaks error:", error);

			const storedHabits = await getStoredHabits();
			const idx = storedHabits.findIndex((h) => h.habit_id === habit.habit_id);
			if (idx !== -1) {
				storedHabits[idx].current_streak = 0;
				storedHabits[idx].updated_at = now;
				await setStoredHabits(storedHabits);
			}
		}
	}
}

// ---------------------------------------------------------------------------
// SYNC HELPERS
// ---------------------------------------------------------------------------

async function syncTimeframesFromDb(
	habitId: string,
): Promise<HabitWeekdayTimeframe[]> {
	const { data, error } = await supabase
		.from("habit_weekday_timeframes")
		.select("*")
		.eq("habit_id", habitId);

	if (error) throw new Error(`syncTimeframesFromDb failed: ${error.message}`);

	const dbTimeframes = (data ?? []).map(mapRowToTimeframe);

	const stored = await getStoredTimeframes();
	const otherTimeframes = stored.filter((tf) => tf.habit_id !== habitId);
	await setStoredTimeframes([...otherTimeframes, ...dbTimeframes]);

	return dbTimeframes;
}

export async function syncHabitsFromDb(userId: string): Promise<Habit[]> {
	const { data, error } = await supabase
		.from("habits")
		.select("*")
		.eq("user_id", userId)
		.eq("is_active", true);

	if (error) throw new Error(`syncHabitsFromDb failed: ${error.message}`);

	const habits = (data ?? []).map(mapRowToHabit);

	const stored = await getStoredHabits();
	const otherHabits = stored.filter(
		(h) => h.user_id !== userId || !h.is_active,
	);
	await setStoredHabits([...otherHabits, ...habits]);

	return habits;
}

export async function syncAllFromDb(userId: string): Promise<void> {
	const habits = await syncHabitsFromDb(userId);
	const habitIds = habits.map((h) => h.habit_id);

	if (habitIds.length > 0) {
		const { data: tfData, error: tfError } = await supabase
			.from("habit_weekday_timeframes")
			.select("*")
			.in("habit_id", habitIds);

		if (tfError) throw new Error(`syncAllFromDb timeframes failed: ${tfError.message}`);
		await setStoredTimeframes((tfData ?? []).map(mapRowToTimeframe));

		const { data: cData, error: cError } = await supabase
			.from("habit_completions")
			.select("*")
			.in("habit_id", habitIds);

		if (cError) throw new Error(`syncAllFromDb completions failed: ${cError.message}`);
		await setStoredCompletions((cData ?? []).map(mapRowToCompletion));
	}
}
