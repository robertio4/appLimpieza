import { NextRequest, NextResponse } from "next/server";
import { google } from "googleapis";
import { GOOGLE_SCOPES, OAUTH_STATE_COOKIE } from "@/lib/google-auth";

// Each request needs its own state, so this must not be prerendered
export const dynamic = "force-dynamic";

const oauth2Client = new google.auth.OAuth2(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  process.env.GOOGLE_REDIRECT_URI
);

/**
 * Initiates the Google OAuth flow
 * Redirects user to Google's consent screen
 * GET /api/auth/google
 */
export async function GET(request: NextRequest) {
  try {
    const state = crypto.randomUUID();

    // Generate authorization URL
    const authUrl = oauth2Client.generateAuthUrl({
      access_type: "offline", // Request refresh token
      scope: GOOGLE_SCOPES,
      state,
      prompt: "consent", // Force consent to ensure we get refresh token
    });

    const response = NextResponse.redirect(authUrl);
    response.cookies.set(OAUTH_STATE_COOKIE, state, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 600,
      path: "/api/auth/google",
    });
    return response;
  } catch (error) {
    console.error("Error initiating Google OAuth:", error);
    return NextResponse.redirect(
      new URL("/calendario?error=oauth_init_failed", request.url)
    );
  }
}
