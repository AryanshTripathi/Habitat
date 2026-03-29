import React, { createContext, useContext, useEffect, useState } from "react";
import { supabase } from "../utils/supabase";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { User as SupabaseUser } from "@supabase/supabase-js";
import type { User as AppUser } from "../types/schema";

interface AuthContextType {
	user: SupabaseUser | null;
	appUser: AppUser | null;
	loading: boolean;
	signUp: (
		email: string,
		password: string,
		username?: string,
	) => Promise<{ error: any }>;
	signIn: (email: string, password: string) => Promise<{ error: any }>;
	signInWithGoogle: () => Promise<{ error: any }>;
	signOut: () => Promise<{ error: any }>;
	resetPassword: (email: string) => Promise<{ error: any }>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

/** Clear all AsyncStorage habit/todo cache keys when the user changes */
async function clearLocalCache() {
	const cacheKeys = [
		"habits",
		"habit_weekday_timeframes",
		"habit_completions",
		"todos",
		"daily_todos",
	];
	await AsyncStorage.multiRemove(cacheKeys);
}

/** Build an AppUser object from a Supabase auth user */
function buildAppUser(supabaseUser: SupabaseUser): AppUser {
	return {
		user_id: supabaseUser.id,
		username: supabaseUser.user_metadata?.username ?? null,
		email: supabaseUser.email ?? "",
		total_xp: supabaseUser.user_metadata?.total_xp ?? 0,
		timezone: supabaseUser.user_metadata?.timezone ?? "UTC",
		created_at: supabaseUser.created_at,
		updated_at: supabaseUser.updated_at ?? supabaseUser.created_at,
	};
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
	const [user, setUser] = useState<SupabaseUser | null>(null);
	const [appUser, setAppUser] = useState<AppUser | null>(null);
	const [loading, setLoading] = useState(true);
	// Track last user id so we can clear cache on user switch
	const [lastUserId, setLastUserId] = useState<string | null>(null);

	useEffect(() => {
		const getInitialSession = async () => {
			try {
				const {
					data: { session },
				} = await supabase.auth.getSession();

				const currentUser = session?.user ?? null;
				setUser(currentUser);

				if (currentUser) {
					setAppUser(buildAppUser(currentUser));
					setLastUserId(currentUser.id);
				}
			} catch (error) {
				console.error("Error getting initial session:", error);
			} finally {
				setLoading(false);
			}
		};

		getInitialSession();

		const {
			data: { subscription },
		} = supabase.auth.onAuthStateChange(async (event, session) => {
			console.log("Auth state changed:", event, session?.user?.email);

			const currentUser = session?.user ?? null;
			setUser(currentUser);

			if (currentUser) {
				// Clear cache if user has changed (e.g. different account signed in)
				if (lastUserId && lastUserId !== currentUser.id) {
					await clearLocalCache();
				}
				setAppUser(buildAppUser(currentUser));
				setLastUserId(currentUser.id);
			} else {
				// Signed out — clear everything
				await clearLocalCache();
				setAppUser(null);
				setLastUserId(null);
			}

			setLoading(false);
		});

		return () => subscription.unsubscribe();
	}, []);

	const signUp = async (email: string, password: string, username?: string) => {
		try {
			setLoading(true);

			const { data, error } = await supabase.auth.signUp({
				email,
				password,
				options: {
					data: {
						username: username || null,
						total_xp: 0,
						timezone: "UTC",
					},
				},
			});

			if (error) return { error };
			return { error: null };
		} catch (error) {
			console.error("Sign up error:", error);
			return {
				error: { message: "An unexpected error occurred during sign up" },
			};
		} finally {
			setLoading(false);
		}
	};

	const signIn = async (email: string, password: string) => {
		try {
			setLoading(true);

			const { data, error } = await supabase.auth.signInWithPassword({
				email,
				password,
			});

			if (error) return { error };
			return { error: null };
		} catch (error) {
			console.error("Sign in error:", error);
			return {
				error: { message: "An unexpected error occurred during sign in" },
			};
		} finally {
			setLoading(false);
		}
	};

	const signInWithGoogle = async () => {
		try {
			setLoading(true);

			const { data, error } = await supabase.auth.signInWithOAuth({
				provider: "google",
				options: {
					redirectTo: "habitat://auth/callback",
				},
			});

			if (error) return { error };
			return { error: null };
		} catch (error) {
			console.error("Google sign in error:", error);
			return {
				error: {
					message: "An unexpected error occurred during Google sign in",
				},
			};
		} finally {
			setLoading(false);
		}
	};

	const signOut = async () => {
		try {
			setLoading(true);

			const { error } = await supabase.auth.signOut();

			if (error) return { error };

			setUser(null);
			setAppUser(null);
			return { error: null };
		} catch (error) {
			console.error("Sign out error:", error);
			return {
				error: { message: "An unexpected error occurred during sign out" },
			};
		} finally {
			setLoading(false);
		}
	};

	const resetPassword = async (email: string) => {
		try {
			const { error } = await supabase.auth.resetPasswordForEmail(email);

			if (error) return { error };
			return { error: null };
		} catch (error) {
			console.error("Reset password error:", error);
			return {
				error: {
					message: "An unexpected error occurred while sending reset email",
				},
			};
		}
	};

	const value: AuthContextType = {
		user,
		appUser,
		loading,
		signUp,
		signIn,
		signInWithGoogle,
		signOut,
		resetPassword,
	};

	return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
	const context = useContext(AuthContext);
	if (context === undefined) {
		throw new Error("useAuth must be used within an AuthProvider");
	}
	return context;
}
