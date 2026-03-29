import React from "react";
import { View, Text, ScrollView, StyleSheet, Pressable } from "react-native";
import { useRoute, useNavigation } from "@react-navigation/native";
import type { RouteProp } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { RoutineStackParamList } from "../navigation/types";
import { mockHabits, mockTodos, mockDailyTodos } from "../mock";
import { colors } from "../ui/theme";

type Route = RouteProp<RoutineStackParamList, "DayDetails">;
type Nav = NativeStackNavigationProp<RoutineStackParamList, "DayDetails">;

/** Day Details screen – habits, todos, daily todos for a given day. */
export function DayDetailsScreen() {
	const { params } = useRoute<Route>();
	const navigation = useNavigation<Nav>();
	const date = params.date;
	const habitsDue = mockHabits.filter((h) => h.is_active);
	const todosDue = mockTodos.filter((t) => t.is_active && t.due_date === date);
	const dailyTodos = mockDailyTodos.filter((d) => d.scheduled_date === date);

	return (
		<View style={styles.root}>
			<ScrollView contentContainerStyle={styles.scroll}>
				<Pressable onPress={() => navigation.goBack()} style={styles.backRow}>
					<Text style={styles.backText}>← Back</Text>
				</Pressable>
				<Text style={styles.h1}>Day details</Text>
				<Text style={styles.date}>{date}</Text>

				<Text style={styles.sectionTitle}>Habits</Text>
				{habitsDue.length === 0 ? (
					<Text style={styles.muted}>No habits due today.</Text>
				) : (
					habitsDue.map((h) => (
						<View key={h.habit_id} style={styles.card}>
							<Text style={styles.cardTitle}>{h.habit_name}</Text>
							<Text style={styles.cardMeta}>
								{h.xp_per_completion} XP • Streak {h.current_streak}
							</Text>
						</View>
					))
				)}

				<Text style={styles.sectionTitle}>To Do</Text>
				{todosDue.length === 0 ? (
					<Text style={styles.muted}>No todos due this day.</Text>
				) : (
					todosDue.map((t) => (
						<View key={t.todo_id} style={styles.card}>
							<Text
								style={[
									styles.cardTitle,
									t.is_completed && styles.cardTitleDone,
								]}>
								{t.task_name}
							</Text>
							<Text style={styles.cardMeta}>
								{t.xp} XP • Due {t.due_date}
							</Text>
						</View>
					))
				)}

				<Text style={styles.sectionTitle}>Daily todos</Text>
				{dailyTodos.length === 0 ? (
					<Text style={styles.muted}>No daily tasks for this day.</Text>
				) : (
					dailyTodos.map((d) => (
						<View key={d.daily_todo_id} style={styles.card}>
							<Text
								style={[
									styles.cardTitle,
									d.is_completed && styles.cardTitleDone,
								]}>
								{d.task_name}
							</Text>
							<Text style={styles.cardMeta}>{d.xp} XP</Text>
						</View>
					))
				)}
			</ScrollView>
		</View>
	);
}

const styles = StyleSheet.create({
	root: { flex: 1, backgroundColor: colors.bg },
	scroll: { padding: 16, paddingBottom: 40 },
	backRow: { marginBottom: 8 },
	backText: { color: colors.muted, fontWeight: "700" },
	h1: { color: colors.text, fontSize: 24, fontWeight: "900" },
	date: { color: colors.muted, marginTop: 4, marginBottom: 20 },
	sectionTitle: {
		color: colors.text,
		fontSize: 16,
		fontWeight: "800",
		marginTop: 16,
		marginBottom: 8,
	},
	muted: { color: colors.muted, marginBottom: 8 },
	card: {
		backgroundColor: colors.card,
		borderRadius: 12,
		borderWidth: StyleSheet.hairlineWidth,
		borderColor: colors.border,
		padding: 12,
		marginBottom: 8,
	},
	cardTitle: { color: colors.text, fontWeight: "700" },
	cardTitleDone: { textDecorationLine: "line-through", color: colors.muted },
	cardMeta: { color: colors.muted, fontSize: 12, marginTop: 4 },
});
