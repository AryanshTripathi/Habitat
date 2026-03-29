import { mockHabits, mockTodos, mockDailyTodos } from "./src/mock";

type RoutineItem = {
	type: "habit" | "todo" | "daily";
	id: number;
	name: string;
	start: string;
	end: string;
	done: boolean;
};

const HOURS = Array.from({ length: 24 }, (_, i) => i);

function useRoutineItems(): RoutineItem[] {
	const items: RoutineItem[] = [];
	mockHabits
		.filter((h) => h.is_active && h.base_timeframe_start)
		.forEach((h) => {
			items.push({
				type: "habit",
				id: h.habit_id,
				name: h.habit_name,
				start: h.base_timeframe_start!,
				end: h.base_timeframe_end!,
				done: false,
			});
		});
	mockTodos
		.filter((t) => t.is_active && t.timeframe_start)
		.forEach((t) => {
			items.push({
				type: "todo",
				id: t.todo_id,
				name: t.task_name,
				start: t.timeframe_start!,
				end: t.timeframe_end!,
				done: t.is_completed,
			});
		});
	mockDailyTodos
		.filter((d) => d.scheduled_date === "2025-01-29" && d.timeframe_start)
		.forEach((d) => {
			items.push({
				type: "daily",
				id: d.daily_todo_id,
				name: d.task_name,
				start: d.timeframe_start!,
				end: d.timeframe_end!,
				done: d.is_completed,
			});
		});
	return items;
}

function parseTime(t: string): number {
	const [h, m] = t.split(":").map(Number);
	return h + (m ?? 0) / 60;
}

const items = useRoutineItems();
console.log("Total items:", items.length);

HOURS.forEach((hour) => {
	const hourItems = items.filter((item) => {
		const start = parseTime(item.start);
		return Math.floor(start) === hour;
	});
	if (hourItems.length > 0) {
		console.log(`Hour ${hour}:`);
		hourItems.forEach((item) => {
			console.log(`  - ${item.name} (${item.start} - ${item.end})`);
		});
	}
});
