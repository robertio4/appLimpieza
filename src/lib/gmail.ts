import { toast } from "sonner";
import { createGmailDraft } from "@/lib/actions/gmail";
import { renderGmailWaitingScreen } from "@/lib/gmail-waiting-screen";

interface GmailMessage {
  to: string | null;
  subject: string;
  body: string;
  pdf: Blob;
  filename: string;
}

/**
 * Reserves the tab where Gmail will be shown. Must be called synchronously in
 * the click handler, before any `await`: browsers block window.open() once a
 * few seconds have passed since the click (e.g. while the PDF is generated).
 * @param documento - What is being sent, e.g. "la factura 2026-0001"
 */
export function openGmailTab(documento: string): Window | null {
  const tab = tryOpenBlankTab();
  if (tab) {
    tab.opener = null;
    renderGmailWaitingScreen(tab, documento);
  }
  return tab;
}

/** Popup-blocking extensions can replace window.open, which then throws */
function tryOpenBlankTab(): Window | null {
  try {
    return window.open("", "_blank");
  } catch (error) {
    console.error("window.open is not available:", error);
    return null;
  }
}

/**
 * Opens a Gmail draft with the PDF attached. If the user has not granted Gmail
 * access, or the draft fails, downloads the PDF to be attached by hand.
 */
export async function openInGmail(tab: Window | null, message: GmailMessage) {
  const draft = await tryCreateDraft(message);

  if (draft.url) {
    showInTab(tab, draft.url, "Borrador creado en Gmail con el PDF adjunto.");
    return;
  }

  downloadFile(message.pdf, message.filename);
  const composeUrl =
    `https://mail.google.com/mail/?view=cm&fs=1` +
    `&to=${encodeURIComponent(message.to ?? "")}` +
    `&su=${encodeURIComponent(message.subject)}` +
    `&body=${encodeURIComponent(message.body)}`;
  showInTab(
    tab,
    composeUrl,
    "PDF descargado. Por favor, adjunta el archivo en Gmail.",
    draft.failed
      ? "No se ha podido adjuntar automáticamente. Si se repite, desconecta y vuelve a conectar Google en Calendario."
      : "Para adjuntarlo automáticamente, conecta (o reconecta) Google en Calendario.",
  );
}

async function tryCreateDraft(
  message: GmailMessage,
): Promise<{ url: string | null; failed: boolean }> {
  try {
    const formData = new FormData();
    formData.set("to", message.to ?? "");
    formData.set("subject", message.subject);
    formData.set("body", message.body);
    formData.set("pdf", message.pdf, message.filename);
    const result = await createGmailDraft(formData);
    return result.success
      ? { url: result.data.url, failed: false }
      : { url: null, failed: true };
  } catch (error) {
    console.error("Error creating Gmail draft:", error);
    return { url: null, failed: true };
  }
}

/** If the browser blocked the tab, offers a button: a new click is allowed */
function showInTab(
  tab: Window | null,
  url: string,
  message: string,
  description?: string,
) {
  if (tab && !tab.closed) {
    tab.location.href = url;
    toast.success(message, { description });
    return;
  }

  toast.warning(`${message} No se ha podido abrir Gmail.`, {
    description,
    duration: Infinity,
    closeButton: true,
    action: {
      label: "Abrir Gmail",
      onClick: () => openWithLink(url),
    },
  });
}

/** A real link works even where window.open does not */
function openWithLink(url: string) {
  const link = document.createElement("a");
  link.href = url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

function downloadFile(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
