import React, { useState, useMemo, useEffect } from "react";
import {
	View,
	Text,
	TextInput,
	TouchableOpacity,
	ScrollView,
	StyleSheet,
	Alert,
	Platform,
} from "react-native";
import DateTimePicker, {
	DateTimePickerEvent,
} from "@react-native-community/datetimepicker";
import {
	format,
	isSameDay,
	startOfMonth,
	endOfMonth,
	eachDayOfInterval,
	getDay,
	isAfter,
	isBefore,
	parseISO,
} from "date-fns";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { HabitsStackParamList } from "../navigation/types";
import type {
	CreateHabitInput,
	UpdateHabitInput,
	Weekday,
	FrequencyType,
} from "../types/schema";
import {
	createHabit,
	updateHabit,
	deleteHabit,
	getAllHabits,
	getTimeframesForHabit,
	getCompletionsForHabit,
} from "../db/habitRepository";
import { daysBetween } from "../core/dates";
import { useAuth } from "../contexts/AuthContext";
import {
	timeToMinutes,
	getSlotsForCurrentHabit,
	checkHabitTimeframeOverlap,
} from "../utils/timeframeOverlap";

type Props = NativeStackScreenProps<HabitsStackParamList, "Habit">;

const WEEKDAYS = [
	{ value: 0, label: "S", fullLabel: "Sunday" },
	{ value: 1, label: "M", fullLabel: "Monday" },
	{ value: 2, label: "T", fullLabel: "Tuesday" },
	{ value: 3, label: "W", fullLabel: "Wednesday" },
	{ value: 4, label: "T", fullLabel: "Thursday" },
	{ value: 5, label: "F", fullLabel: "Friday" },
	{ value: 6, label: "S", fullLabel: "Saturday" },
];

const FREQUENCY_OPTIONS = [
	{ value: "daily", label: "Daily" },
	{ value: "weekly", label: "Weekly" },
	{ value: "monthly", label: "Monthly" },
	{ value: "custom", label: "Custom" },
];

// Helper to map weekday string to number (0=Sun, 1=Mon, etc)
const mapDayToNumber = (day: string): number => {
	const map: Record<string, number> = {
		Sun: 0,
		Mon: 1,
		Tue: 2,
		Wed: 3,
		Thu: 4,
		Fri: 5,
		Sat: 6,
	};
	return map[day] ?? 0;
};

const mapNumberToDay = (day: number): string => {
	if (day < 0 || day > 6) {
		// Handling Needed
		console.error("Invalid day number, returning Sunday by default:", day);
		return "Sun";
	}
	const map: Record<number, string> = {
		0: "Sun",
		1: "Mon",
		2: "Tue",
		3: "Wed",
		4: "Thu",
		5: "Fri",
		6: "Sat",
	};
	return map[day];
};

// Helper to check if habit was supposed to be done on a specific date
const wasSupposedToBeDone = (
	date: Date,
	startDate: Date,
	frequency: FrequencyType,
	customWeekdays: number[],
): boolean => {
	if (isBefore(date, startDate)) return false;

	const dayOfWeek = getDay(date);

	switch (frequency) {
		case "daily":
			return true;
		case "weekly":
			return dayOfWeek === getDay(startDate);
		case "monthly":
			return daysBetween(date, startDate) % 28 === 0;
		case "custom":
			return customWeekdays.includes(dayOfWeek);
		default:
			return false;
	}
};

export const HabitDetailScreen = ({ route, navigation }: Props) => {
	const { habit, isNew = false } = route.params;
	const isEditing = !isNew && habit !== undefined;
	const { appUser } = useAuth();
	const insets = useSafeAreaInsets();

	// Fetch completions from Supabase — only for existing habits
	const [completedDates, setCompletedDates] = useState<Date[]>([]);
	useEffect(() => {
		if (!habit) return;
		getCompletionsForHabit(habit.habit_id)
			.then((completions) =>
				setCompletedDates(completions.map((c) => parseISO(c.completion_date)))
			)
			.catch((err) => console.error("Failed to load completions:", err));
	}, [habit?.habit_id]);

	// Parse initial state from habit props (only for existing habits)
	const initialStartDate = useMemo(() => {
		if (isEditing && habit) {
			return parseISO(habit.start_date);
		}
		return new Date();
	}, [isEditing, habit]);

	const initialCustomWeekdays = useMemo(() => {
		if (isEditing && habit && habit.custom_days) {
			try {
				const days: string[] = JSON.parse(habit.custom_days);
				return days.map(mapDayToNumber);
			} catch (e) {
				return [];
			}
		}
		return [];
	}, [isEditing, habit?.custom_days]);

	// Form state - initialize with empty values for new habits
	const [name, setName] = useState(isEditing && habit ? habit.habit_name : "");
	const [startDate, setStartDate] = useState<Date>(initialStartDate);
	const [showDatePicker, setShowDatePicker] = useState(false);
	const [frequency, setFrequency] = useState<FrequencyType>(
		isEditing && habit ? (habit.frequency_type as FrequencyType) : "daily",
	);
	const [customWeekdays, setCustomWeekdays] = useState<number[]>(
		initialCustomWeekdays,
	);
	const [currentStreak, setCurrentStreak] = useState(
		isEditing && habit ? habit.current_streak.toString() : "0",
	);
	const [maxStreak, setMaxStreak] = useState(
		isEditing && habit ? habit.max_streak.toString() : "0",
	);
	const [xpPerCompletion, setXpPerCompletion] = useState(
		isEditing && habit ? habit.xp_per_completion.toString() : "10",
	);
	const [timeframeStart, setTimeframeStart] = useState(
		isEditing && habit ? habit.base_timeframe_start || "" : "",
	);
	const [timeframeEnd, setTimeframeEnd] = useState(
		isEditing && habit ? habit.base_timeframe_end || "" : "",
	);
	const [color, setColor] = useState(
		isEditing && habit ? habit.color || "#3B82F6" : "#3B82F6",
	);
	const [tags, setTags] = useState<string[]>(
		isEditing && habit ? habit.tags : [],
	);
	const [showTagPicker, setShowTagPicker] = useState(false);
	const [customTag, setCustomTag] = useState("");

	// Available tags for multiselect
	const availableTags = [
		"intelligence",
		"fitness",
		"health",
		"mental health",
		"wellness",
		"productivity",
		"creativity",
		"social",
		"learning",
		"finance",
		"spirituality",
	];

	const addCustomTag = () => {
		const trimmedTag = customTag.trim();
		if (trimmedTag && !tags.includes(trimmedTag)) {
			setTags([...tags, trimmedTag]);
			setCustomTag("");
		}
	};

	const [displayMonth, setDisplayMonth] = useState<Date>(new Date());
	const [showFrequencyPicker, setShowFrequencyPicker] = useState(false);
	const [showDayPicker, setShowDayPicker] = useState(false);

	// Weekdays for selection
	const weekdays = [
		{ value: 0, label: "Sunday" },
		{ value: 1, label: "Monday" },
		{ value: 2, label: "Tuesday" },
		{ value: 3, label: "Wednesday" },
		{ value: 4, label: "Thursday" },
		{ value: 5, label: "Friday" },
		{ value: 6, label: "Saturday" },
	];

	// Get selected day for weekly/monthly frequency
	const selectedDay = useMemo(() => {
		if (frequency === "weekly" || frequency === "monthly") {
			const habitRepeatDay: Weekday = JSON.parse(habit?.custom_days || "[]")[0];
			return {
				value: mapDayToNumber(habitRepeatDay),
				label: weekdays.find(
					(day) => day.value === mapDayToNumber(habitRepeatDay),
				)?.label,
			};
		}
		return null;
	}, [frequency, startDate]);

	// Calculate weeks since start
	const weeksSinceStart = useMemo(() => {
		const diffTime = new Date().getTime() - startDate.getTime();
		return Math.floor(diffTime / (1000 * 60 * 60 * 24 * 7));
	}, [startDate]);

	const hasEnoughDataForGraph = weeksSinceStart >= 4;

	// Generate calendar days for the current display month
	const calendarDays = useMemo(() => {
		const monthStart = startOfMonth(displayMonth);
		const monthEnd = endOfMonth(displayMonth);
		return eachDayOfInterval({ start: monthStart, end: monthEnd });
	}, [displayMonth]);

	// Get day status for calendar coloring
	const getDayStatus = (
		date: Date,
	): "completed" | "missed" | "bonus" | "empty" => {
		const wasCompleted = completedDates.some((d) => isSameDay(d, date));
		const wasRequired = wasSupposedToBeDone(
			date,
			startDate,
			frequency,
			customWeekdays,
		);

		if (isAfter(date, new Date())) return "empty";

		if (wasRequired && wasCompleted) return "completed";
		if (wasRequired && !wasCompleted) return "missed";
		if (!wasRequired && wasCompleted) return "bonus";
		return "empty";
	};

	const toggleWeekday = (day: number) => {
		setCustomWeekdays((prev) =>
			prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day],
		);
	};

	const toggleTag = (tag: string) => {
		setTags((prev) =>
			prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag],
		);
	};

	const selectDay = (dayValue: number) => {
		const currentStart = new Date(startDate);
		const currentDayOfWeek = currentStart.getDay();
		const dayDifference = dayValue - currentDayOfWeek;

		// Calculate new date with selected day of week
		const newDate = new Date(
			currentStart.getTime() + dayDifference * 24 * 60 * 60 * 1000,
		);
		setStartDate(newDate);
		setCustomWeekdays([dayValue]);
		setShowDayPicker(false);
	};

	const onDateChange = (event: DateTimePickerEvent, selectedDate?: Date) => {
		setShowDatePicker(false);
		if (selectedDate) {
			setStartDate(selectedDate);
		}
	};

	const handleSave = async () => {
		// Timeframe Validation
		const timeFormatRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;

		if (timeframeStart && !timeFormatRegex.test(timeframeStart)) {
			Alert.alert(
				"Error",
				"Start timeframe must be in HH:MM format (24-hour clock)",
			);
			return;
		}

		if (timeframeEnd && !timeFormatRegex.test(timeframeEnd)) {
			Alert.alert(
				"Error",
				"End timeframe must be in HH:MM format (24-hour clock)",
			);
			return;
		}

		if (
			(timeframeStart && !timeframeEnd) ||
			(!timeframeStart && timeframeEnd)
		) {
			Alert.alert(
				"Error",
				"Both start and end timeframes must be provided if one is used",
			);
			return;
		}

		if (timeframeStart.trim() && timeframeEnd.trim()) {
			const startMins = timeToMinutes(timeframeStart);
			const endMins = timeToMinutes(timeframeEnd);
			if (startMins > endMins) {
				Alert.alert("Error", "Start time must be before or equal to end time.");
				return;
			}
		}

		// Check for overlap with existing habits when timeframe is set
		if (timeframeStart.trim() && timeframeEnd.trim()) {
			const currentSlots = getSlotsForCurrentHabit(
				frequency,
				startDate,
				customWeekdays,
				timeframeStart,
				timeframeEnd,
			);
			if (currentSlots.length > 0) {
				try {
					const userId = appUser?.user_id ?? "";
					const allHabits = await getAllHabits(userId);
					const otherHabitsWithTimeframes = await Promise.all(
						allHabits.map(async (h) => ({
							habit: h,
							weekdayTimeframes: await getTimeframesForHabit(h.habit_id),
						})),
					);
					const overlapResult = checkHabitTimeframeOverlap(
						currentSlots,
						otherHabitsWithTimeframes,
						isEditing ? habit?.habit_id : undefined,
					);
					if (overlapResult.overlaps) {
						Alert.alert(
							"Timeframe conflict",
							`This timeframe overlaps with another habit: "${overlapResult.conflictingHabitName}". Please choose a different time window.`,
						);
						return;
					}
				} catch (e) {
					console.error("Overlap check failed:", e);
					// Proceed with save if overlap check fails (e.g. network)
				}
			}
		}

		if (isNew) {
			// Use createHabit from habitRepository
			try {
				const newHabitInput: CreateHabitInput = {
					user_id: appUser?.user_id ?? "",
					habit_name: name,
					start_date: format(startDate, "yyyy-MM-dd"),
					frequency_type: frequency,
					custom_days: customWeekdays.map(
						(day) => mapNumberToDay(day) as Weekday,
					),
					xp_per_completion: parseInt(xpPerCompletion) || 10,
					base_timeframe_start: timeframeStart,
					base_timeframe_end: timeframeEnd,
					color,
					tags,
					weekday_timeframes: [], // TODO: Add timeframe logic if needed
				};

				const createdHabit = await createHabit(newHabitInput);
				console.log("Habit created successfully:", createdHabit);

				navigation.navigate("HabitsList");
			} catch (error) {
				console.error("Error creating habit:", error);
				Alert.alert("Error", "Failed to create habit");
			}
		} else {
			// Use updateHabit from habitRepository for existing habits
			try {
				const updateData: UpdateHabitInput = {
					habit_name: name,
					frequency_type: frequency,
					custom_days: customWeekdays.map(
						(day) => mapNumberToDay(day) as Weekday,
					),
					xp_per_completion: parseInt(xpPerCompletion) || 10,
					base_timeframe_start: timeframeStart,
					base_timeframe_end: timeframeEnd,
					color,
					tags,
					weekday_timeframes: [], // TODO: Add timeframe logic if needed
				};

				const updatedHabit = await updateHabit(habit!.habit_id, updateData);
				if (updatedHabit) {
					console.log("Habit updated successfully:", updatedHabit);
					navigation.navigate("HabitsList");
				} else {
					throw new Error("Failed to update habit");
				}
			} catch (error) {
				console.error("Error updating habit:", error);
				Alert.alert("Error", "Failed to save changes");
			}
		}
	};

	const handleDelete = () => {
		Alert.alert("Delete Habit", "Are you sure you want to delete this habit?", [
			{ text: "Cancel", style: "cancel" },
			{
				text: "Delete",
				style: "destructive",
				onPress: async () => {
					try {
						if (!habit) {
							throw new Error("No habit to delete");
						}

						const success = await deleteHabit(habit.habit_id);
						if (success) {
							console.log("Habit deleted successfully:", habit.habit_id);
							navigation.navigate("HabitsList");
						} else {
							throw new Error("Failed to delete habit");
						}
					} catch (error) {
						console.error("Error deleting habit:", error);
						Alert.alert("Error", "Failed to delete habit");
					}
				},
			},
		]);
	};

	return (
		<ScrollView style={styles.container} contentContainerStyle={styles.content}>
			{/* Header */}
			<View style={[styles.header, { paddingTop: insets.top + 16 }]}>
				<Text style={styles.headerTitle}>
					{isNew ? "Add New Habit" : "Habit Details"}
				</Text>
				<Text style={styles.headerSubtitle}>
					{isNew ? "Create a new habit to track" : "Edit and track your habit"}
				</Text>
			</View>

			{/* Main Form Card */}
			<View style={styles.card}>
				{/* Habit Name */}
				<View style={styles.section}>
					<Text style={styles.label}>Habit Name</Text>
					<TextInput
						value={name}
						editable={isNew}
						onChangeText={setName}
						style={[styles.input, !isNew && styles.readOnlyInput]}
						placeholder="Enter habit name"
						placeholderTextColor="#9CA3AF"
					/>
				</View>

				{/* Start Date */}
				<View style={styles.section}>
					<Text style={styles.label}>Start Date</Text>
					<TouchableOpacity
						style={[styles.dateDisplay, !isNew && styles.readOnlyInput]}
						onPress={() => isNew && setShowDatePicker(true)}
						disabled={!isNew}>
						<Text style={styles.dateText}>📅 {format(startDate, "PPP")}</Text>
					</TouchableOpacity>
				</View>

				{showDatePicker && (
					<DateTimePicker
						value={startDate}
						mode="date"
						display={Platform.OS === "ios" ? "spinner" : "default"}
						onChange={onDateChange}
					/>
				)}

				{/* Frequency */}
				<View style={styles.section}>
					<Text style={styles.label}>Frequency</Text>
					<TouchableOpacity
						style={[styles.picker, !isNew && styles.readOnlyInput]}
						onPress={() => setShowFrequencyPicker(!showFrequencyPicker)}
						disabled={false}>
						<Text style={styles.pickerText}>
							{FREQUENCY_OPTIONS.find((o) => o.value === frequency)?.label}
						</Text>
						<Text style={styles.pickerArrow}>▼</Text>
					</TouchableOpacity>

					{showFrequencyPicker && (
						<View style={styles.pickerOptions}>
							{FREQUENCY_OPTIONS.map((opt) => (
								<TouchableOpacity
									key={opt.value}
									style={styles.pickerOption}
									onPress={() => {
										setFrequency(opt.value as FrequencyType);
										setCustomWeekdays([0, 1, 2, 3, 4, 5, 6]);
										setShowFrequencyPicker(false);
									}}>
									<Text
										style={[
											styles.pickerOptionText,
											frequency === opt.value && styles.pickerOptionTextActive,
										]}>
										{opt.label}
									</Text>
								</TouchableOpacity>
							))}
						</View>
					)}

					{/* Day selector for weekly/monthly */}
					{(frequency === "weekly" || frequency === "monthly") && (
						<View style={styles.section}>
							<Text style={styles.label}>
								Day of {frequency === "weekly" ? "Week" : "Month"}
							</Text>
							<TouchableOpacity
								style={[styles.picker, !isNew && styles.readOnlyInput]}
								onPress={() => setShowDayPicker(!showDayPicker)}
								disabled={false}>
								<Text style={styles.pickerText}>
									{selectedDay?.label || "Select day..."}
								</Text>
								<Text style={styles.pickerArrow}>▼</Text>
							</TouchableOpacity>

							{showDayPicker && (
								<View style={styles.pickerOptions}>
									{weekdays.map((day) => (
										<TouchableOpacity
											key={day.value}
											style={[
												styles.pickerOption,
												selectedDay?.value === day.value &&
													styles.pickerOptionSelected,
											]}
											onPress={() => selectDay(day.value)}>
											<Text
												style={[
													styles.pickerOptionText,
													selectedDay?.value === day.value &&
														styles.pickerOptionTextSelected,
												]}>
												{selectedDay?.value === day.value ? "✓ " : ""}
												{day.label}
											</Text>
										</TouchableOpacity>
									))}
								</View>
							)}
						</View>
					)}

					{/* Custom weekday selector */}
					{frequency === "custom" && (
						<View style={styles.weekdaySelector}>
							{WEEKDAYS.map((day) => (
								<TouchableOpacity
									key={day.value}
									onPress={() => toggleWeekday(day.value)}
									style={[
										styles.weekdayButton,
										customWeekdays.includes(day.value) &&
											styles.weekdayButtonActive,
									]}>
									<Text
										style={[
											styles.weekdayButtonText,
											customWeekdays.includes(day.value) &&
												styles.weekdayButtonTextActive,
										]}>
										{day.label}
									</Text>
								</TouchableOpacity>
							))}
						</View>
					)}
				</View>

				{/* Streak Stats */}
				<View style={styles.row}>
					<View style={styles.halfWidth}>
						<Text style={styles.label}>🔥 Current Streak</Text>
						<TextInput
							value={currentStreak}
							editable={false}
							style={[styles.input, styles.readOnlyInput]}
							keyboardType="number-pad"
						/>
					</View>
					<View style={styles.halfWidth}>
						<Text style={styles.label}>🏆 Max Streak</Text>
						<TextInput
							value={maxStreak}
							editable={false}
							style={[styles.input, styles.readOnlyInput]}
							keyboardType="number-pad"
						/>
					</View>
				</View>

				{/* XP Section */}
				<View style={styles.row}>
					<View style={styles.halfWidth}>
						<Text style={styles.label}>⭐ Total XP Earned</Text>
						<View style={styles.xpDisplay}>
							<Text style={styles.xpValue}>
								{isEditing && habit
									? habit.total_xp_earned.toLocaleString()
									: "0"}
							</Text>
							<Text style={styles.xpLabel}> XP</Text>
						</View>
					</View>
					<View style={styles.halfWidth}>
						<Text style={styles.label}>XP per Completion</Text>
						<TextInput
							value={xpPerCompletion}
							editable={isNew}
							onChangeText={setXpPerCompletion}
							style={[styles.input, !isNew && styles.readOnlyInput]}
							keyboardType="number-pad"
						/>
					</View>
				</View>

				{/* Timeframe */}
				<View style={styles.section}>
					<Text style={styles.label}>⏰ Execution Timeframe</Text>
					<View style={styles.row}>
						<View style={styles.halfWidth}>
							<Text style={styles.timeLabel}>Start</Text>
							<TextInput
								value={timeframeStart}
								editable={true}
								onChangeText={setTimeframeStart}
								style={[styles.input, !isNew && styles.readOnlyInput]}
								placeholder="HH:MM"
								placeholderTextColor="#9CA3AF"
							/>
						</View>
						<View style={styles.halfWidth}>
							<Text style={styles.timeLabel}>End</Text>
							<TextInput
								value={timeframeEnd}
								editable={true}
								onChangeText={setTimeframeEnd}
								style={[styles.input, !isNew && styles.readOnlyInput]}
								placeholder="HH:MM"
								placeholderTextColor="#9CA3AF"
							/>
						</View>
					</View>
				</View>

				{/* Color and Tags */}
				<View style={styles.section}>
					<Text style={styles.label}>🎨 Color</Text>
					<View style={styles.colorPicker}>
						{[
							"#3B82F6",
							"#10B981",
							"#F59E0B",
							"#EF4444",
							"#8B5CF6",
							"#EC4899",
							"#06B6D4",
							"#84CC16",
						].map((c) => (
							<TouchableOpacity
								key={c}
								style={[
									styles.colorOption,
									{ backgroundColor: c },
									color === c && styles.colorOptionSelected,
								]}
								onPress={() => setColor(c)}
							/>
						))}
					</View>
				</View>

				<View style={styles.section}>
					<Text style={styles.label}>🏷️ Tags</Text>

					{/* Selected tags display */}
					<TouchableOpacity
						style={[styles.input, !isNew && styles.readOnlyInput]}
						onPress={() => setShowTagPicker(!showTagPicker)}
						disabled={false}>
						<Text style={styles.pickerText}>
							{tags.length > 0 ? tags.join(", ") : "Select tags..."}
						</Text>
						<Text style={styles.pickerArrow}>▼</Text>
					</TouchableOpacity>

					{showTagPicker && (
						<View style={styles.pickerOptions}>
							{/* Available tags */}
							{availableTags.map((tag) => (
								<TouchableOpacity
									key={tag}
									style={[
										styles.pickerOption,
										tags.includes(tag) && styles.pickerOptionSelected,
									]}
									onPress={() => {
										toggleTag(tag);
									}}>
									<Text
										style={[
											styles.pickerOptionText,
											tags.includes(tag) && styles.pickerOptionTextSelected,
										]}>
										{tags.includes(tag) ? "✓ " : ""}
										{tag}
									</Text>
								</TouchableOpacity>
							))}

							{/* Custom tag input */}
							<View style={styles.customTagSection}>
								<TextInput
									value={customTag}
									onChangeText={setCustomTag}
									style={styles.customTagInput}
									placeholder="Type custom tag..."
									placeholderTextColor="#9CA3AF"
									onSubmitEditing={addCustomTag}
								/>
								<TouchableOpacity
									style={styles.addTagButton}
									onPress={addCustomTag}
									disabled={!customTag.trim()}>
									<Text style={styles.addTagButtonText}>+ Add</Text>
								</TouchableOpacity>
							</View>
						</View>
					)}
				</View>

				{/* Action Buttons */}
				<View style={styles.buttonRow}>
					<TouchableOpacity
						style={styles.saveButton}
						onPress={handleSave}
						activeOpacity={0.8}>
						<Text style={styles.saveButtonText}>💾 Save Habit</Text>
					</TouchableOpacity>
					<TouchableOpacity
						style={styles.deleteButton}
						onPress={handleDelete}
						activeOpacity={0.8}>
						<Text style={styles.deleteButtonText}>🗑️</Text>
					</TouchableOpacity>
				</View>
			</View>

			{/* Completion Calendar - only show for existing habits */}
			{!isNew && (
				<View style={styles.card}>
					<Text style={styles.cardTitle}>📅 Completion Calendar</Text>

					{/* Month Navigation */}
					<View style={styles.monthNav}>
						<TouchableOpacity
							onPress={() =>
								setDisplayMonth(
									(prev) => new Date(prev.getFullYear(), prev.getMonth() - 1),
								)
							}
							style={styles.monthNavButton}>
							<Text style={styles.monthNavText}>←</Text>
						</TouchableOpacity>
						<Text style={styles.monthTitle}>
							{format(displayMonth, "MMMM yyyy")}
						</Text>
						<TouchableOpacity
							onPress={() =>
								setDisplayMonth(
									(prev) => new Date(prev.getFullYear(), prev.getMonth() + 1),
								)
							}
							style={styles.monthNavButton}>
							<Text style={styles.monthNavText}>→</Text>
						</TouchableOpacity>
					</View>

					{/* Weekday Headers */}
					<View style={styles.calendarHeader}>
						{["S", "M", "T", "W", "T", "F", "S"].map((day, i) => (
							<Text key={i} style={styles.calendarHeaderText}>
								{day}
							</Text>
						))}
					</View>

					{/* Calendar Grid */}
					<View style={styles.calendarGrid}>
						{/* Empty cells for days before month starts */}
						{Array.from({ length: getDay(startOfMonth(displayMonth)) }).map(
							(_, i) => (
								<View key={`empty-${i}`} style={styles.calendarDayCell} />
							),
						)}

						{calendarDays.map((day) => {
							const status = getDayStatus(day);
							return (
								<View key={day.toISOString()} style={styles.calendarDayCell}>
									<View
										style={[
											styles.calendarDayBubble,
											status === "completed" && styles.calendarDayCompleted,
											status === "missed" && styles.calendarDayMissed,
											status === "bonus" && styles.calendarDayBonus,
											status === "empty" && styles.calendarDayEmpty,
										]}>
										<Text
											style={[
												styles.calendarDayText,
												status !== "empty" && styles.calendarDayTextActive,
											]}>
											{format(day, "d")}
										</Text>
									</View>
								</View>
							);
						})}
					</View>

					{/* Legend */}
					<View style={styles.legend}>
						<View style={styles.legendItem}>
							<View style={[styles.legendBox, styles.legendCompleted]} />
							<Text style={styles.legendText}>Completed</Text>
						</View>
						<View style={styles.legendItem}>
							<View style={[styles.legendBox, styles.legendMissed]} />
							<Text style={styles.legendText}>Missed</Text>
						</View>
						<View style={styles.legendItem}>
							<View style={[styles.legendBox, styles.legendBonus]} />
							<Text style={styles.legendText}>Bonus</Text>
						</View>
					</View>
				</View>
			)}

			{/* Performance Section - only show for existing habits */}
			{!isNew && (
				<View style={styles.card}>
					<Text style={styles.cardTitle}>📈 Weekly Performance</Text>

					{!hasEnoughDataForGraph ? (
						<View style={styles.emptyState}>
							<Text style={styles.emptyStateIcon}>📅</Text>
							<Text style={styles.emptyStateText}>
								Graph will appear after 4 weeks of tracking
							</Text>
							<Text style={styles.emptyStateSubtext}>
								{4 - weeksSinceStart} week{4 - weeksSinceStart !== 1 ? "s" : ""}{" "}
								remaining
							</Text>
						</View>
					) : (
						<View style={styles.emptyState}>
							<Text style={styles.emptyStateText}>
								Chart visualization coming soon
							</Text>
							<Text style={styles.emptyStateSubtext}>
								Use a library like react-native-chart-kit or victory-native
							</Text>
						</View>
					)}
				</View>
			)}
		</ScrollView>
	);
};

const styles = StyleSheet.create({
	container: {
		flex: 1,
		backgroundColor: "#0F172A",
	},
	content: {
		padding: 16,
		paddingBottom: 32,
	},
	header: {
		alignItems: "center",
		paddingTop: 16,
		paddingBottom: 24,
	},
	headerTitle: {
		fontSize: 24,
		fontWeight: "bold",
		color: "#F9FAFB",
	},
	headerSubtitle: {
		fontSize: 14,
		color: "#9CA3AF",
		marginTop: 4,
	},
	card: {
		backgroundColor: "rgba(255, 255, 255, 0.1)",
		borderRadius: 16,
		padding: 20,
		marginBottom: 16,
		borderWidth: 1,
		borderColor: "rgba(255, 255, 255, 0.2)",
	},
	section: {
		marginBottom: 20,
	},
	label: {
		fontSize: 14,
		fontWeight: "600",
		color: "#F9FAFB",
		marginBottom: 8,
	},
	input: {
		backgroundColor: "rgba(255, 255, 255, 0.1)",
		borderWidth: 1,
		borderColor: "rgba(255, 255, 255, 0.2)",
		borderRadius: 8,
		padding: 12,
		color: "#F9FAFB",
		fontSize: 14,
		display: "flex",
		justifyContent: "space-between",
		alignItems: "center",
	},
	readOnlyInput: {
		opacity: 0.7,
		backgroundColor: "rgba(255, 255, 255, 0.05)",
	},
	dateDisplay: {
		backgroundColor: "rgba(255, 255, 255, 0.1)",
		borderWidth: 1,
		borderColor: "rgba(255, 255, 255, 0.2)",
		borderRadius: 8,
		padding: 12,
	},
	dateText: {
		color: "#F9FAFB",
		fontSize: 14,
	},
	picker: {
		backgroundColor: "rgba(255, 255, 255, 0.1)",
		borderWidth: 1,
		borderColor: "rgba(255, 255, 255, 0.2)",
		borderRadius: 8,
		padding: 12,
		flexDirection: "row",
		justifyContent: "space-between",
		alignItems: "center",
	},
	pickerText: {
		color: "#F9FAFB",
		fontSize: 14,
	},
	pickerArrow: {
		color: "#9CA3AF",
		fontSize: 12,
	},
	pickerOptions: {
		backgroundColor: "rgba(30, 41, 59, 0.98)",
		borderWidth: 1,
		borderColor: "rgba(255, 255, 255, 0.2)",
		borderRadius: 8,
		marginVertical: 8,
		overflow: "hidden",
	},
	pickerOption: {
		padding: 12,
		borderBottomWidth: 1,
		borderBottomColor: "rgba(255, 255, 255, 0.1)",
	},
	pickerOptionText: {
		color: "#9CA3AF",
		fontSize: 14,
	},
	pickerOptionTextActive: {
		color: "#6366F1",
		fontWeight: "600",
	},
	weekdaySelector: {
		flexDirection: "row",
		justifyContent: "center",
		gap: 8,
		marginTop: 12,
	},
	weekdayButton: {
		width: 36,
		height: 36,
		borderRadius: 10,
		backgroundColor: "rgba(255, 255, 255, 0.1)",
		borderWidth: 1,
		borderColor: "rgba(255, 255, 255, 0.2)",
		alignItems: "center",
		justifyContent: "center",
	},
	weekdayButtonActive: {
		backgroundColor: "#6366F1",
		borderColor: "#6366F1",
	},
	weekdayButtonText: {
		color: "#9CA3AF",
		fontSize: 14,
		fontWeight: "600",
	},
	weekdayButtonTextActive: {
		color: "#FFFFFF",
	},
	row: {
		flexDirection: "row",
		gap: 12,
		marginBottom: 20,
	},
	halfWidth: {
		flex: 1,
	},
	xpDisplay: {
		backgroundColor: "rgba(255, 255, 255, 0.05)",
		borderWidth: 1,
		borderColor: "rgba(255, 255, 255, 0.2)",
		borderRadius: 8,
		padding: 12,
		flexDirection: "row",
		alignItems: "baseline",
	},
	xpValue: {
		fontSize: 16,
		fontWeight: "bold",
		color: "#8B5CF6",
	},
	xpLabel: {
		fontSize: 12,
		color: "#9CA3AF",
	},
	timeLabel: {
		fontSize: 12,
		color: "#9CA3AF",
		marginBottom: 4,
	},
	buttonRow: {
		flexDirection: "row",
		gap: 12,
		marginTop: 8,
	},
	saveButton: {
		flex: 1,
		backgroundColor: "#6366F1",
		borderRadius: 8,
		padding: 14,
		alignItems: "center",
	},
	saveButtonText: {
		color: "#FFFFFF",
		fontSize: 16,
		fontWeight: "bold",
	},
	deleteButton: {
		backgroundColor: "rgba(239, 68, 68, 0.2)",
		borderWidth: 1,
		borderColor: "rgba(239, 68, 68, 0.5)",
		borderRadius: 8,
		padding: 14,
		width: 52,
		alignItems: "center",
	},
	deleteButtonText: {
		fontSize: 18,
	},
	cardTitle: {
		fontSize: 18,
		fontWeight: "bold",
		color: "#F9FAFB",
		marginBottom: 16,
	},
	monthNav: {
		flexDirection: "row",
		justifyContent: "space-between",
		alignItems: "center",
		marginBottom: 16,
	},
	monthNavButton: {
		padding: 8,
		backgroundColor: "rgba(255, 255, 255, 0.1)",
		borderRadius: 8,
	},
	monthNavText: {
		color: "#F9FAFB",
		fontSize: 18,
		fontWeight: "bold",
	},
	monthTitle: {
		color: "#F9FAFB",
		fontSize: 16,
		fontWeight: "600",
	},
	calendarHeader: {
		flexDirection: "row",
		marginBottom: 8,
	},
	calendarHeaderText: {
		flex: 1,
		textAlign: "center",
		fontSize: 12,
		fontWeight: "600",
		color: "#9CA3AF",
		paddingVertical: 4,
	},
	calendarGrid: {
		flexDirection: "row",
		flexWrap: "wrap",
	},
	calendarDayCell: {
		width: "14.28%",
		aspectRatio: 1,
		padding: 4, // Added breathing room
	},
	calendarDayBubble: {
		flex: 1,
		borderRadius: 12,
		alignItems: "center",
		justifyContent: "center",
	},
	calendarDayCompleted: {
		backgroundColor: "#10B981",
		borderRadius: 12,
	},
	calendarDayMissed: {
		backgroundColor: "#EF4444",
		borderRadius: 12,
	},
	calendarDayBonus: {
		backgroundColor: "#F59E0B",
		borderRadius: 12,
	},
	calendarDayEmpty: {
		backgroundColor: "rgba(255, 255, 255, 0.05)",
		borderRadius: 12,
	},
	calendarDayText: {
		fontSize: 12,
		fontWeight: "600",
		color: "#9CA3AF",
	},
	calendarDayTextActive: {
		color: "#FFFFFF",
	},
	legend: {
		flexDirection: "row",
		justifyContent: "center",
		gap: 16,
		marginTop: 16,
		flexWrap: "wrap",
	},
	legendItem: {
		flexDirection: "row",
		alignItems: "center",
		gap: 6,
	},
	legendBox: {
		width: 12,
		height: 12,
		borderRadius: 3,
	},
	legendCompleted: {
		backgroundColor: "#10B981",
	},
	legendMissed: {
		backgroundColor: "#EF4444",
	},
	legendBonus: {
		backgroundColor: "#F59E0B",
	},
	legendText: {
		color: "#9CA3AF",
		fontSize: 12,
	},
	emptyState: {
		alignItems: "center",
		paddingVertical: 32,
	},
	emptyStateIcon: {
		fontSize: 48,
		marginBottom: 12,
	},
	emptyStateText: {
		color: "#9CA3AF",
		fontSize: 14,
		textAlign: "center",
	},
	emptyStateSubtext: {
		color: "#6B7280",
		fontSize: 12,
		marginTop: 4,
		textAlign: "center",
	},
	colorPicker: {
		flexDirection: "row",
		flexWrap: "wrap",
		gap: 8,
		marginTop: 8,
	},
	colorOption: {
		width: 32,
		height: 32,
		borderRadius: 8,
		borderWidth: 2,
		borderColor: "transparent",
	},
	colorOptionSelected: {
		borderColor: "#F9FAFB",
		borderWidth: 3,
	},
	pickerOptionSelected: {
		backgroundColor: "rgba(99, 102, 241, 0.2)",
		borderColor: "#6366F1",
	},
	pickerOptionTextSelected: {
		color: "#6366F1",
		fontWeight: "bold",
	},
	customTagSection: {
		borderTopWidth: 1,
		borderTopColor: "rgba(255, 255, 255, 0.1)",
		paddingTop: 12,
		marginTop: 8,
		flexDirection: "row",
		alignItems: "center",
		gap: 8,
	},
	customTagInput: {
		flex: 1,
		backgroundColor: "rgba(255, 255, 255, 0.05)",
		borderWidth: 1,
		borderColor: "rgba(255, 255, 255, 0.2)",
		borderRadius: 8,
		padding: 12,
		color: "#F9FAFB",
		fontSize: 14,
	},
	addTagButton: {
		backgroundColor: "#6366F1",
		borderRadius: 8,
		paddingVertical: 12,
		paddingHorizontal: 16,
		alignItems: "center",
		justifyContent: "center",
	},
	addTagButtonText: {
		color: "#FFFFFF",
		fontSize: 12,
		fontWeight: "bold",
	},
});
