import { ImageResponse } from "next/og";

export const alt = "Niko — Private PCOS Cycle & Symptom Companion";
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
          padding: "64px 72px",
          background: "#F8F5F0",
          color: "#302B35",
          fontFamily: "system-ui, -apple-system, sans-serif",
        }}
      >
        {/* Top brand lockup */}
        <div style={{ display: "flex", alignItems: "center", gap: "20px" }}>
          <svg width="72" height="72" viewBox="0 0 40 40" fill="none">
            <rect
              x="1"
              y="1"
              width="38"
              height="38"
              rx="12"
              fill="#F0E9F5"
              stroke="#E6DEEA"
              strokeWidth="1.25"
            />
            <path
              d="M27.8 13.6C25.9 11.4 23.1 10 20 10C14.5 10 10 14.5 10 20C10 22.8 11.1 25.3 13 27.1"
              stroke="#6E4E83"
              strokeWidth="2.8"
              strokeLinecap="round"
            />
            <path
              d="M12.2 26.4C14.1 28.6 16.9 30 20 30C25.5 30 30 25.5 30 20C30 17.2 28.9 14.7 27 12.9"
              stroke="#A78BB8"
              strokeWidth="2.8"
              strokeLinecap="round"
            />
            <circle cx="13.5" cy="13.8" r="1.7" fill="#A7B8A1" />
            <circle cx="26.5" cy="26.2" r="1.7" fill="#A7B8A1" />
            <circle cx="20" cy="20" r="4.2" fill="#8A3D54" />
            <circle cx="18.7" cy="18.7" r="1.2" fill="#FDFCFA" opacity="0.65" />
          </svg>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span
              style={{
                fontSize: "40px",
                fontWeight: 800,
                letterSpacing: "-0.03em",
                color: "#302B35",
              }}
            >
              Niko
            </span>
            <span style={{ fontSize: "20px", color: "#5C5462" }}>
              Private PCOS companion
            </span>
          </div>
        </div>

        {/* Center headline */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "18px",
            maxWidth: "960px",
          }}
        >
          <div
            style={{
              fontSize: "58px",
              fontWeight: 800,
              lineHeight: 1.12,
              letterSpacing: "-0.03em",
              color: "#302B35",
            }}
          >
            A calm space to understand your PCOS patterns.
          </div>
          <div
            style={{
              fontSize: "26px",
              lineHeight: 1.4,
              color: "#5C5462",
            }}
          >
            Track irregular cycles, symptoms, daily habits, and clinical records
            privately on your device—with doctor-ready PDF summaries.
          </div>
        </div>

        {/* Bottom pills & domain */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", gap: "14px" }}>
            {["100% On-Device", "Zero Accounts", "Doctor Visit PDF"].map(
              (pill) => (
                <div
                  key={pill}
                  style={{
                    padding: "10px 20px",
                    borderRadius: "999px",
                    background: "#F0E9F5",
                    border: "1px solid #CFC2D6",
                    color: "#6E4E83",
                    fontSize: "20px",
                    fontWeight: 600,
                  }}
                >
                  {pill}
                </div>
              )
            )}
          </div>
          <span
            style={{
              fontSize: "22px",
              fontWeight: 600,
              color: "#6E4E83",
            }}
          >
            niko.rajinsakha.com.np
          </span>
        </div>
      </div>
    ),
    { ...size }
  );
}
