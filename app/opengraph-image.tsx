import { ImageResponse } from "next/og";

// Social share preview (Facebook, LinkedIn, WhatsApp, X), generated at build time.
export const alt = "Accunet Inc. — Technology built around your business goals";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "80px",
          background: "linear-gradient(135deg, #0033a0 0%, #001a5e 100%)",
          color: "white",
        }}
      >
        <div style={{ fontSize: 64, color: "#8ecbff", letterSpacing: -1 }}>Accunet Inc.</div>
        <div style={{ marginTop: 28, fontSize: 60, fontWeight: 800, lineHeight: 1.15, maxWidth: 950, display: "flex", flexWrap: "wrap" }}>
          Technology built around&nbsp;<span style={{ color: "#ffc91f" }}>your</span>&nbsp;business goals
        </div>
        <div style={{ marginTop: 32, fontSize: 28, color: "rgba(255,255,255,0.8)" }}>
          Web development · Google Workspace · Microsoft 365 · Cloud · Remote IT support
        </div>
      </div>
    ),
    size,
  );
}
