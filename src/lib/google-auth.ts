import { google } from "googleapis";
import { createClient } from "@/lib/supabase/server";
import { decryptToken, encryptToken } from "@/lib/encryption";

export const GMAIL_COMPOSE_SCOPE =
  "https://www.googleapis.com/auth/gmail.compose";

export const GOOGLE_SCOPES = [
  "https://www.googleapis.com/auth/calendar",
  "https://www.googleapis.com/auth/calendar.events",
  GMAIL_COMPOSE_SCOPE,
];

/** Cookie holding the OAuth `state`, checked in the callback against CSRF */
export const OAUTH_STATE_COOKIE = "google_oauth_state";

/**
 * Creates an authenticated Google OAuth client for a user, with the scopes
 * they granted. Handles token refresh automatically.
 * @returns null if the user has no active Google connection
 */
export async function getGoogleAuth(userId: string) {
  const supabase = await createClient();

  const { data: tokenData, error } = await supabase
    .from("google_oauth_tokens")
    .select("*")
    .eq("user_id", userId)
    .eq("is_active", true)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!tokenData) return null;

  const oauth2Client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI,
  );

  // Set credentials with decrypted tokens
  oauth2Client.setCredentials({
    access_token: decryptToken(tokenData.access_token),
    refresh_token: decryptToken(tokenData.refresh_token),
    expiry_date: new Date(tokenData.token_expiry).getTime(),
  });

  // Listen for token refresh events and update database
  oauth2Client.on("tokens", async (tokens) => {
    if (tokens.access_token) {
      const updates: { access_token: string; token_expiry?: string } = {
        access_token: encryptToken(tokens.access_token),
      };

      if (tokens.expiry_date) {
        updates.token_expiry = new Date(tokens.expiry_date).toISOString();
      }

      await supabase
        .from("google_oauth_tokens")
        .update(updates)
        .eq("user_id", userId);
    }
  });

  return { auth: oauth2Client, scopes: tokenData.scope };
}
