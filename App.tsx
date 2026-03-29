import { StatusBar } from "expo-status-bar";
import { StyleSheet, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { RootNavigator } from "./src/navigation/RootNavigator";
import { AuthProvider } from "./src/contexts/AuthContext";

export default function App() {
	return (
		<SafeAreaProvider>
			<AuthProvider>
				<View style={styles.container}>
					<RootNavigator />
					<StatusBar style="light" translucent={false} />
				</View>
			</AuthProvider>
		</SafeAreaProvider>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		backgroundColor: "#0B0F16",
	},
});
