"use client";

// Last-resort screen if the root layout itself fails. It has no site styles, so it styles itself.
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: "system-ui, sans-serif", background: "#f8fafc", color: "#0f172a" }}>
        <title>Something went wrong | Accunet Inc.</title>
        <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24, textAlign: "center" }}>
          <div style={{ maxWidth: 420 }}>
            <h1 style={{ fontSize: 24, margin: "0 0 8px" }}>Something didn&apos;t load</h1>
            <p style={{ color: "#475569", fontSize: 14, lineHeight: 1.6 }}>Please try again in a moment. If it keeps happening, email info@accunetinc.net.</p>
            <button onClick={() => retry()} style={{ marginTop: 16, height: 40, padding: "0 18px", border: 0, borderRadius: 8, background: "#0033a0", color: "#fff", fontWeight: 700, cursor: "pointer" }}>
              Try again
            </button>
          </div>
        </main>
      </body>
    </html>
  );
}
