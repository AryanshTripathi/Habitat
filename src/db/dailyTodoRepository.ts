import { supabase } from "../utils/supabase";
import { getStoredDailyTodos, setStoredDailyTodos } from "./dailyTodoStorage";
import type {
	DailyTodo,
	CreateDailyTodoInput,
	UpdateDailyTodoInput,
} from "../types/schema";

function nowISO(): string {
	return new Date().toISOString();
}

function mapRowToDailyTodo(row: any): DailyTodo {
	return {
		daily_todo_id: row.daily_todo_id,
		user_id: row.user_id,
		task_name: row.task_name,
		scheduled_date: row.scheduled_date,
		xp: row.xp,
		is_completed: row.is_completed,
		completed_at: row.completed_at,
		timeframe_start: row.timeframe_start,
		timeframe_end: row.timeframe_end,
		tags: Array.isArray(row.tags) ? row.tags : JSON.parse(row.tags ?? "[]"),
		color: row.color,
		created_at: row.created_at,
		updated_at: row.updated_at,
	};
}

// ---------------------------------------------------------------------------
// CREATE
// ---------------------------------------------------------------------------

export async function createDailyTodo(
	input: CreateDailyTodoInput,
): Promise<DailyTodo> {
	const { data, error } = await supabase
		.from("daily_todos")
		.insert({
			user_id: input.user_id,
			task_name: input.task_name,
			scheduled_date: input.scheduled_date,
			xp: input.xp,
			is_completed: false,
			completed_at: null,
			timeframe_start: input.timeframe_start,
			timeframe_end: input.timeframe_end,
			tags: input.tags,
			color: input.color,
		})
		.select()
		.single();

	if (error) throw new Error(`createDailyTodo failed: ${error.message}`);

	const newDailyTodo = mapRowToDailyTodo(data);

	const stored = await getStoredDailyTodos();
	stored.push(newDailyTodo);
	await setStoredDailyTodos(stored);

	return newDailyTodo;
}

// ---------------------------------------------------------------------------
// READ
// ---------------------------------------------------------------------------

export async function getAllDailyTodos(userId: string): Promise<DailyTodo[]> {
	const stored = await getStoredDailyTodos();
	const activeForUser = stored.filter((d) => d.user_id === userId);
	if (activeForUser.length > 0) return activeForUser;

	const { data, error } = await supabase
		.from("daily_todos")
		.select("*")
		.eq("user_id", userId);

	if (error) throw new Error(`getAllDailyTodos failed: ${error.message}`);

	const dailyTodos = (data ?? []).map(mapRowToDailyTodo);
	const otherStored = (await getStoredDailyTodos()).filter(
		(d) => d.user_id !== userId,
	);
	await setStoredDailyTodos([...otherStored, ...dailyTodos]);

	return dailyTodos;
}

export async function getDailyTodoById(
	dailyTodoId: string,
): Promise<DailyTodo | null> {
	const stored = await getStoredDailyTodos();
	const found = stored.find((d) => d.daily_todo_id === dailyTodoId);
	if (found) return found;

	const { data, error } = await supabase
		.from("daily_todos")
		.select("*")
		.eq("daily_todo_id", dailyTodoId)
		.single();

	if (error || !data) return null;

	const dailyTodo = mapRowToDailyTodo(data);
	stored.push(dailyTodo);
	await setStoredDailyTodos(stored);

	return dailyTodo;
}

export async function getDailyTodosForDate(
	userId: string,
	dateStr: string,
): Promise<DailyTodo[]> {
	const dailyTodos = await getAllDailyTodos(userId);
	return dailyTodos.filter((d) => d.scheduled_date === dateStr);
}

// ---------------------------------------------------------------------------
// UPDATE
// ---------------------------------------------------------------------------

export async function updateDailyTodo(
	dailyTodoId: string,
	updates: UpdateDailyTodoInput,
): Promise<DailyTodo | null> {
	const now = nowISO();

	const storedDailyTodos = await getStoredDailyTodos();
	let dailyTodoIndex = storedDailyTodos.findIndex(
		(d) => d.daily_todo_id === dailyTodoId,
	);
	if (dailyTodoIndex === -1) {
		const fromDb = await getDailyTodoById(dailyTodoId);
		if (!fromDb) return null;
		return updateDailyTodo(dailyTodoId, updates);
	}

	const dailyTodo = { ...storedDailyTodos[dailyTodoIndex] };

	if (updates.task_name !== undefined) dailyTodo.task_name = updates.task_name;
	if (updates.scheduled_date !== undefined) dailyTodo.scheduled_date = updates.scheduled_date;
	if (updates.xp !== undefined) dailyTodo.xp = updates.xp;
	if (updates.is_completed !== undefined) dailyTodo.is_completed = updates.is_completed;
	if (updates.completed_at !== undefined) dailyTodo.completed_at = updates.completed_at;
	if (updates.timeframe_start !== undefined) dailyTodo.timeframe_start = updates.timeframe_start;
	if (updates.timeframe_end !== undefined) dailyTodo.timeframe_end = updates.timeframe_end;
	if (updates.tags !== undefined) dailyTodo.tags = updates.tags;
	if (updates.color !== undefined) dailyTodo.color = updates.color;
	dailyTodo.updated_at = now;

	storedDailyTodos[dailyTodoIndex] = dailyTodo;
	await setStoredDailyTodos(storedDailyTodos);

	const dbUpdates: Record<string, any> = { updated_at: now };
	if (updates.task_name !== undefined) dbUpdates.task_name = updates.task_name;
	if (updates.scheduled_date !== undefined) dbUpdates.scheduled_date = updates.scheduled_date;
	if (updates.xp !== undefined) dbUpdates.xp = updates.xp;
	if (updates.is_completed !== undefined) dbUpdates.is_completed = updates.is_completed;
	if (updates.completed_at !== undefined) dbUpdates.completed_at = updates.completed_at;
	if (updates.timeframe_start !== undefined) dbUpdates.timeframe_start = updates.timeframe_start;
	if (updates.timeframe_end !== undefined) dbUpdates.timeframe_end = updates.timeframe_end;
	if (updates.tags !== undefined) dbUpdates.tags = updates.tags;
	if (updates.color !== undefined) dbUpdates.color = updates.color;

	const { error } = await supabase
		.from("daily_todos")
		.update(dbUpdates)
		.eq("daily_todo_id", dailyTodoId);

	if (error) throw new Error(`updateDailyTodo failed: ${error.message}`);

	return dailyTodo;
}

export async function completeDailyTodo(
	dailyTodoId: string,
): Promise<DailyTodo | null> {
	const now = nowISO();
	return updateDailyTodo(dailyTodoId, {
		is_completed: true,
		completed_at: now,
	});
}

export async function uncompleteDailyTodo(
	dailyTodoId: string,
): Promise<DailyTodo | null> {
	return updateDailyTodo(dailyTodoId, {
		is_completed: false,
		completed_at: null,
	});
}

// ---------------------------------------------------------------------------
// DELETE (hard delete — daily todos are ephemeral)
// ---------------------------------------------------------------------------

export async function deleteDailyTodo(dailyTodoId: string): Promise<boolean> {
	const stored = await getStoredDailyTodos();
	const idx = stored.findIndex((d) => d.daily_todo_id === dailyTodoId);
	if (idx !== -1) {
		stored.splice(idx, 1);
		await setStoredDailyTodos(stored);
	}

	const { error } = await supabase
		.from("daily_todos")
		.delete()
		.eq("daily_todo_id", dailyTodoId);

	if (error) throw new Error(`deleteDailyTodo failed: ${error.message}`);
	return true;
}

// ---------------------------------------------------------------------------
// SYNC
// ---------------------------------------------------------------------------

export async function syncDailyTodosFromDb(
	userId: string,
): Promise<DailyTodo[]> {
	const { data, error } = await supabase
		.from("daily_todos")
		.select("*")
		.eq("user_id", userId);

	if (error) throw new Error(`syncDailyTodosFromDb failed: ${error.message}`);

	const dailyTodos = (data ?? []).map(mapRowToDailyTodo);
	const stored = await getStoredDailyTodos();
	const otherStored = stored.filter((d) => d.user_id !== userId);
	await setStoredDailyTodos([...otherStored, ...dailyTodos]);

	return dailyTodos;
}
