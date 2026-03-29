import React, { useState, useCallback } from "react";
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
import type { Todo, CreateTodoInput } from "../types/schema";
import { TaskCard } from "../components/TaskCard";
import {
	getAllTodos,
	createTodo,
	updateTodo,
	completeTodo,
	uncompleteTodo,
	deleteTodo,
} from "../db/todoRepository";
import { useAuth } from "../contexts/AuthContext";

export function ToDoListScreen() {
	const insets = useSafeAreaInsets();
	const { appUser } = useAuth();
	const userId = appUser?.user_id ?? "";

	const [todos, setTodos] = useState<Todo[]>([]);
	const [loading, setLoading] = useState(true);
	const [modalVisible, setModalVisible] = useState(false);
	const [editingTask, setEditingTask] = useState<Todo | null>(null);
	const [taskName, setTaskName] = useState("");
	const [dueDate, setDueDate] = useState("");
	const [xp, setXp] = useState("");

	const loadTodos = useCallback(async () => {
		if (!userId) return;
		try {
			setLoading(true);
			const data = await getAllTodos(userId);
			setTodos(data);
		} catch (error) {
			console.error("Error loading todos:", error);
		} finally {
			setLoading(false);
		}
	}, [userId]);

	useFocusEffect(
		useCallback(() => {
			loadTodos();
		}, [loadTodos]),
	);

	// Local override state for instant UI updates
	const [optimisticCompletions, setOptimisticCompletions] = useState<Record<string, boolean>>({});

	// Compute effective todos merging DB state with optimistic local state
	const effectiveTodos = todos.map(t => {
		const override = optimisticCompletions[t.todo_id];
		return {
			...t,
			is_completed: override !== undefined ? override : t.is_completed
		};
	});

	const handleToggleComplete = async (todoId: string) => {
		const todo = effectiveTodos.find((t) => t.todo_id === todoId);
		if (!todo) return;

		// Optimistic UI update
		const newStatus = !todo.is_completed;
		setOptimisticCompletions(prev => ({ ...prev, [todoId]: newStatus }));

		try {
			if (!newStatus) {
				uncompleteTodo(todoId).then(() => loadTodos());
			} else {
				completeTodo(todoId).then(() => loadTodos());
			}
		} catch (error) {
			console.error("Error toggling todo:", error);
			// Revert on error
			setOptimisticCompletions(prev => {
				const next = { ...prev };
				delete next[todoId];
				return next;
			});
			Alert.alert("Error", "Failed to toggle task");
		}
	};

	const handleDelete = async (todoId: string) => {
		Alert.alert("Delete Task", "Are you sure?", [
			{ text: "Cancel", style: "cancel" },
			{
				text: "Delete",
				style: "destructive",
				onPress: async () => {
					try {
						await deleteTodo(todoId);
						setTimeout(() => loadTodos(), 100);
					} catch (error) {
						Alert.alert("Error", "Failed to delete task");
					}
				},
			},
		]);
	};

	const openAdd = () => {
		setEditingTask(null);
		setTaskName("");
		setDueDate(new Date().toISOString().split("T")[0]);
		setXp("10");
		setModalVisible(true);
	};

	const openEdit = (task: Todo) => {
		setEditingTask(task);
		setTaskName(task.task_name);
		setDueDate(task.due_date);
		setXp(String(task.xp));
		setModalVisible(true);
	};

	const handleSave = async () => {
		if (!taskName.trim()) {
			Alert.alert("Error", "Task name is required");
			return;
		}
		if (!dueDate.match(/^\d{4}-\d{2}-\d{2}$/)) {
			Alert.alert("Error", "Due date must be YYYY-MM-DD");
			return;
		}

		try {
			if (editingTask) {
				await updateTodo(editingTask.todo_id, {
					task_name: taskName.trim(),
					due_date: dueDate,
					xp: parseInt(xp) || 10,
				});
			} else {
				if (!userId) {
					Alert.alert("Error", "Not signed in");
					return;
				}
				const input: CreateTodoInput = {
					user_id: userId,
					task_name: taskName.trim(),
					due_date: dueDate,
					xp: parseInt(xp) || 10,
					timeframe_start: null,
					timeframe_end: null,
					tags: [],
					color: "#FF9F43",
				};
				await createTodo(input);
			}
			setModalVisible(false);
			setTimeout(() => loadTodos(), 100);
		} catch (error) {
			console.error("Error saving todo:", error);
			Alert.alert("Error", "Failed to save task");
		}
	};

	return (
		<View style={styles.root}>
			<View style={[styles.header, { paddingTop: insets.top + 12 }]}>
				<View style={styles.headerContent}>
					<Text style={styles.h1}>To Do</Text>
					<Text style={styles.sub}>Tasks with due dates</Text>
				</View>
				<Pressable style={styles.fab} onPress={openAdd}>
					<Text style={styles.fabText}>+</Text>
				</Pressable>
			</View>

			<FlatList
				data={effectiveTodos}
				keyExtractor={(t) => String(t.todo_id)}
				contentContainerStyle={styles.list}
				ListEmptyComponent={
					<View style={styles.emptyCard}>
						<Text style={styles.emptyTitle}>
							{loading ? "Loading..." : "No tasks yet"}
						</Text>
						<Text style={styles.emptyText}>Add a task to get started.</Text>
					</View>
				}
				renderItem={({ item }) => (
					<View style={styles.card}>
						<TaskCard
							type="todo"
							name={item.task_name}
							dueDate={item.due_date}
							xp={item.xp}
							completed={item.is_completed}
							tags={item.tags}
							onToggleComplete={() => handleToggleComplete(item.todo_id)}
							onPress={() => openEdit(item)}
						/>
						<View style={styles.cardBottom}>
							<Pressable onPress={() => handleDelete(item.todo_id)}>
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
							{editingTask ? "Edit task" : "New task"}
						</Text>
						<Text style={styles.label}>Task name</Text>
						<TextInput
							value={taskName}
							onChangeText={setTaskName}
							placeholder="Task name"
							placeholderTextColor={colors.muted}
							style={styles.input}
						/>
						<Text style={styles.label}>Due date (YYYY-MM-DD)</Text>
						<TextInput
							value={dueDate}
							onChangeText={setDueDate}
							placeholder="YYYY-MM-DD"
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
	headerContent: { flex: 1 },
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
	cardBottom: { flexDirection: "row", justifyContent: "flex-end", marginTop: 8 },
	deleteText: { color: colors.accent, fontWeight: "800" },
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
