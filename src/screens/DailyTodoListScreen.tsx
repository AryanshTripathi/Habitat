import React, { useState, useEffect } from "react";
import {
	View,
	Text,
	FlatList,
	Pressable,
	StyleSheet,
	Modal,
	TextInput,
	Alert,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors } from "../ui/theme";
import type { DailyTodo, CreateDailyTodoInput } from "../types/schema";
import { TaskCard } from "../components/TaskCard";
import { useDailyTodosForDate } from "../hooks/useDailyTodosForDate";
import {
	createDailyTodo,
	updateDailyTodo,
	completeDailyTodo,
	uncompleteDailyTodo,
	deleteDailyTodo,
} from "../db/dailyTodoRepository";
import { useAuth } from "../contexts/AuthContext";

export function DailyTodoListScreen() {
	const insets = useSafeAreaInsets();
	const today = new Date().toISOString().split("T")[0];
	const { appUser } = useAuth();
	const userId = appUser?.user_id ?? "";
	const { dailyTodos, loading, refresh } = useDailyTodosForDate(
		userId,
		today,
	);
	const [modalVisible, setModalVisible] = useState(false);
	const [editingTask, setEditingTask] = useState<DailyTodo | null>(null);
	const [taskName, setTaskName] = useState("");
	const [xp, setXp] = useState("");

	useFocusEffect(
		React.useCallback(() => {
			refresh();
		}, []),
	);

	// Local override state for instant UI updates
	const [optimisticCompletions, setOptimisticCompletions] = useState<Record<string, boolean>>({});

	// Compute effective daily todos merging DB state with optimistic local state
	const effectiveDailyTodos = dailyTodos.map(d => {
		const override = optimisticCompletions[d.daily_todo_id];
		return {
			...d,
			is_completed: override !== undefined ? override : d.is_completed
		};
	});

	const handleToggleComplete = async (dailyTodoId: string) => {
		const dailyTodo = effectiveDailyTodos.find((d) => d.daily_todo_id === dailyTodoId);
		if (!dailyTodo) return;

		// Optimistic UI update
		const newStatus = !dailyTodo.is_completed;
		setOptimisticCompletions(prev => ({ ...prev, [dailyTodoId]: newStatus }));

		try {
			if (!newStatus) {
				uncompleteDailyTodo(dailyTodoId).then(() => refresh());
			} else {
				completeDailyTodo(dailyTodoId).then(() => refresh());
			}
		} catch (error) {
			console.error("Error toggling daily todo completion:", error);
			// Revert on error
			setOptimisticCompletions(prev => {
				const next = { ...prev };
				delete next[dailyTodoId];
				return next;
			});
			Alert.alert("Error", "Failed to toggle task completion");
		}
	};

	const openAdd = () => {
		setEditingTask(null);
		setTaskName("");
		setXp("5");
		setModalVisible(true);
	};

	const openEdit = (task: DailyTodo) => {
		setEditingTask(task);
		setTaskName(task.task_name);
		setXp(String(task.xp));
		setModalVisible(true);
	};

	const handleSave = async () => {
		if (!taskName.trim()) {
			Alert.alert("Error", "Task name is required");
			return;
		}

		try {
			if (editingTask) {
				// Update existing task
				await updateDailyTodo(editingTask.daily_todo_id, {
					task_name: taskName.trim(),
					xp: parseInt(xp) || 5,
				});
				console.log(`Daily todo ${editingTask.daily_todo_id} updated`);
			} else {
				// Create new task
				if (!userId) {
					Alert.alert("Error", "User not signed in");
					return;
				}
				const newTask: CreateDailyTodoInput = {
					user_id: userId,
					task_name: taskName.trim(),
					scheduled_date: today,
					xp: parseInt(xp) || 5,
					timeframe_start: null,
					timeframe_end: null,
					tags: [],
					color: "#A855F7",
				};
				await createDailyTodo(newTask);
				console.log("New daily todo created");
			}

			setModalVisible(false);
			// Refresh the list
			setTimeout(() => refresh(), 100);
		} catch (error) {
			console.error("Error saving daily todo:", error);
			Alert.alert("Error", "Failed to save task");
		}
	};

	const handleDelete = async (dailyTodo: DailyTodo) => {
		Alert.alert(
			"Delete Task",
			`Are you sure you want to delete "${dailyTodo.task_name}"?`,
			[
				{
					text: "Cancel",
					style: "cancel",
				},
				{
					text: "Delete",
					style: "destructive",
					onPress: async () => {
						try {
							await deleteDailyTodo(dailyTodo.daily_todo_id);
							console.log(`Daily todo ${dailyTodo.daily_todo_id} deleted`);
							// Refresh the list
							setTimeout(() => refresh(), 100);
						} catch (error) {
							console.error("Error deleting daily todo:", error);
							Alert.alert("Error", "Failed to delete task");
						}
					},
				},
			],
		);
	};

	if (loading) {
		return (
			<View style={styles.root}>
				<View style={[styles.header, { paddingTop: insets.top + 12 }]}>
					<View style={styles.headerContent}>
						<Text style={styles.h1}>Critical Todos</Text>
						<Text style={styles.sub}>Same-day tasks • Cleared at EOD</Text>
					</View>
					<Pressable style={styles.fab} onPress={openAdd}>
						<Text style={styles.fabText}>+</Text>
					</Pressable>
				</View>
				<View style={styles.loadingContainer}>
					<Text style={styles.loadingText}>Loading...</Text>
				</View>
			</View>
		);
	}

	return (
		<View style={styles.root}>
			<View style={[styles.header, { paddingTop: insets.top + 12 }]}>
				<View style={styles.headerContent}>
					<Text style={styles.h1}>Critical Todos</Text>
					<Text style={styles.sub}>Same-day tasks • Cleared at EOD</Text>
				</View>
				<Pressable style={styles.fab} onPress={openAdd}>
					<Text style={styles.fabText}>+</Text>
				</Pressable>
			</View>

			<FlatList
				data={effectiveDailyTodos}
				keyExtractor={(t) => String(t.daily_todo_id)}
				contentContainerStyle={styles.list}
				ListEmptyComponent={
					<View style={styles.emptyCard}>
						<Text style={styles.emptyTitle}>No daily tasks for today</Text>
						<Text style={styles.emptyText}>
							Add a task; it will be cleared at end of day.
						</Text>
					</View>
				}
				renderItem={({ item }) => (
					<View style={styles.card}>
						<TaskCard
							type="daily"
							name={item.task_name}
							xp={item.xp}
							completed={item.is_completed}
							onToggleComplete={() => handleToggleComplete(item.daily_todo_id)}
							onPress={() => openEdit(item)}
							tags={item.tags}
						/>
						<View style={styles.cardBottom}>
							<Pressable onPress={() => handleDelete(item)}>
								<Text style={styles.deleteText}>Delete</Text>
							</Pressable>
						</View>
					</View>
				)}
			/>

			<Modal visible={modalVisible} animationType="slide" transparent>
				<View style={styles.modalBackdrop}>
					<View style={styles.modalSheet}>
						<Text style={styles.modalTitle}>
							{editingTask ? "Edit daily task" : "New daily task"}
						</Text>
						<Text style={styles.label}>Daily task name</Text>
						<TextInput
							value={taskName}
							onChangeText={setTaskName}
							placeholder="Task name"
							placeholderTextColor={colors.muted}
							style={styles.input}
						/>
						<Text style={styles.label}>XP</Text>
						<TextInput
							value={xp}
							onChangeText={setXp}
							keyboardType="number-pad"
							style={styles.input}
						/>
						<View style={styles.modalButtons}>
							<Pressable
								style={styles.cancelBtn}
								onPress={() => setModalVisible(false)}>
								<Text style={styles.cancelBtnText}>Cancel</Text>
							</Pressable>
							<Pressable style={styles.saveBtn} onPress={handleSave}>
								<Text style={styles.saveBtnText}>Save</Text>
							</Pressable>
						</View>
					</View>
				</View>
			</Modal>
		</View>
	);
}

const styles = StyleSheet.create({
	root: { flex: 1, backgroundColor: colors.bg },
	header: {
		flexDirection: "row",
		justifyContent: "space-between",
		alignItems: "center",
		paddingHorizontal: 16,
		paddingTop: 12,
		paddingBottom: 10,
	},
	headerContent: {
		flex: 1,
	},
	h1: { color: colors.text, fontSize: 28, fontWeight: "900" },
	sub: { color: colors.muted, marginTop: 4 },
	list: { paddingHorizontal: 16, paddingBottom: 100, gap: 10 },
	card: {
		backgroundColor: colors.card,
		borderRadius: 16,
		borderWidth: StyleSheet.hairlineWidth,
		borderColor: colors.border,
		padding: 14,
		marginTop: 8,
	},
	cardTop: { gap: 10 },
	cardTitle: { color: colors.text, fontSize: 16, fontWeight: "800" },
	cardTitleDone: { textDecorationLine: "line-through", color: colors.muted },
	badges: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
	badge: {
		paddingHorizontal: 10,
		paddingVertical: 6,
		backgroundColor: colors.card2,
		borderRadius: 999,
		borderWidth: StyleSheet.hairlineWidth,
		borderColor: colors.border,
	},
	badgeText: { color: colors.muted, fontSize: 12, fontWeight: "800" },
	completedLabel: {
		color: colors.success,
		fontSize: 12,
		marginTop: 6,
		fontWeight: "700",
	},
	emptyCard: {
		backgroundColor: colors.card,
		borderRadius: 16,
		borderWidth: StyleSheet.hairlineWidth,
		borderColor: colors.border,
		padding: 16,
		marginTop: 8,
		gap: 6,
	},
	emptyTitle: { color: colors.text, fontWeight: "900", fontSize: 16 },
	emptyText: { color: colors.muted },
	cardBottom: { flexDirection: "row", justifyContent: "flex-end" },
	deleteText: { color: colors.accent, fontWeight: "800" },
	loadingContainer: {
		flex: 1,
		justifyContent: "center",
		alignItems: "center",
	},
	loadingText: { color: colors.muted, fontSize: 16 },

	fab: {
		width: 44,
		height: 44,
		borderRadius: 999,
		backgroundColor: colors.accent,
		alignItems: "center",
		justifyContent: "center",
	},
	fabText: { color: "#fff", fontSize: 24, fontWeight: "900" },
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
		gap: 8,
	},
	modalTitle: {
		color: colors.text,
		fontSize: 18,
		fontWeight: "700",
		marginBottom: 8,
	},
	label: { color: colors.muted, fontSize: 12, fontWeight: "700" },
	input: {
		backgroundColor: colors.card2,
		borderWidth: StyleSheet.hairlineWidth,
		borderColor: colors.border,
		borderRadius: 12,
		paddingHorizontal: 12,
		paddingVertical: 10,
		color: colors.text,
		marginBottom: 8,
	},
	modalButtons: { flexDirection: "row", gap: 12, marginTop: 16 },
	cancelBtn: { flex: 1, paddingVertical: 12, alignItems: "center" },
	cancelBtnText: { color: colors.muted, fontWeight: "700" },
	saveBtn: {
		flex: 1,
		backgroundColor: colors.accent,
		borderRadius: 14,
		paddingVertical: 12,
		alignItems: "center",
	},
	saveBtnText: { color: "#fff", fontWeight: "800" },
});
