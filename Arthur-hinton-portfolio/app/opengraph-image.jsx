import { ImageResponse } from "next/og";

// The card shown when the site is shared on LinkedIn, Slack, iMessage etc.
export const alt = "Arthur Hinton: growth, writing and things I've built";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OgImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#d9d9d9",
          padding: 40,
        }}
      >
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            background: "#ffffff",
            borderRadius: 24,
            padding: "56px 64px",
            color: "#111",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 22, fontWeight: 600 }}>
            <span>Melbourne, AU</span>
            <span>WORK · WRITING · PROJECTS</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 104, fontWeight: 700, letterSpacing: -4, lineHeight: 1 }}>Arthur Hinton</div>
            <div style={{ fontSize: 34, marginTop: 20, color: "#6b6b6b" }}>
              Growth at InvestorHub. Partner at Empty Labs. Builds small tools in the open.
            </div>
          </div>
        </div>
      </div>
    ),
    size
  );
}
