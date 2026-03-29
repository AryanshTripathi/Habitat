import React from "react";
import { View, StyleSheet } from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../navigation/types";
import { colors } from "../ui/theme";
import { AuthComponent } from "../components/AuthComponent";
import { useAuth } from "../contexts/AuthContext";

type Nav = NativeStackNavigationProp<RootStackParamList, "Login">;

export function LoginScreen() {
	const navigation = useNavigation<Nav>();
	const { user } = useAuth();

	const handleAuthSuccess = () => {
		navigation.replace("Main");
	};

	// If user is already authenticated, redirect to main
	React.useEffect(() => {
		if (user) {
			navigation.replace("Main");
		}
	}, [user, navigation]);

	return (
		<View style={styles.root}>
			<AuthComponent onAuthSuccess={handleAuthSuccess} />
		</View>
	);
}

const styles = StyleSheet.create({
	root: {
		flex: 1,
		backgroundColor: colors.bg,
	},
});
