"use server";

import { google } from "googleapis";
import {
  getAuthenticatedUser,
  createErrorResult,
  createSuccessResult,
} from "@/lib/action-helpers";
import { buildEmailWithPdf } from "@/lib/email-mime";
import { getGoogleAuth, GMAIL_COMPOSE_SCOPE } from "@/lib/google-auth";
import type { ActionResult } from "@/lib/types";

/**
 * Creates a Gmail draft with the PDF attached. Nothing is sent.
 * Expects `to`, `subject`, `body` and the `pdf` file.
 * @returns The URL of the draft, or null if the user has not granted Gmail access
 */
export async function createGmailDraft(
  formData: FormData,
): Promise<ActionResult<{ url: string | null }>> {
  const { user, error: authError } = await getAuthenticatedUser();
  if (!user) return createErrorResult(authError);

  try {
    const pdf = formData.get("pdf");
    if (!(pdf instanceof File)) return createErrorResult("Falta el PDF");

    const connection = await getGoogleAuth(user.id);
    if (!connection?.scopes.includes(GMAIL_COMPOSE_SCOPE)) {
      return createSuccessResult({ url: null });
    }

    const message = buildEmailWithPdf({
      to: String(formData.get("to") ?? ""),
      subject: String(formData.get("subject") ?? ""),
      body: String(formData.get("body") ?? ""),
      filename: pdf.name,
      pdf: Buffer.from(await pdf.arrayBuffer()),
    });

    const gmail = google.gmail({ version: "v1", auth: connection.auth });
    // The address selects the right account if several are signed in
    const { data: profile } = await gmail.users.getProfile({ userId: "me" });
    const { data: draft } = await gmail.users.drafts.create({
      userId: "me",
      requestBody: { message: { raw: message.toString("base64url") } },
    });

    const account = encodeURIComponent(profile.emailAddress ?? "");
    const compose = draft.message?.id ? `?compose=${draft.message.id}` : "";
    return createSuccessResult({
      url: `https://mail.google.com/mail/?authuser=${account}#drafts${compose}`,
    });
  } catch (error) {
    console.error("Error creating Gmail draft:", error);
    return createErrorResult(
      error instanceof Error ? error.message : "Error al crear el borrador",
    );
  }
}
