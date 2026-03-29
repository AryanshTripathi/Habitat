import AsyncStorage from "@react-native-async-storage/async-storage";
import type { Todo, DailyTodo } from "../types/schema";

const KEYS = {
  TODOS: "todos",
  DAILY_TODOS: "daily_todos",
} as const;

export async function getStoredTodos(): Promise<Todo[]> {
  const raw = await AsyncStorage.getItem(KEYS.TODOS);
  if (!raw) return [];
  return JSON.parse(raw) as Todo[];
}

export async function setStoredTodos(todos: Todo[]): Promise<void> {
  await AsyncStorage.setItem(KEYS.TODOS, JSON.stringify(todos));
}

export async function getStoredDailyTodos(): Promise<DailyTodo[]> {
  const raw = await AsyncStorage.getItem(KEYS.DAILY_TODOS);
  if (!raw) return [];
  return JSON.parse(raw) as DailyTodo[];
}

export async function setStoredDailyTodos(
  dailyTodos: DailyTodo[],
): Promise<void> {
  await AsyncStorage.setItem(KEYS.DAILY_TODOS, JSON.stringify(dailyTodos));
}