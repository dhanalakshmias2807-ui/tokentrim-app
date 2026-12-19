import { ImageResponse } from "next/og";

export const alt = "TokenTrim: find out how much you could save on your LLM bill";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          gap: 24,
          padding: 72,
          background: "#0a0a0a",
          color: "#ffffff",
        }}
      >
        <div style={{ display: "flex", color: "#34d399", fontSize: 30, fontWeight: 700, letterSpacing: 2 }}>
          TOKENTRIM
        </div>
        <div style={{ display: "flex", fontSize: 80, fontWeight: 700 }}>
          How much could you save on your LLM bill?
        </div>
        <div style={{ display: "flex", fontSize: 36, color: "#a1a1aa" }}>
          Cheaper models, routing, caching and batching, priced from official list prices.
        </div>
      </div>
    ),
    size,
  );
}
