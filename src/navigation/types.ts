import type { Habit, Todo, DailyTodo } from "../types/schema";

export type RootStackParamList = {
	Login: undefined;
	Main: undefined;
};

export type HabitsStackParamList = {
	HabitsList: undefined;
	Habit: { habit?: Habit; isNew?: boolean };
};

export type ToDoStackParamList = {
	ToDoList: undefined;
};

export type DailyTodoStackParamList = {
	DailyTodoList: undefined;
};

export type RoutineStackParamList = {
	RoutineMain: undefined;
	DayDetails: { date: string };
};

export type AnalyticsStackParamList = {
	Analytics: undefined;
};

export type DayDetailsParamList = {
	DayDetails: { date: string };
};

declare global {
	namespace ReactNavigation {
		interface RootParamList extends RootStackParamList {}
	}
}
