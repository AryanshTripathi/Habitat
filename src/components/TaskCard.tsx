import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import Svg, { Circle } from "react-native-svg";

type TaskCardType = "habit" | "todo" | "daily";

interface TaskCardProps {
	// Common props
	name: string;
	xp: number;
	completed?: boolean;
	onToggleComplete?: () => void;
	onPress?: () => void;
	tags?: string[];

	// Type discriminator
	type?: TaskCardType;

	// Habit-specific props
	frequency?: string;
	streak?: number;

	// Todo-specific props
	dueDate?: string;
}

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

// Tag color mapping function
const getTagColor = (tag: string): string => {
	const tagColors: Record<string, string> = {
		intelligence: "#8B5CF6",
		fitness: "#EF4444",
		health: "#10B981",
		"mental health": "#06B6D4",
		wellness: "#84CC16",
		productivity: "#F59E0B",
		creativity: "#EC4899",
		social: "#3B82F6",
		learning: "#6366F1",
		finance: "#14B8A6",
		spirituality: "#A855F7",
	};
	return tagColors[tag.toLowerCase()] || "#6B7280";
};

// Icon components
const FlameIcon = ({ color, size = 16 }: { color: string; size?: number }) => (
	<Text
		style={{
			color,
			fontSize: size,
			backgroundColor: "#F7E5E3",
			borderRadius: 999,
			padding: 2,
		}}>
		🔥
	</Text>
);

const StarIcon = ({ color, size = 16 }: { color: string; size?: number }) => (
	<Text
		style={{
			color,
			fontSize: size,
			backgroundColor: "#f9f9f9ff",
			borderRadius: 999,
			padding: 2,
		}}>
		⭐
	</Text>
);

const CalendarIcon = ({
	color,
	size = 16,
}: {
	color: string;
	size?: number;
}) => <Text style={{ color, fontSize: size }}>📅</Text>;

// Unchecked state icon - empty rectangle with border and subtle background
const RectangleIcon = ({
	color,
	size = 24,
}: {
	color: string;
	size?: number;
}) => (
	<View
		style={{
			width: size,
			height: size,
			borderRadius: 6,
			borderWidth: 2,
			borderColor: color,
			backgroundColor: "rgba(255, 255, 255, 0.05)",
			shadowColor: color,
			shadowOffset: { width: 0, height: 0 },
			shadowOpacity: 0.2,
			shadowRadius: 2,
			elevation: 1,
		}}
	/>
);

// Checked state icon - filled rectangle with white checkmark
const CheckRectangleIcon = ({
	color,
	size = 24,
}: {
	color: string;
	size?: number;
}) => (
	<View
		style={{
			width: size,
			height: size,
			borderRadius: 6,
			borderWidth: 2,
			borderColor: color,
			backgroundColor: color,
			alignItems: "center",
			justifyContent: "center",
			shadowColor: color,
			shadowOffset: { width: 0, height: 1 },
			shadowOpacity: 0.3,
			shadowRadius: 3,
			elevation: 2,
		}}>
		<Text
			style={{ color: "#FFFFFF", fontSize: size * 0.5, fontWeight: "bold" }}>
			✓
		</Text>
	</View>
);

export const TaskCard = ({
	name,
	xp,
	completed = false,
	onToggleComplete,
	onPress,
	tags = [],
	type = "daily",
	frequency,
	streak,
	dueDate,
}: TaskCardProps) => {
	const isHabit = type === "habit";
	const isTodo = type === "todo";
	const isCustomFrequency = frequency?.includes(",") || false;
	const progressPercentage = streak ? (streak / 30) * 100 : 0;

	return (
		<View style={styles.container}>
			{/* Glow effect behind card */}
			<View style={styles.glowEffect} />

			{/* Card */}
			<TouchableOpacity
				style={styles.card}
				onPress={onPress}
				activeOpacity={0.8}
				disabled={!onPress}>
				{/* Header */}
				<View style={styles.header}>
					<View style={styles.headerContent}>
						<Text style={styles.taskName}>{name}</Text>

						{/* Type-specific secondary info */}
						{isHabit &&
							frequency &&
							(isCustomFrequency ? (
								<View style={styles.daysContainer}>
									{DAYS.map((day, i) => (
										<View
											key={i}
											style={[
												styles.dayBadge,
												frequency.includes(day)
													? styles.dayBadgeActive
													: styles.dayBadgeInactive,
											]}>
											<Text
												style={[
													styles.dayText,
													frequency.includes(day)
														? styles.dayTextActive
														: styles.dayTextInactive,
												]}>
												{day[0]}
											</Text>
										</View>
									))}
								</View>
							) : (
								<View style={styles.frequencyContainer}>
									<CalendarIcon color="#9CA3AF" size={14} />
									<Text style={styles.frequencyText}>{frequency}</Text>
								</View>
							))}

						{isTodo && dueDate && (
							<View style={styles.frequencyContainer}>
								<CalendarIcon color="#9CA3AF" size={14} />
								<Text style={styles.frequencyText}>Due {dueDate}</Text>
							</View>
						)}
					</View>

					{/* Completion toggle - shows checked icon when completed, unchecked when not */}
					<TouchableOpacity
						onPress={onToggleComplete}
						style={styles.checkButton}
						activeOpacity={0.7}>
						{completed ? (
							// Task is completed - show filled rectangle with checkmark
							<CheckRectangleIcon color="#10B981" size={24} />
						) : (
							// Task is not completed - show empty rectangle outline
							<RectangleIcon color="#D1D5DB" size={24} />
						)}
					</TouchableOpacity>
				</View>

				{/* Tags */}
				{tags.length > 0 && (
					<View style={styles.tagsContainer}>
						{tags.map((tag, index) => (
							<View
								key={index}
								style={[styles.tag, { backgroundColor: getTagColor(tag) }]}>
								<Text style={styles.tagText}>#{tag}</Text>
							</View>
						))}
					</View>
				)}

				{/* Divider */}
				<View
					style={[
						styles.divider,
						type === "daily" && styles.divider_with_negative_top_margin,
					]}
				/>

				{/* Stats */}
				<View style={styles.statsContainer}>
					<View style={styles.statsLeft}>
						{/* Streak (habits only) */}
						{isHabit && streak !== undefined && (
							<View style={styles.statItem}>
								<View style={styles.statIconContainer}>
									<FlameIcon color="#F59E0B" size={16} />
								</View>
								<View>
									<Text style={styles.statValue}>{streak}</Text>
									<Text style={styles.statLabel}>STREAK</Text>
								</View>
							</View>
						)}

						{/* XP */}
						<View style={styles.statItem}>
							<View style={styles.statIconContainer}>
								<StarIcon color="#8B5CF6" size={16} />
							</View>
							<View>
								<Text style={styles.statValue}>+{xp}</Text>
								<Text style={styles.statLabel}>XP</Text>
							</View>
						</View>
					</View>

					{/* Progress ring (habits only) */}
					{isHabit && (
						<View style={styles.progressRing}>
							<Svg width={32} height={32} viewBox="0 0 32 32">
								<Circle
									cx="16"
									cy="16"
									r="13"
									fill="none"
									stroke="#E5E7EB"
									strokeWidth="3"
								/>
								<Circle
									cx="16"
									cy="16"
									r="13"
									fill="none"
									stroke="#6366F1"
									strokeWidth="3"
									strokeLinecap="round"
									strokeDasharray={`${progressPercentage} 100`}
									rotation="-90"
									origin="16, 16"
								/>
							</Svg>
						</View>
					)}
				</View>
			</TouchableOpacity>
		</View>
	);
};

const styles = StyleSheet.create({
	container: {
		position: "relative",
	},
	glowEffect: {
		position: "absolute",
		top: -4,
		left: -4,
		right: -4,
		bottom: -4,
		backgroundColor: "#6366F1",
		borderRadius: 24,
		opacity: 0.2,
	},
	card: {
		backgroundColor: "rgba(255, 255, 255, 0.1)",
		borderRadius: 12,
		paddingHorizontal: 14,
		paddingVertical: 10,
		borderWidth: 1,
		borderColor: "rgba(255, 255, 255, 0.2)",
	},
	header: {
		flexDirection: "row",
		justifyContent: "space-between",
		alignItems: "flex-start",
		marginBottom: 0,
	},
	headerContent: {
		flex: 1,
	},
	taskName: {
		fontSize: 16,
		fontWeight: "600",
		color: "#F9FAFB",
		marginBottom: 4,
	},
	daysContainer: {
		flexDirection: "row",
		gap: 1,
	},
	dayBadge: {
		width: 24,
		height: 24,
		borderRadius: 12,
		alignItems: "center",
		justifyContent: "center",
	},
	dayBadgeActive: {
		backgroundColor: "rgba(99, 102, 241, 0.2)",
	},
	dayBadgeInactive: {
		backgroundColor: "#374151",
	},
	dayText: {
		fontSize: 9,
		fontWeight: "500",
	},
	dayTextActive: {
		color: "#FFFFFF",
	},
	dayTextInactive: {
		color: "#9CA3AF",
	},
	frequencyContainer: {
		flexDirection: "row",
		alignItems: "center",
		gap: 6,
	},
	frequencyText: {
		fontSize: 11,
		fontWeight: "500",
		color: "#9CA3AF",
	},
	checkButton: {
		marginTop: -10,
		marginRight: -4,
		marginBottom: 5,
		padding: 6,
	},
	divider: {
		height: 1,
		backgroundColor: "rgba(229, 231, 235, 0.1)",
		marginVertical: 8,
	},
	divider_with_negative_top_margin: {
		marginTop: -10,
	},
	statsContainer: {
		flexDirection: "row",
		justifyContent: "space-between",
		alignItems: "center",
	},
	statsLeft: {
		flexDirection: "row",
		gap: 12,
	},
	statItem: {
		flexDirection: "row",
		alignItems: "center",
		gap: 8,
	},
	statIconContainer: {
		width: 28,
		height: 28,
		borderRadius: 6,
		backgroundColor: "rgba(139, 92, 246, 0.1)",
		alignItems: "center",
		justifyContent: "center",
	},
	statValue: {
		fontSize: 13,
		fontWeight: "700",
		color: "#F9FAFB",
	},
	statLabel: {
		fontSize: 10,
		color: "#9CA3AF",
		letterSpacing: 0.5,
	},
	progressRing: {
		width: 32,
		height: 32,
	},
	tagsContainer: {
		flexDirection: "row",
		flexWrap: "wrap",
		gap: 6,
		marginTop: 8,
		marginBottom: 4,
	},
	tag: {
		paddingHorizontal: 8,
		paddingVertical: 4,
		borderRadius: 12,
		alignItems: "center",
		justifyContent: "center",
	},
	tagText: {
		fontSize: 10,
		fontWeight: "600",
		color: "#FFFFFF",
		textTransform: "capitalize",
		fontStyle: "italic",
	},
});
