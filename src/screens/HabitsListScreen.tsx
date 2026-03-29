import React, { useCallback, useState } from "react";
import {
	View,
	Text,
	FlatList,
	Pressable,
	StyleSheet,
	Alert,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useNavigation, useFocusEffect } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { HabitsStackParamList } from "../navigation/types";
import { mockHabits } from "../mock";
import { getFrequencyLabel } from "../utils/frequencyLabel";
import { TaskCard } from "../components/TaskCard";
import { colors } from "../ui/theme";
import { useHabitsWithTodayStatus } from "../hooks/useHabitsWithTodayStatus";
import {
	markHabitComplete,
	unmarkHabitComplete,
	checkAndResetMissedStreaks,
	getCompletionsForHabit,
	getAllCompletionsForDate,
} from "../db/habitRepository";
import { useAuth } from "../contexts/AuthContext";

type Nav = NativeStackNavigationProp<HabitsStackParamList, "HabitsList">;

export function HabitsListScreen() {
	const navigation = useNavigation<Nav>();
	const insets = useSafeAreaInsets();
	const { appUser } = useAuth();
	const userId = appUser?.user_id ?? "";
	const { habits, loading, refresh } = useHabitsWithTodayStatus(
		userId,
		new Date().toISOString().split("T")[0],
	);
	
	// Local override state for instant UI updates
	const [optimisticCompletions, setOptimisticCompletions] = useState<Record<string, boolean>>({});

	// Compute effective habits merging DB state with optimistic local state
	const effectiveHabits = habits.map(h => {
		const override = optimisticCompletions[h.habit_id];
		return {
			...h,
			completedToday: override !== undefined ? override : h.completedToday
		};
	});

	// Refresh habits when screen comes into focus
	useFocusEffect(
		useCallback(() => {
			refresh();
		}, [refresh]),
	);

	const handleToggleComplete = async (habitId: string) => {
		const today = new Date().toISOString().split("T")[0];
		const habit = effectiveHabits.find((h) => h.habit_id === habitId);

		if (!habit) return;

		// Optimistic UI update: instantly flip the status locally
		const newStatus = !habit.completedToday;
		setOptimisticCompletions(prev => ({ ...prev, [habitId]: newStatus }));
		
		// Fire and forget the DB call
		try {
			if (!newStatus) {
				unmarkHabitComplete(habitId, today).then(() => refresh());
			} else {
				markHabitComplete(habitId, today).then(() => refresh());
			}
		} catch (error) {
			console.error("Error toggling habit completion:", error);
			// Revert optimistic update on error
			setOptimisticCompletions(prev => {
				const next = { ...prev };
				delete next[habitId];
				return next;
			});
			Alert.alert("Error", "Failed to toggle habit completion");
		}
	};

	// Debug function — remove before production
	const handleDebugAction = async () => {
		console.log("🐛 Debug: userId =", userId);
		setTimeout(() => refresh(), 100);
	};

	if (loading) {
		return (
			<View style={styles.root}>
				<View style={[styles.header, { paddingTop: insets.top + 12 }]}>
					<View style={styles.headerContent}>
						<Text style={styles.h1}>Habits</Text>
						<Text style={styles.sub}>Tap a card to view or edit</Text>
					</View>
					<Pressable
						style={styles.fab}
						onPress={() => navigation.navigate("Habit", { isNew: true })}>
						<Text style={styles.fabText}>+</Text>
					</Pressable>
				</View>
			</View>
		);
	}

	return (
		<View style={styles.root}>
			<View style={[styles.header, { paddingTop: insets.top + 12 }]}>
				<View style={styles.headerContent}>
					<Text style={styles.h1}>Habits</Text>
					<Text style={styles.sub}>Tap a card to view or edit</Text>
				</View>
				<View style={styles.headerButtons}>
					<Pressable style={styles.debugButton} onPress={handleDebugAction}>
						<Text style={styles.debugButtonText}>🐛</Text>
					</Pressable>
					<Pressable
						style={styles.fab}
						onPress={() => navigation.navigate("Habit", { isNew: true })}>
						<Text style={styles.fabText}>+</Text>
					</Pressable>
				</View>
			</View>

			<FlatList
				data={effectiveHabits}
				keyExtractor={(h) => String(h.habit_id)}
				contentContainerStyle={styles.list}
				ListEmptyComponent={
					<View style={styles.emptyCard}>
						<Text style={styles.emptyTitle}>No habits yet</Text>
						<Text style={styles.emptyText}>
							Add your first habit to get started.
						</Text>
					</View>
				}
				renderItem={({ item }) => (
					<View style={styles.card}>
						<TaskCard
							type="habit"
							name={item.habit_name}
							frequency={getFrequencyLabel(
								item.frequency_type,
								item.custom_days,
							)}
							streak={item.current_streak}
							xp={item.xp_per_completion}
							completed={item.completedToday || false}
							tags={item.tags || []}
							onToggleComplete={() => handleToggleComplete(item.habit_id)}
							onPress={() => navigation.navigate("Habit", { habit: item })}
						/>
					</View>
				)}
			/>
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
	list: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 100, gap: 10 },
	card: {
		backgroundColor: colors.card,
		borderRadius: 16,
		borderWidth: StyleSheet.hairlineWidth,
		borderColor: colors.border,
		paddingTop: 8,
		paddingBottom: 8,
		marginTop: 8,
		gap: 10,
	},
	cardTop: { gap: 10 },
	cardTitle: { color: colors.text, fontSize: 16, fontWeight: "800" },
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
	cardBottom: { flexDirection: "row", justifyContent: "flex-end" },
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

	headerButtons: {
		flexDirection: "row",
		gap: 8,
		alignItems: "center",
	},
	debugButton: {
		width: 44,
		height: 44,
		borderRadius: 999,
		backgroundColor: "rgba(139, 92, 246, 0.2)",
		borderWidth: 1,
		borderColor: "rgba(139, 92, 246, 0.3)",
		alignItems: "center",
		justifyContent: "center",
	},
	debugButtonText: {
		color: "#8B5CF6",
		fontSize: 18,
		fontWeight: "900",
	},
	fab: {
		width: 44,
		height: 44,
		borderRadius: 999,
		backgroundColor: colors.accent,
		alignItems: "center",
		justifyContent: "center",
	},
	fabText: { color: "#fff", fontSize: 24, fontWeight: "900" },
});
