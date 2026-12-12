import { ImageResponse } from "next/og";

// Home-screen icon for iPhone/iPad (also used to build favicon.ico).
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#0033a0" }}>
        <svg width="150" height="150" viewBox="0 0 64 64">
          <path d="M32 12 50 52h-9.2l-3.4-8H26.6l-3.4 8H14L32 12zm0 13.5L29.3 37h5.4L32 25.5z" fill="#ffffff" />
          <rect x="14" y="54" width="36" height="4" rx="2" fill="#ffc91f" />
        </svg>
      </div>
    ),
    size,
  );
}
