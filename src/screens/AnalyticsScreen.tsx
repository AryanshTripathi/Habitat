import React, { useMemo, useState } from "react";
import {
	View,
	Text,
	ScrollView,
	TextInput,
	StyleSheet,
	Pressable,
} from "react-native";
import { mockHabits, mockHabitCompletions, mockDailyTodos } from "../mock";
import { colors } from "../ui/theme";

const DAYS_IN_MONTH = 28;
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** Overall calendar: green = all done, red = none, blue = habits only, yellow = partial, empty = no tasks. */
function OverallCalendar() {
	const days = useMemo(() => {
		const map = new Map<
			string,
			{
				habitsDone: number;
				habitsTotal: number;
				dailyDone: number;
				dailyTotal: number;
			}
		>();
		for (let d = 1; d <= 28; d++) {
			const date = `2025-01-${String(d).padStart(2, "0")}`;
			map.set(date, {
				habitsDone: 0,
				habitsTotal: mockHabits.length,
				dailyDone: 0,
				dailyTotal: 0,
			});
		}
		mockDailyTodos.forEach((dt) => {
			const cur = map.get(dt.scheduled_date);
			if (cur) {
				cur.dailyTotal += 1;
				if (dt.is_completed) cur.dailyDone += 1;
			}
		});
		mockHabitCompletions.forEach((c) => {
			const cur = map.get(c.completion_date);
			if (cur) cur.habitsDone += 1;
		});
		return map;
	}, []);

	const cells: Array<{
		date: string;
		status: "green" | "red" | "blue" | "yellow" | "empty";
	}> = [];
	for (let d = 1; d <= 28; d++) {
		const date = `2025-01-${String(d).padStart(2, "0")}`;
		const cur = days.get(date);
		if (!cur || (cur.habitsTotal === 0 && cur.dailyTotal === 0)) {
			cells.push({ date, status: "empty" });
			continue;
		}
		const totalTasks = cur.habitsTotal + cur.dailyTotal;
		const totalDone = cur.habitsDone + cur.dailyDone;
		if (totalDone >= totalTasks) cells.push({ date, status: "green" });
		else if (totalDone === 0) cells.push({ date, status: "red" });
		else if (
			cur.habitsDone === cur.habitsTotal &&
			cur.dailyDone < cur.dailyTotal
		)
			cells.push({ date, status: "blue" });
		else cells.push({ date, status: "yellow" });
	}

	const colorMap = {
		green: colors.analytics.all,
		red: colors.analytics.none,
		blue: colors.analytics.habitsOnly,
		yellow: colors.analytics.partial,
		empty: colors.analytics.empty,
	};

	return (
		<View style={calStyles.section}>
			<Text style={calStyles.sectionTitle}>Overall completion calendar</Text>
			<View style={calStyles.legend}>
				<Text style={calStyles.legendText}>
					Green: all • Red: none • Blue: habits only • Yellow: partial
				</Text>
			</View>
			<View style={calStyles.grid}>
				{cells.map((cell) => (
					<View
						key={cell.date}
						style={[
							calStyles.cell,
							cell.status !== "empty" && {
								backgroundColor: colorMap[cell.status],
								borderWidth: 0,
							},
						]}
					/>
				))}
			</View>
		</View>
	);
}

const calStyles = StyleSheet.create({
	section: { marginBottom: 24 },
	sectionTitle: {
		color: colors.text,
		fontSize: 16,
		fontWeight: "800",
		marginBottom: 8,
	},
	legend: { marginBottom: 8 },
	legendText: { color: colors.muted, fontSize: 11 },
	grid: { flexDirection: "row", flexWrap: "wrap", gap: 4 },
	cell: {
		width: 20,
		height: 20,
		borderRadius: 4,
		borderWidth: StyleSheet.hairlineWidth,
		borderColor: colors.border,
	},
});

/** Weekly report: 7 checkboxes per habit, color by completion. Week = Mon–Sun. */
function WeeklyReport() {
	const [selectedWeekStart, setSelectedWeekStart] = useState("2025-01-20"); // Monday
	const weekDays = useMemo(() => {
		const start = new Date(selectedWeekStart);
		return Array.from({ length: 7 }, (_, i) => {
			const d = new Date(start);
			d.setDate(d.getDate() + i);
			return d.toISOString().slice(0, 10);
		});
	}, [selectedWeekStart]);

	return (
		<View style={wrStyles.section}>
			<Text style={wrStyles.sectionTitle}>Weekly report</Text>
			<Text style={wrStyles.hint}>
				Week starts Monday. Select a week to view.
			</Text>
			<View style={wrStyles.weekRow}>
				{WEEKDAYS.map((day, i) => (
					<Text key={day} style={wrStyles.weekDay}>
						{day}
					</Text>
				))}
			</View>
			{mockHabits
				.filter((h) => h.is_active)
				.map((habit) => {
					const completed = new Set(
						mockHabitCompletions
							.filter((c) => c.habit_id === habit.habit_id && c.was_scheduled)
							.map((c) => c.completion_date),
					);
					const boxes = weekDays.map((date) => completed.has(date));
					const rate = boxes.filter(Boolean).length / 7;
					const tinge = rate >= 0.9 ? "green" : rate <= 0.4 ? "red" : "neutral";
					return (
						<View
							key={habit.habit_id}
							style={[
								wrStyles.habitRow,
								tinge === "green" && wrStyles.habitRowGreen,
								tinge === "red" && wrStyles.habitRowRed,
							]}>
							<Text style={wrStyles.habitName} numberOfLines={1}>
								{habit.habit_name}
							</Text>
							<View style={wrStyles.boxes}>
								{boxes.map((done, i) => (
									<View
										key={i}
										style={[
											wrStyles.box,
											done ? wrStyles.boxDone : wrStyles.boxMissed,
										]}
									/>
								))}
							</View>
						</View>
					);
				})}
			<View style={wrStyles.dailySection}>
				<Text style={wrStyles.dailyTitle}>Daily tasks (7 days)</Text>
				<View style={wrStyles.dailyBoxes}>
					{weekDays.map((_, i) => (
						<View key={i} style={[wrStyles.box, wrStyles.boxYellow]} />
					))}
				</View>
				<Text style={wrStyles.dailyHint}>Tap a day to see tasks</Text>
			</View>
		</View>
	);
}

const wrStyles = StyleSheet.create({
	section: { marginBottom: 24 },
	sectionTitle: {
		color: colors.text,
		fontSize: 16,
		fontWeight: "800",
		marginBottom: 8,
	},
	hint: { color: colors.muted, fontSize: 12, marginBottom: 12 },
	weekRow: { flexDirection: "row", marginBottom: 8, gap: 4 },
	weekDay: {
		flex: 1,
		color: colors.muted,
		fontSize: 10,
		fontWeight: "700",
		textAlign: "center",
	},
	habitRow: {
		flexDirection: "row",
		alignItems: "center",
		backgroundColor: colors.card,
		borderRadius: 10,
		borderWidth: StyleSheet.hairlineWidth,
		borderColor: colors.border,
		padding: 10,
		marginBottom: 8,
		gap: 8,
	},
	habitRowGreen: {
		borderColor: "rgba(61,220,151,0.4)",
		backgroundColor: "rgba(61,220,151,0.08)",
	},
	habitRowRed: {
		borderColor: "rgba(226,75,59,0.4)",
		backgroundColor: "rgba(226,75,59,0.08)",
	},
	habitName: { flex: 1, color: colors.text, fontWeight: "700", fontSize: 14 },
	boxes: { flexDirection: "row", gap: 4 },
	box: {
		width: 24,
		height: 24,
		borderRadius: 4,
		borderWidth: 1,
		borderColor: colors.border,
	},
	boxDone: { backgroundColor: colors.success, borderColor: colors.success },
	boxMissed: {
		backgroundColor: colors.danger,
		borderColor: colors.danger,
		opacity: 0.6,
	},
	boxYellow: {
		backgroundColor: colors.warning,
		borderColor: colors.warning,
		opacity: 0.6,
	},
	dailySection: { marginTop: 16 },
	dailyTitle: { color: colors.text, fontWeight: "800", marginBottom: 8 },
	dailyBoxes: { flexDirection: "row", gap: 4, marginBottom: 4 },
	dailyHint: { color: colors.muted, fontSize: 11 },
});

/** Monthly report: 28 cells per habit. */
function MonthlyReport() {
	const days28 = Array.from(
		{ length: 28 },
		(_, i) => `2025-01-${String(i + 1).padStart(2, "0")}`,
	);
	return (
		<View style={mrStyles.section}>
			<Text style={mrStyles.sectionTitle}>Monthly report (28 days)</Text>
			{mockHabits
				.filter((h) => h.is_active)
				.slice(0, 2)
				.map((habit) => {
					const completed = new Set(
						mockHabitCompletions
							.filter((c) => c.habit_id === habit.habit_id)
							.map((c) => c.completion_date),
					);
					return (
						<View key={habit.habit_id} style={mrStyles.habitRow}>
							<Text style={mrStyles.habitName} numberOfLines={1}>
								{habit.habit_name}
							</Text>
							<View style={mrStyles.grid}>
								{days28.map((date) => (
									<View
										key={date}
										style={[
											mrStyles.cell,
											completed.has(date)
												? mrStyles.cellDone
												: mrStyles.cellMissed,
										]}
									/>
								))}
							</View>
						</View>
					);
				})}
		</View>
	);
}

const mrStyles = StyleSheet.create({
	section: { marginBottom: 24 },
	sectionTitle: {
		color: colors.text,
		fontSize: 16,
		fontWeight: "800",
		marginBottom: 12,
	},
	habitRow: { marginBottom: 16 },
	habitName: { color: colors.text, fontWeight: "700", marginBottom: 6 },
	grid: { flexDirection: "row", flexWrap: "wrap", gap: 2 },
	cell: {
		width: 14,
		height: 14,
		borderRadius: 2,
		borderWidth: StyleSheet.hairlineWidth,
		borderColor: colors.border,
	},
	cellDone: { backgroundColor: colors.success, borderColor: colors.success },
	cellMissed: { backgroundColor: colors.card2 },
});

export function AnalyticsScreen() {
	const [weeklyReflection, setWeeklyReflection] = useState("");
	const [monthlyReflection, setMonthlyReflection] = useState("");

	return (
		<View style={styles.root}>
			<ScrollView contentContainerStyle={styles.scroll}>
				<Text style={styles.h1}>Analytics</Text>
				<Text style={styles.sub}>Phase 1.5 • Completion & reflections</Text>

				<OverallCalendar />

				<WeeklyReport />

				<Text style={styles.sectionTitle}>Weekly reflection</Text>
				<TextInput
					value={weeklyReflection}
					onChangeText={setWeeklyReflection}
					placeholder="Write your learnings for this week…"
					placeholderTextColor={colors.muted}
					style={styles.textArea}
					multiline
					numberOfLines={4}
				/>

				<MonthlyReport />

				<Text style={styles.sectionTitle}>Monthly reflection</Text>
				<TextInput
					value={monthlyReflection}
					onChangeText={setMonthlyReflection}
					placeholder="Write your learnings for the past 4 weeks…"
					placeholderTextColor={colors.muted}
					style={styles.textArea}
					multiline
					numberOfLines={4}
				/>
			</ScrollView>
		</View>
	);
}

const styles = StyleSheet.create({
	root: { flex: 1, backgroundColor: colors.bg },
	scroll: { padding: 16, paddingBottom: 100 },
	h1: { color: colors.text, fontSize: 28, fontWeight: "900" },
	sub: { color: colors.muted, marginTop: 4, marginBottom: 24 },
	sectionTitle: {
		color: colors.text,
		fontSize: 16,
		fontWeight: "800",
		marginBottom: 8,
	},
	textArea: {
		backgroundColor: colors.card,
		borderWidth: StyleSheet.hairlineWidth,
		borderColor: colors.border,
		borderRadius: 12,
		padding: 12,
		color: colors.text,
		minHeight: 100,
		textAlignVertical: "top",
		marginBottom: 24,
	},
});
