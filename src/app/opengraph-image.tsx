import { ImageResponse } from "next/og";

export const alt = "BEYOND THE CODE — Arif Erdem Taşgın";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#08090C",
          color: "#F0F0E8",
          padding: "64px 72px",
          fontFamily: "sans-serif",
          border: "1px solid rgba(240,240,232,0.14)",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "14px",
              fontSize: "22px",
              color: "#A6ABB8",
            }}
          >
            <div
              style={{
                width: "14px",
                height: "14px",
                borderRadius: "999px",
                backgroundColor: "#9299FF",
              }}
            />
            <span>Arif Erdem Taşgın</span>
          </div>
          <div
            style={{
              fontSize: "18px",
              color: "#9299FF",
              border: "1px solid rgba(146,153,255,0.5)",
              padding: "8px 16px",
            }}
          >
            Computer Engineering • Marmara University
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div
            style={{
              fontSize: "84px",
              fontWeight: 700,
              letterSpacing: "-0.03em",
              lineHeight: 1,
            }}
          >
            BEYOND THE CODE.
          </div>
          <div
            style={{
              fontSize: "28px",
              color: "#A6ABB8",
              maxWidth: "820px",
              lineHeight: 1.35,
            }}
          >
            C • Java • Python • Machine Learning • Ask Arif AI (RAG)
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "1px solid rgba(240,240,232,0.15)",
            paddingTop: "24px",
            fontSize: "18px",
            color: "#A6ABB8",
          }}
        >
          <span>Open to Software Engineering &amp; AI/ML Internships</span>
          <span style={{ color: "#9299FF" }}>github.com/Arif1138</span>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
