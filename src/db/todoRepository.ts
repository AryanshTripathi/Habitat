import { supabase } from "../utils/supabase";
import { getStoredTodos, setStoredTodos } from "./todoStorage";
import type { Todo, CreateTodoInput, UpdateTodoInput } from "../types/schema";

function nowISO(): string {
	return new Date().toISOString();
}

function mapRowToTodo(row: any): Todo {
	return {
		todo_id: row.todo_id,
		user_id: row.user_id,
		task_name: row.task_name,
		due_date: row.due_date,
		xp: row.xp,
		is_completed: row.is_completed,
		completed_at: row.completed_at,
		timeframe_start: row.timeframe_start,
		timeframe_end: row.timeframe_end,
		is_active: row.is_active,
		tags: Array.isArray(row.tags) ? row.tags : JSON.parse(row.tags ?? "[]"),
		color: row.color,
		created_at: row.created_at,
		updated_at: row.updated_at,
	};
}

// ---------------------------------------------------------------------------
// CREATE
// ---------------------------------------------------------------------------

export async function createTodo(input: CreateTodoInput): Promise<Todo> {
	const { data, error } = await supabase
		.from("todos")
		.insert({
			user_id: input.user_id,
			task_name: input.task_name,
			due_date: input.due_date,
			xp: input.xp,
			is_completed: false,
			completed_at: null,
			timeframe_start: input.timeframe_start,
			timeframe_end: input.timeframe_end,
			is_active: true,
			tags: input.tags,
			color: input.color,
		})
		.select()
		.single();

	if (error) throw new Error(`createTodo failed: ${error.message}`);

	const newTodo = mapRowToTodo(data);

	const stored = await getStoredTodos();
	stored.push(newTodo);
	await setStoredTodos(stored);

	return newTodo;
}

// ---------------------------------------------------------------------------
// READ
// ---------------------------------------------------------------------------

export async function getAllTodos(userId: string): Promise<Todo[]> {
	const stored = await getStoredTodos();
	const activeForUser = stored.filter((t) => t.user_id === userId && t.is_active);
	if (activeForUser.length > 0) return activeForUser;

	const { data, error } = await supabase
		.from("todos")
		.select("*")
		.eq("user_id", userId)
		.eq("is_active", true);

	if (error) throw new Error(`getAllTodos failed: ${error.message}`);

	const todos = (data ?? []).map(mapRowToTodo);
	const otherStored = (await getStoredTodos()).filter(
		(t) => t.user_id !== userId || !t.is_active,
	);
	await setStoredTodos([...otherStored, ...todos]);

	return todos;
}

export async function getTodoById(todoId: string): Promise<Todo | null> {
	const stored = await getStoredTodos();
	const found = stored.find((t) => t.todo_id === todoId);
	if (found) return found;

	const { data, error } = await supabase
		.from("todos")
		.select("*")
		.eq("todo_id", todoId)
		.single();

	if (error || !data) return null;

	const todo = mapRowToTodo(data);
	stored.push(todo);
	await setStoredTodos(stored);

	return todo;
}

export async function getTodosForDate(
	userId: string,
	dateStr: string,
): Promise<Todo[]> {
	const todos = await getAllTodos(userId);
	return todos.filter((t) => t.due_date === dateStr);
}

export async function getTodosWithTimeframe(
	userId: string,
	dateStr: string,
): Promise<Todo[]> {
	const todos = await getAllTodos(userId);
	return todos.filter(
		(t) =>
			(t.due_date === dateStr || t.due_date === null) &&
			t.timeframe_start !== null,
	);
}

// ---------------------------------------------------------------------------
// UPDATE
// ---------------------------------------------------------------------------

export async function updateTodo(
	todoId: string,
	updates: UpdateTodoInput,
): Promise<Todo | null> {
	const now = nowISO();

	const storedTodos = await getStoredTodos();
	let todoIndex = storedTodos.findIndex((t) => t.todo_id === todoId);
	if (todoIndex === -1) {
		const fromDb = await getTodoById(todoId);
		if (!fromDb) return null;
		return updateTodo(todoId, updates);
	}

	const todo = { ...storedTodos[todoIndex] };

	if (updates.task_name !== undefined) todo.task_name = updates.task_name;
	if (updates.due_date !== undefined) todo.due_date = updates.due_date;
	if (updates.xp !== undefined) todo.xp = updates.xp;
	if (updates.is_completed !== undefined) todo.is_completed = updates.is_completed;
	if (updates.completed_at !== undefined) todo.completed_at = updates.completed_at;
	if (updates.timeframe_start !== undefined) todo.timeframe_start = updates.timeframe_start;
	if (updates.timeframe_end !== undefined) todo.timeframe_end = updates.timeframe_end;
	if (updates.is_active !== undefined) todo.is_active = updates.is_active;
	if (updates.tags !== undefined) todo.tags = updates.tags;
	if (updates.color !== undefined) todo.color = updates.color;
	todo.updated_at = now;

	storedTodos[todoIndex] = todo;
	await setStoredTodos(storedTodos);

	const dbUpdates: Record<string, any> = { updated_at: now };
	if (updates.task_name !== undefined) dbUpdates.task_name = updates.task_name;
	if (updates.due_date !== undefined) dbUpdates.due_date = updates.due_date;
	if (updates.xp !== undefined) dbUpdates.xp = updates.xp;
	if (updates.is_completed !== undefined) dbUpdates.is_completed = updates.is_completed;
	if (updates.completed_at !== undefined) dbUpdates.completed_at = updates.completed_at;
	if (updates.timeframe_start !== undefined) dbUpdates.timeframe_start = updates.timeframe_start;
	if (updates.timeframe_end !== undefined) dbUpdates.timeframe_end = updates.timeframe_end;
	if (updates.is_active !== undefined) dbUpdates.is_active = updates.is_active;
	if (updates.tags !== undefined) dbUpdates.tags = updates.tags;
	if (updates.color !== undefined) dbUpdates.color = updates.color;

	const { error } = await supabase
		.from("todos")
		.update(dbUpdates)
		.eq("todo_id", todoId);

	if (error) throw new Error(`updateTodo failed: ${error.message}`);

	return todo;
}

export async function completeTodo(todoId: string): Promise<Todo | null> {
	const now = nowISO();
	return updateTodo(todoId, { is_completed: true, completed_at: now });
}

export async function uncompleteTodo(todoId: string): Promise<Todo | null> {
	return updateTodo(todoId, { is_completed: false, completed_at: null });
}

// ---------------------------------------------------------------------------
// DELETE (soft)
// ---------------------------------------------------------------------------

export async function deleteTodo(todoId: string): Promise<boolean> {
	const now = nowISO();

	const stored = await getStoredTodos();
	const idx = stored.findIndex((t) => t.todo_id === todoId);
	if (idx !== -1) {
		stored[idx].is_active = false;
		stored[idx].updated_at = now;
		await setStoredTodos(stored);
	}

	const { error } = await supabase
		.from("todos")
		.update({ is_active: false, updated_at: now })
		.eq("todo_id", todoId);

	if (error) throw new Error(`deleteTodo failed: ${error.message}`);
	return true;
}

// ---------------------------------------------------------------------------
// SYNC
// ---------------------------------------------------------------------------

export async function syncTodosFromDb(userId: string): Promise<Todo[]> {
	const { data, error } = await supabase
		.from("todos")
		.select("*")
		.eq("user_id", userId)
		.eq("is_active", true);

	if (error) throw new Error(`syncTodosFromDb failed: ${error.message}`);

	const todos = (data ?? []).map(mapRowToTodo);
	const stored = await getStoredTodos();
	const otherStored = stored.filter(
		(t) => t.user_id !== userId || !t.is_active,
	);
	await setStoredTodos([...otherStored, ...todos]);

	return todos;
}