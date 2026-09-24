"use client";

import { messages } from "@/lib/messages";

const t = messages.errorPage;

/** The last resort, when even the root layout failed: plain HTML with no dependencies. */
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "system-ui, sans-serif", background: "#fff", color: "#111", textAlign: "center", padding: 24 }}>
        <main style={{ maxWidth: 420 }}>
          <h1 style={{ fontSize: 22, fontWeight: 600, margin: "0 0 8px" }}>{t.title}</h1>
          <p style={{ fontSize: 14, color: "#555", margin: "0 0 20px" }}>{t.body}</p>
          <button type="button" onClick={reset} style={{ font: "inherit", fontSize: 14, padding: "8px 14px", borderRadius: 8, border: "1px solid #111", background: "#111", color: "#fff", cursor: "pointer" }}>
            {t.retry}
          </button>
        </main>
      </body>
    </html>
  );
}
