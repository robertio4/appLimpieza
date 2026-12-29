import { DATOS_EMPRESA } from "@/lib/constants";

// The tab is a blank document without the app's stylesheet, so these values
// repeat the ones of the login screen (Tailwind neutral palette, text-2xl).
const STYLES = `
  :root { color-scheme: light; }
  body {
    margin: 0;
    min-height: 100vh;
    min-height: 100dvh;
    box-sizing: border-box;
    padding: 24px;
    display: grid;
    place-items: center;
    background: #fafafa;
    color: #171717;
    font: 16px/1.5 ui-sans-serif, system-ui, sans-serif;
    -webkit-font-smoothing: antialiased;
  }
  main { max-width: 28rem; text-align: center; }
  img { display: block; width: 57px; height: 64px; margin: 0 auto 24px; }
  h1 {
    margin: 0;
    font-size: 24px;
    line-height: 32px;
    font-weight: 700;
    overflow-wrap: anywhere;
    text-wrap: balance;
  }
  p {
    margin: 8px 0 0;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    color: #525252;
  }
  svg { flex: none; animation: spin 1s linear infinite; }
  @keyframes spin { to { transform: rotate(360deg); } }
  @media (prefers-reduced-motion: reduce) { svg { animation: none; } }
`;

// The icon is Loader2 from lucide, the one used by the app's buttons
const CONTENT = `
  <main role="status">
    <img src="/logo.png" alt="" width="57" height="64">
    <h1></h1>
    <p>
      <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>
      Se abrirá Gmail en unos segundos
    </p>
  </main>
`;

/**
 * Shows a waiting screen in the blank tab reserved for Gmail.
 * @param documento - What is being prepared, e.g. "la factura 2026-0001"
 */
export function renderGmailWaitingScreen(tab: Window, documento: string) {
  const doc = tab.document;
  const title = `Preparando ${documento}`;

  doc.documentElement.lang = "es";
  doc.title = title;

  const viewport = doc.createElement("meta");
  viewport.name = "viewport";
  viewport.content = "width=device-width, initial-scale=1";
  const style = doc.createElement("style");
  style.textContent = STYLES;
  doc.head.append(viewport, style);

  doc.body.innerHTML = CONTENT;
  // As text, never as HTML: the number comes from the database
  doc.querySelector("h1")!.textContent = title;
  doc.querySelector("img")!.alt = DATOS_EMPRESA.nombre;
}
