import React, { useState } from "react";
import {
	View,
	Text,
	TextInput,
	Pressable,
	StyleSheet,
	KeyboardAvoidingView,
	Platform,
	ScrollView,
	Alert,
	ActivityIndicator,
} from "react-native";
import { useAuth } from "../contexts/AuthContext";
import { colors } from "../ui/theme";

interface AuthComponentProps {
	onAuthSuccess?: () => void;
}

export function AuthComponent({ onAuthSuccess }: AuthComponentProps) {
	const { signUp, signIn, signInWithGoogle, resetPassword, loading } =
		useAuth();
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [username, setUsername] = useState("");
	const [isSignUp, setIsSignUp] = useState(false);
	const [isLoading, setIsLoading] = useState(false);

	const handleEmailAuth = async () => {
		if (!email.trim() || !password.trim()) {
			Alert.alert("Error", "Please fill in all required fields");
			return;
		}

		if (isSignUp && !username.trim()) {
			Alert.alert("Error", "Please enter a username");
			return;
		}

		setIsLoading(true);

		try {
			const { error } = isSignUp
				? await signUp(email.trim(), password.trim(), username.trim())
				: await signIn(email.trim(), password.trim());

			if (error) {
				Alert.alert("Error", error.message || "Authentication failed");
			} else {
				onAuthSuccess?.();
			}
		} catch (error) {
			Alert.alert("Error", "An unexpected error occurred");
		} finally {
			setIsLoading(false);
		}
	};

	const handleGoogleAuth = async () => {
		setIsLoading(true);

		try {
			const { error } = await signInWithGoogle();

			if (error) {
				Alert.alert("Error", error.message || "Google sign in failed");
			}
			// Success will be handled by the auth state change listener
		} catch (error) {
			Alert.alert(
				"Error",
				"An unexpected error occurred during Google sign in",
			);
		} finally {
			setIsLoading(false);
		}
	};

	const handleResetPassword = async () => {
		if (!email.trim()) {
			Alert.alert("Error", "Please enter your email address");
			return;
		}

		Alert.alert(
			"Reset Password",
			"Would you like to receive a password reset email?",
			[
				{ text: "Cancel", style: "cancel" },
				{
					text: "Send Email",
					onPress: async () => {
						try {
							const { error } = await resetPassword(email.trim());

							if (error) {
								Alert.alert(
									"Error",
									error.message || "Failed to send reset email",
								);
							} else {
								Alert.alert(
									"Success",
									"Password reset email sent successfully",
								);
							}
						} catch (error) {
							Alert.alert("Error", "An unexpected error occurred");
						}
					},
				},
			],
		);
	};

	return (
		<KeyboardAvoidingView
			style={styles.root}
			behavior={Platform.OS === "ios" ? "padding" : undefined}>
			<ScrollView contentContainerStyle={styles.scrollContainer}>
				<View style={styles.card}>
					<Text style={styles.title}>
						{isSignUp ? "Create Account" : "Welcome Back"}
					</Text>
					<Text style={styles.sub}>
						{isSignUp
							? "Join Habitat and start building better habits"
							: "Sign in to continue your journey"}
					</Text>

					{/* Google Sign In */}
					<Pressable
						style={[styles.googleBtn, isLoading && styles.disabledBtn]}
						onPress={handleGoogleAuth}
						disabled={isLoading}>
						{isLoading ? (
							<ActivityIndicator color="#fff" />
						) : (
							<Text style={styles.googleBtnText}>Continue with Google</Text>
						)}
					</Pressable>

					{/* Divider */}
					<View style={styles.divider}>
						<View style={styles.dividerLine} />
						<Text style={styles.dividerText}>or</Text>
						<View style={styles.dividerLine} />
					</View>

					{/* Email/Password Form */}
					{isSignUp && (
						<TextInput
							value={username}
							onChangeText={setUsername}
							placeholder="Username"
							placeholderTextColor={colors.muted}
							autoCapitalize="words"
							autoCorrect={false}
							style={styles.input}
						/>
					)}

					<TextInput
						value={email}
						onChangeText={setEmail}
						placeholder="Email"
						placeholderTextColor={colors.muted}
						keyboardType="email-address"
						autoCapitalize="none"
						autoCorrect={false}
						style={styles.input}
					/>

					<TextInput
						value={password}
						onChangeText={setPassword}
						placeholder="Password"
						placeholderTextColor={colors.muted}
						secureTextEntry
						style={styles.input}
					/>

					<Pressable
						style={[styles.authBtn, isLoading && styles.disabledBtn]}
						onPress={handleEmailAuth}
						disabled={isLoading}>
						{isLoading ? (
							<ActivityIndicator color="#fff" />
						) : (
							<Text style={styles.authBtnText}>
								{isSignUp ? "Create Account" : "Sign In"}
							</Text>
						)}
					</Pressable>

					{/* Forgot Password */}
					{!isSignUp && (
						<Pressable style={styles.forgotBtn} onPress={handleResetPassword}>
							<Text style={styles.forgotBtnText}>Forgot password?</Text>
						</Pressable>
					)}

					{/* Toggle Sign In/Up */}
					<Pressable
						style={styles.toggleBtn}
						onPress={() => setIsSignUp(!isSignUp)}
						disabled={isLoading}>
						<Text style={styles.toggleBtnText}>
							{isSignUp
								? "Already have an account? Sign in"
								: "Don't have an account? Sign up"}
						</Text>
					</Pressable>
				</View>
			</ScrollView>
		</KeyboardAvoidingView>
	);
}

const styles = StyleSheet.create({
	root: {
		flex: 1,
		backgroundColor: colors.bg,
	},
	scrollContainer: {
		flexGrow: 1,
		justifyContent: "center",
		paddingHorizontal: 20,
	},
	card: {
		backgroundColor: colors.card,
		borderRadius: 16,
		padding: 24,
		shadowColor: "#000",
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 0.1,
		shadowRadius: 8,
		elevation: 4,
	},
	title: {
		fontSize: 28,
		fontWeight: "bold",
		color: colors.text,
		textAlign: "center",
		marginBottom: 8,
	},
	sub: {
		fontSize: 16,
		color: colors.muted,
		textAlign: "center",
		marginBottom: 24,
	},
	googleBtn: {
		backgroundColor: "#4285F4",
		borderRadius: 12,
		padding: 16,
		alignItems: "center",
		marginBottom: 20,
	},
	googleBtnText: {
		color: "#fff",
		fontSize: 16,
		fontWeight: "600",
	},
	divider: {
		flexDirection: "row",
		alignItems: "center",
		marginBottom: 20,
	},
	dividerLine: {
		flex: 1,
		height: 1,
		backgroundColor: colors.border,
	},
	dividerText: {
		color: colors.muted,
		fontSize: 14,
		marginHorizontal: 16,
	},
	input: {
		backgroundColor: colors.card2,
		borderWidth: 1,
		borderColor: colors.border,
		borderRadius: 12,
		padding: 16,
		fontSize: 16,
		color: colors.text,
		marginBottom: 16,
	},
	authBtn: {
		backgroundColor: colors.accent,
		borderRadius: 12,
		padding: 16,
		alignItems: "center",
		marginBottom: 16,
	},
	authBtnText: {
		color: "#fff",
		fontSize: 16,
		fontWeight: "600",
	},
	forgotBtn: {
		alignItems: "center",
		marginBottom: 16,
	},
	forgotBtnText: {
		color: colors.accent,
		fontSize: 14,
		fontWeight: "500",
	},
	toggleBtn: {
		alignItems: "center",
	},
	toggleBtnText: {
		color: colors.muted,
		fontSize: 14,
		fontWeight: "500",
	},
	disabledBtn: {
		opacity: 0.6,
	},
});
