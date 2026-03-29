import React from "react";
import { View, ActivityIndicator, StyleSheet } from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import type { RootStackParamList } from "./types";
import { LoginScreen } from "../screens/LoginScreen";
import { MainTabs } from "./MainTabs";
import { useAuth } from "../contexts/AuthContext";
import { colors } from "../ui/theme";

const Stack = createNativeStackNavigator<RootStackParamList>();

export function RootNavigator() {
	const { user, loading } = useAuth();

	// Show a splash/loading screen while Supabase restores the session
	if (loading) {
		return (
			<View style={styles.loader}>
				<ActivityIndicator size="large" color={colors.accent} />
			</View>
		);
	}

	return (
		<NavigationContainer>
			<Stack.Navigator
				// Route based on actual auth state — no mock flag
				initialRouteName={user ? "Main" : "Login"}
				screenOptions={{ headerShown: false }}>
				<Stack.Screen name="Login" component={LoginScreen} />
				<Stack.Screen name="Main" component={MainTabs} />
			</Stack.Navigator>
		</NavigationContainer>
	);
}

const styles = StyleSheet.create({
	loader: {
		flex: 1,
		backgroundColor: colors.bg,
		alignItems: "center",
		justifyContent: "center",
	},
});
