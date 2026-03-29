/**
 * Types matching the Supabase PostgreSQL schema.
 * All IDs are UUIDs (string). user_id references auth.users(id).
 * Month = 28 days (4 weeks).
 */

export type FrequencyType =
	| "daily"
	| "weekly"
	| "monthly"
	| "custom";
export type Weekday = "Mon" | "Tue" | "Wed" | "Thu" | "Fri" | "Sat" | "Sun";

export interface User {
	user_id: string; // UUID from auth.users
	username: string | null;
	email: string;
	total_xp: number;
	timezone: string;
	created_at: string;
	updated_at: string;
}

export interface Habit {
	habit_id: string; // UUID
	user_id: string; // UUID ref auth.users
	habit_name: string;
	start_date: string; // DATE YYYY-MM-DD
	frequency_type: FrequencyType;
	custom_days: string; // JSON array e.g. '["Mon","Wed","Fri"]'
	current_streak: number;
	max_streak: number;
	xp_per_completion: number;
	total_xp_earned: number;
	base_timeframe_start: string | null; // TIME HH:MM
	base_timeframe_end: string | null;
	is_active: boolean;
	tags: string[]; // Array of tags
	color: string; // Hex color code
	created_at: string;
	updated_at: string;
}

export interface HabitWeekdayTimeframe {
	timeframe_id: string; // UUID
	habit_id: string; // UUID
	weekday: Weekday;
	timeframe_start: string; // TIME
	timeframe_end: string;
	created_at: string;
	updated_at: string;
}

export interface HabitCompletion {
	completion_id: string; // UUID
	habit_id: string; // UUID
	completion_date: string; // DATE
	was_scheduled: boolean;
	xp_earned: number;
	completed_at: string;
}

export interface Todo {
	todo_id: string; // UUID
	user_id: string; // UUID
	task_name: string;
	due_date: string; // DATE
	xp: number;
	is_completed: boolean;
	completed_at: string | null;
	timeframe_start: string | null;
	timeframe_end: string | null;
	is_active: boolean;
	tags: string[]; // Array of tags
	color: string; // Hex color code
	created_at: string;
	updated_at: string;
}

export interface DailyTodo {
	daily_todo_id: string; // UUID
	user_id: string; // UUID
	task_name: string;
	scheduled_date: string; // DATE
	xp: number;
	is_completed: boolean;
	completed_at: string | null;
	timeframe_start: string | null;
	timeframe_end: string | null;
	tags: string[]; // Array of tags
	color: string; // Hex color code
	created_at: string;
	updated_at: string;
}

export interface CreateHabitInput {
	user_id: string;
	habit_name: string;
	start_date: string;
	frequency_type: FrequencyType;
	custom_days: Weekday[];
	xp_per_completion: number;
	base_timeframe_start: string | null;
	base_timeframe_end: string | null;
	tags: string[];
	color: string;
	weekday_timeframes: {
		weekday: Weekday;
		timeframe_start: string;
		timeframe_end: string;
	}[];
}

export interface UpdateHabitInput {
	habit_name?: string;
	frequency_type?: FrequencyType;
	custom_days?: Weekday[];
	xp_per_completion?: number;
	base_timeframe_start?: string | null;
	base_timeframe_end?: string | null;
	is_active?: boolean;
	tags?: string[];
	color?: string;
	weekday_timeframes?: {
		weekday: Weekday;
		timeframe_start: string;
		timeframe_end: string;
	}[];
}

export interface CreateTodoInput {
	user_id: string;
	task_name: string;
	due_date: string;
	xp: number;
	timeframe_start: string | null;
	timeframe_end: string | null;
	tags: string[];
	color: string;
}

export interface UpdateTodoInput {
	task_name?: string;
	due_date?: string;
	xp?: number;
	is_completed?: boolean;
	completed_at?: string | null;
	timeframe_start?: string | null;
	timeframe_end?: string | null;
	is_active?: boolean;
	tags?: string[];
	color?: string;
}

export interface CreateDailyTodoInput {
	user_id: string;
	task_name: string;
	scheduled_date: string;
	xp: number;
	timeframe_start: string | null;
	timeframe_end: string | null;
	tags: string[];
	color: string;
}

export interface UpdateDailyTodoInput {
	task_name?: string;
	scheduled_date?: string;
	xp?: number;
	is_completed?: boolean;
	completed_at?: string | null;
	timeframe_start?: string | null;
	timeframe_end?: string | null;
	tags?: string[];
	color?: string;
}