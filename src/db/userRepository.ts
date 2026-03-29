import { supabase } from "../utils/supabase";
import type { User } from "../types/schema";

/**
 * Get a user profile derived from the current Supabase auth session.
 * Since we removed the local `users` table and rely on Supabase Auth,
 * user profile info (username, email) comes from user_metadata.
 */
export async function getUserById(userId: string): Promise<User | null> {
	const {
		data: { user },
		error,
	} = await supabase.auth.getUser();

	if (error || !user || user.id !== userId) return null;

	return {
		user_id: user.id,
		username: user.user_metadata?.username ?? null,
		email: user.email ?? "",
		total_xp: user.user_metadata?.total_xp ?? 0,
		timezone: user.user_metadata?.timezone ?? "UTC",
		created_at: user.created_at,
		updated_at: user.updated_at ?? user.created_at,
	};
}

/**
 * Get user by email from the current auth session.
 */
export async function getUserByEmail(email: string): Promise<User | null> {
	const {
		data: { user },
		error,
	} = await supabase.auth.getUser();

	if (error || !user || user.email !== email) return null;

	return {
		user_id: user.id,
		username: user.user_metadata?.username ?? null,
		email: user.email ?? "",
		total_xp: user.user_metadata?.total_xp ?? 0,
		timezone: user.user_metadata?.timezone ?? "UTC",
		created_at: user.created_at,
		updated_at: user.updated_at ?? user.created_at,
	};
}

/**
 * Update user metadata (username, timezone, etc.) stored in Supabase Auth.
 */
export async function updateUserMetadata(updates: {
	username?: string;
	timezone?: string;
	total_xp?: number;
}): Promise<User | null> {
	const { data, error } = await supabase.auth.updateUser({
		data: updates,
	});

	if (error || !data.user) return null;
	const user = data.user;

	return {
		user_id: user.id,
		username: user.user_metadata?.username ?? null,
		email: user.email ?? "",
		total_xp: user.user_metadata?.total_xp ?? 0,
		timezone: user.user_metadata?.timezone ?? "UTC",
		created_at: user.created_at,
		updated_at: user.updated_at ?? user.created_at,
	};
}

/**
 * Ensure a user exists by checking the current session.
 */
export async function ensureUserExists(userId: string): Promise<boolean> {
	const user = await getUserById(userId);
	return user !== null;
}
