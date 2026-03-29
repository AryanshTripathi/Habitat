import React from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Text, View, StyleSheet } from "react-native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import type { HabitsStackParamList } from "./types";
import type { ToDoStackParamList } from "./types";
import type { DailyTodoStackParamList } from "./types";
import type { RoutineStackParamList } from "./types";
import type { AnalyticsStackParamList } from "./types";
import { colors } from "../ui/theme";
import { HabitsListScreen } from "../screens/HabitsListScreen";
import { HabitDetailScreen } from "../screens/HabitDetailScreen";
import { ToDoListScreen } from "../screens/ToDoListScreen";
import { DailyTodoListScreen } from "../screens/DailyTodoListScreen";
import RoutineScreen from "../screens/RoutineScreen";
import { DayDetailsScreen } from "../screens/DayDetailsScreen";
import { AnalyticsScreen } from "../screens/AnalyticsScreen";

const HabitsStack = createNativeStackNavigator<HabitsStackParamList>();
const ToDoStack = createNativeStackNavigator<ToDoStackParamList>();
const DailyTodoStack = createNativeStackNavigator<DailyTodoStackParamList>();
const RoutineStack = createNativeStackNavigator<RoutineStackParamList>();
const AnalyticsStack = createNativeStackNavigator<AnalyticsStackParamList>();

const Tab = createBottomTabNavigator();

function HabitsTab() {
	return (
		<HabitsStack.Navigator screenOptions={{ headerShown: false }}>
			<HabitsStack.Screen name="HabitsList" component={HabitsListScreen} />
			<HabitsStack.Screen name="Habit" component={HabitDetailScreen} />
		</HabitsStack.Navigator>
	);
}

function ToDoTab() {
	return (
		<ToDoStack.Navigator screenOptions={{ headerShown: false }}>
			<ToDoStack.Screen name="ToDoList" component={ToDoListScreen} />
		</ToDoStack.Navigator>
	);
}

function DailyTodoTab() {
	return (
		<DailyTodoStack.Navigator screenOptions={{ headerShown: false }}>
			<DailyTodoStack.Screen
				name="DailyTodoList"
				component={DailyTodoListScreen}
			/>
		</DailyTodoStack.Navigator>
	);
}

function RoutineTab() {
	return (
		<RoutineStack.Navigator screenOptions={{ headerShown: false }}>
			<RoutineStack.Screen name="RoutineMain" component={RoutineScreen} />
			<RoutineStack.Screen name="DayDetails" component={DayDetailsScreen} />
		</RoutineStack.Navigator>
	);
}

function AnalyticsTab() {
	return (
		<AnalyticsStack.Navigator screenOptions={{ headerShown: false }}>
			<AnalyticsStack.Screen name="Analytics" component={AnalyticsScreen} />
		</AnalyticsStack.Navigator>
	);
}

function TabIcon({ label, focused }: { label: string; focused: boolean }) {
	return (
		<View style={styles.tabIcon}>
			<Text style={[styles.tabIconText, focused && styles.tabIconTextActive]}>
				{label}
			</Text>
		</View>
	);
}

export function MainTabs() {
	return (
		<Tab.Navigator
			screenOptions={{
				headerShown: false,
				tabBarStyle: styles.tabBar,
				tabBarActiveTintColor: colors.accent,
				tabBarInactiveTintColor: colors.muted,
				tabBarLabelStyle: styles.tabBarLabel,
			}}>
			<Tab.Screen
				name="Habits"
				component={HabitsTab}
				options={{
					tabBarLabel: "Habits",
					tabBarIcon: ({ focused }) => <TabIcon label="H" focused={focused} />,
				}}
			/>
			<Tab.Screen
				name="ToDo"
				component={ToDoTab}
				options={{
					tabBarLabel: "To Do",
					tabBarIcon: ({ focused }) => <TabIcon label="T" focused={focused} />,
				}}
			/>
			<Tab.Screen
				name="DailyTodo"
				component={DailyTodoTab}
				options={{
					tabBarLabel: "Daily",
					tabBarIcon: ({ focused }) => <TabIcon label="D" focused={focused} />,
				}}
			/>
			<Tab.Screen
				name="Routine"
				component={RoutineTab}
				options={{
					tabBarLabel: "Routine",
					tabBarIcon: ({ focused }) => <TabIcon label="R" focused={focused} />,
				}}
			/>
			{/* <Tab.Screen
				name="Analytics"
				component={AnalyticsTab}
				options={{
					tabBarLabel: "Analytics",
					tabBarIcon: ({ focused }) => <TabIcon label="A" focused={focused} />,
				}}
			/> */}
		</Tab.Navigator>
	);
}

const styles = StyleSheet.create({
	tabBar: {
		backgroundColor: colors.card,
		borderTopColor: colors.border,
		borderTopWidth: StyleSheet.hairlineWidth,
	},
	tabBarLabel: { fontSize: 11, fontWeight: "700" },
	tabIcon: { alignItems: "center", justifyContent: "center" },
	tabIconText: { color: colors.muted, fontSize: 16, fontWeight: "800" },
	tabIconTextActive: { color: colors.accent },
});
