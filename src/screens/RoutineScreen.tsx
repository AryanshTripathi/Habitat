import React, { useState, useCallback } from "react";
import {
	View,
	Text,
	ScrollView,
	Pressable,
	StyleSheet,
	Modal,
	FlatList,
	Platform,
	ActivityIndicator,
} from "react-native";
import { colors } from "../ui/theme";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "../contexts/AuthContext";
import { useFocusEffect } from "@react-navigation/native";

import {
	getHabitsForDate,
	getAllCompletionsForDate,
	markHabitComplete,
	unmarkHabitComplete,
} from "../db/habitRepository";
import {
	getAllTodos,
	completeTodo,
	uncompleteTodo,
} from "../db/todoRepository";
import {
	getDailyTodosForDate,
	completeDailyTodo,
	uncompleteDailyTodo,
} from "../db/dailyTodoRepository";
import { writeRoutineSnapshot } from "../routine/routineSnapshot";

type RoutineItem = {
	type: "habit" | "todo" | "daily";
	id: string; // Now string UUIDs
	name: string;
	start: string;
	end: string;
	done: boolean;
	color: string;
	column?: number;
};

function parseTime(t: string): number {
	if (!t || !t.includes(":")) return 0;
	const [h, m] = t.split(":").map(Number);
	return (h || 0) + (m || 0) / 60;
}

function calculateItemLayout(items: RoutineItem[]): RoutineItem[] {
	const sortedItems = [...items].sort(
		(a, b) => parseTime(a.start) - parseTime(b.start),
	);
	const layoutItems: RoutineItem[] = [];
	const occupiedSlots = new Map<string, number[]>();

	for (const item of sortedItems) {
		const startHour = Math.floor(parseTime(item.start));
		const endHour = Math.ceil(parseTime(item.end));

		let column = 0;
		let found = false;

		while (!found) {
			found = true;
			for (let hour = startHour; hour < endHour; hour++) {
				const hourKey = hour.toString();
				const occupied = occupiedSlots.get(hourKey) || [];
				if (occupied.includes(column)) {
					found = false;
					column++;
					break;
				}
			}
		}

		for (let hour = startHour; hour < endHour; hour++) {
			const hourKey = hour.toString();
			const occupied = occupiedSlots.get(hourKey) || [];
			occupied.push(column);
			occupiedSlots.set(hourKey, occupied);
		}

		layoutItems.push({ ...item, column });
	}

	return layoutItems;
}

// Height (in px) for each 15-minute slot. Increase so even a 15-minute habit
// has enough vertical space to show its name clearly.
const SLOT_HEIGHT = 28;
const SLOTS_PER_HOUR = 4;

export default function RoutineScreen() {
	const insets = useSafeAreaInsets();
	const { appUser } = useAuth();
	const userId = appUser?.user_id;

	const [items, setItems] = useState<RoutineItem[]>([]);
	const [loading, setLoading] = useState(true);
	const [addModalVisible, setAddModalVisible] = useState(false);
	const [selectedHour, setSelectedHour] = useState<number | null>(null);

	const TARGET_DATE = new Date().toISOString().split("T")[0];

	const loadData = useCallback(async () => {
		if (!userId) return;

		try {
			setLoading(true);

			// 1. Fetch habits and completions
			const [habitsWithTf, completions] = await Promise.all([
				getHabitsForDate(userId, TARGET_DATE),
				getAllCompletionsForDate(TARGET_DATE),
			]);

			const completedHabitIds = new Set(completions.map((c) => c.habit_id));

			const newItems: RoutineItem[] = [];

			for (const h of habitsWithTf) {
				// Use specific timeframe if exists, else fallback to base timeframe
				const start = h.timeframe?.timeframe_start || h.base_timeframe_start;
				const end = h.timeframe?.timeframe_end || h.base_timeframe_end;

				if (start && end) {
					newItems.push({
						type: "habit",
						id: h.habit_id,
						name: h.habit_name,
						start,
						end,
						done: completedHabitIds.has(h.habit_id),
						color: h.color,
					});
				}
			}

			// 2. Fetch todos
			const allTodos = await getAllTodos(userId);
			const routineTodos = allTodos.filter(
				(t) =>
					t.is_active &&
					t.timeframe_start &&
					t.timeframe_end &&
					(t.due_date === TARGET_DATE || !t.due_date),
			);

			for (const t of routineTodos) {
				newItems.push({
					type: "todo",
					id: t.todo_id,
					name: t.task_name,
					start: t.timeframe_start!,
					end: t.timeframe_end!,
					done: t.is_completed,
					color: t.color,
				});
			}

			// 3. Fetch daily todos
			const dailyTodos = await getDailyTodosForDate(userId, TARGET_DATE);
			const routineDailies = dailyTodos.filter(
				(d) => d.timeframe_start && d.timeframe_end,
			);

			for (const d of routineDailies) {
				newItems.push({
					type: "daily",
					id: d.daily_todo_id,
					name: d.task_name,
					start: d.timeframe_start!,
					end: d.timeframe_end!,
					done: d.is_completed,
					color: d.color,
				});
			}

			setItems(newItems);

			// Persist snapshot for widgets / external consumers.
			await writeRoutineSnapshot(TARGET_DATE, newItems);
		} catch (error) {
			console.error("Error loading routine:", error);
		} finally {
			setLoading(false);
		}
	}, [userId, TARGET_DATE]);

	useFocusEffect(
		useCallback(() => {
			loadData();
		}, [loadData]),
	);

	const layoutItems = calculateItemLayout(items);

	const openAddForSlot = (hour: number) => {
		setSelectedHour(hour);
		// TODO: Add functionality to pick an unscheduled task/habit and schedule it here
		// Removing the mock modal content for now since it relied on mock arrays
		setAddModalVisible(true);
	};

	const toggleTaskStatus = async (item: RoutineItem) => {
		// Optimistically update UI local state instantly
		setItems((prev) =>
			prev.map((i) =>
				i.id === item.id && i.type === item.type
					? { ...i, done: !i.done }
					: i,
			),
		);

		// Fire and forget the network request
		try {
			if (item.type === "habit") {
				if (item.done) {
					unmarkHabitComplete(item.id, TARGET_DATE);
				} else {
					markHabitComplete(item.id, TARGET_DATE);
				}
			} else if (item.type === "todo") {
				if (item.done) {
					uncompleteTodo(item.id);
				} else {
					completeTodo(item.id);
				}
			} else if (item.type === "daily") {
				if (item.done) {
					uncompleteDailyTodo(item.id);
				} else {
					completeDailyTodo(item.id);
				}
			}
		} catch (error) {
			console.error("Error toggling completion:", error);
			// Revert UI on error by reloading actual db state
			loadData();
		}
	};

	const QUARTERS = Array.from(
		{ length: 24 * SLOTS_PER_HOUR },
		(_, i) => i / SLOTS_PER_HOUR,
	);
	const topInset = Platform.OS === "web" ? 67 : insets.top;

	return (
		<View style={styles.root}>
			<View style={[styles.header, { paddingTop: topInset + 12 }]}>
				<View>
					<Text style={styles.h1}>Routine</Text>
					<Text style={styles.sub}>00:00 - 24:00</Text>
				</View>
				{loading && <ActivityIndicator color={colors.accent} />}
			</View>

			<ScrollView
				style={styles.timelineScroll}
				contentContainerStyle={[
					styles.timelineContent,
					{ height: QUARTERS.length * SLOT_HEIGHT + 100 },
				]}
				showsVerticalScrollIndicator>
				{QUARTERS.map((slot) => {
					const isHour = slot % 1 === 0;

					return (
						<Pressable
							key={slot}
							style={[
								styles.slot,
								{
									height: SLOT_HEIGHT,
									borderTopWidth: isHour ? 1 : 0,
									borderTopColor: colors.border,
								},
							]}
							onPress={() => openAddForSlot(slot)}>
							<View style={styles.slotLabel}>
								{isHour ? (
									<Text style={styles.slotText}>
										{String(slot).padStart(2, "0")}:00
									</Text>
								) : null}
							</View>
							<View style={styles.slotContent}>
								{!isHour && <View style={styles.quarterLine} />}
							</View>
						</Pressable>
					);
				})}

				{layoutItems.map((item) => {
					const start = parseTime(item.start);
					const end = parseTime(item.end);
					const duration = end - start;
					const topPosition = start * SLOTS_PER_HOUR * SLOT_HEIGHT;
					const itemHeight = duration * SLOTS_PER_HOUR * SLOT_HEIGHT - 2;
					// Show all tasks without horizontal margins/columns.
					const columnOffset = 0;
					const isCompleted = item.done;

					return (
						<Pressable
							key={`${item.type}-${item.id}`}
							style={[
								styles.card,
								{
									position: "absolute",
									top: topPosition + 1,
									left: 48 + columnOffset,
									right: 16,
									height: Math.max(itemHeight, SLOT_HEIGHT - 2),
									zIndex: 10 + (item.column || 0),
									backgroundColor: item.color + "20",
									borderColor: item.color,
								},
							]}
							onPress={() => toggleTaskStatus(item)}>
							<Pressable
								style={[styles.radio, isCompleted && styles.radioDone]}
								onPress={() => toggleTaskStatus(item)}>
								{isCompleted ? <Text style={styles.radioCheck}>✓</Text> : null}
							</Pressable>
							<View style={styles.cardBody}>
								<Text
									style={[styles.cardTitle, { color: item.color }]}
									numberOfLines={1}>
									{item.name}
								</Text>
								{itemHeight > 30 && (
									<Text style={styles.cardMeta}>
										{item.start} - {item.end}
									</Text>
								)}
							</View>
						</Pressable>
					);
				})}
			</ScrollView>

			<Modal visible={addModalVisible} animationType="slide" transparent>
				<View style={styles.modalBackdrop}>
					<View style={styles.modalSheet}>
						<Text style={styles.modalTitle}>
							Add to{" "}
							{selectedHour != null
								? `${String(Math.floor(selectedHour)).padStart(2, "0")}:${String(Math.round((selectedHour % 1) * 60)).padStart(2, "0")}`
								: "slot"}
						</Text>
						<Text style={styles.modalSub}>
							Scheduling functionality coming soon...
						</Text>
						<Pressable
							style={styles.confirmBtn}
							onPress={() => setAddModalVisible(false)}>
							<Text style={styles.confirmBtnText}>Close</Text>
						</Pressable>
					</View>
				</View>
			</Modal>
		</View>
	);
}

const styles = StyleSheet.create({
	root: { flex: 1, backgroundColor: colors.bg },
	header: {
		paddingHorizontal: 16,
		paddingTop: 12,
		paddingBottom: 10,
		flexDirection: "row",
		justifyContent: "space-between",
		alignItems: "flex-end",
	},
	h1: { color: colors.text, fontSize: 28, fontWeight: "900" },
	sub: { color: colors.muted, marginTop: 4 },
	timelineScroll: { flex: 1 },
	timelineContent: {
		flexDirection: "column",
		paddingHorizontal: 16,
		paddingBottom: 100,
		position: "relative",
	},
	slot: {
		flexDirection: "row",
	},
	slotLabel: { width: 48, justifyContent: "flex-start", paddingTop: 0 },
	slotText: {
		color: colors.muted,
		fontSize: 10,
		fontWeight: "700",
		position: "absolute",
		top: -6,
		backgroundColor: colors.bg,
		paddingRight: 4,
	},
	slotContent: {
		flex: 1,
		position: "relative",
		borderLeftWidth: StyleSheet.hairlineWidth,
		borderLeftColor: colors.border,
	},
	quarterLine: {
		position: "absolute",
		top: 0,
		left: 0,
		right: 0,
		height: 1,
		backgroundColor: colors.border,
		opacity: 0.3,
	},
	card: {
		flexDirection: "row",
		alignItems: "flex-start",
		backgroundColor: colors.card,
		borderRadius: 6,
		borderWidth: 1,
		borderColor: colors.border,
		paddingHorizontal: 6,
		paddingTop: 3,
		gap: 6,
		overflow: "hidden",
	},
	radio: {
		width: 16,
		height: 16,
		borderRadius: 8,
		borderWidth: 1.5,
		borderColor: colors.border,
		alignItems: "center",
		justifyContent: "center",
		marginTop: 1,
	},
	radioDone: {
		backgroundColor: colors.success,
		borderColor: colors.success,
	},
	radioCheck: { color: "#fff", fontWeight: "800", fontSize: 10 },
	cardBody: { flex: 1, justifyContent: "flex-start" },
	cardTitle: { color: colors.text, fontWeight: "700", fontSize: 12 },
	cardMeta: { color: colors.muted, fontSize: 10 },
	modalBackdrop: {
		flex: 1,
		backgroundColor: "rgba(0,0,0,0.5)",
		justifyContent: "flex-end",
	},
	modalSheet: {
		backgroundColor: colors.card,
		borderTopLeftRadius: 20,
		borderTopRightRadius: 20,
		padding: 16,
	},
	modalTitle: { color: colors.text, fontSize: 18, fontWeight: "800" },
	modalSub: {
		color: colors.muted,
		fontSize: 12,
		marginTop: 4,
		marginBottom: 16,
	},
	confirmBtn: {
		backgroundColor: colors.accent,
		borderRadius: 14,
		paddingVertical: 12,
		alignItems: "center",
		marginTop: 8,
	},
	confirmBtnText: { color: "#fff", fontWeight: "800" },
});
