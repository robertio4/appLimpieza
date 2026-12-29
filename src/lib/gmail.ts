import { toast } from "sonner";

interface GmailDraft {
  to: string | null;
  subject: string;
  body: string;
}

/**
 * Reserves the tab where Gmail will be shown. Must be called synchronously in
 * the click handler, before any `await`: browsers block window.open() once a
 * few seconds have passed since the click (e.g. while the PDF is generated).
 */
export function openGmailTab(): Window | null {
  const tab = window.open("", "_blank");
  if (tab) {
    tab.opener = null;
    tab.document.title = "Abriendo Gmail…";
    tab.document.body.textContent = "Generando el PDF y abriendo Gmail…";
  }
  return tab;
}

/**
 * Loads the Gmail compose window in the reserved tab. If the browser blocked
 * the tab, offers a button instead, since a new click is always allowed.
 */
export function showGmailDraft(tab: Window | null, draft: GmailDraft) {
  const url =
    `https://mail.google.com/mail/?view=cm&fs=1` +
    `&to=${encodeURIComponent(draft.to ?? "")}` +
    `&su=${encodeURIComponent(draft.subject)}` +
    `&body=${encodeURIComponent(draft.body)}`;

  if (tab && !tab.closed) {
    tab.location.href = url;
    toast.success("PDF descargado. Por favor, adjunta el archivo en Gmail.");
    return;
  }

  toast.warning("PDF descargado, pero no se ha podido abrir Gmail.", {
    duration: Infinity,
    closeButton: true,
    action: {
      label: "Abrir Gmail",
      onClick: () => window.open(url, "_blank", "noopener"),
    },
  });
}
