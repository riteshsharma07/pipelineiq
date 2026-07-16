import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          background: "#f6f5f0",
          color: "#16211d",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          fontFamily: "Arial",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ fontSize: 34, fontWeight: 700 }}>PipelineIQ</div>
          <div style={{ color: "#557a68", fontSize: 26 }}>Sales Forecasting CRM</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 76, fontWeight: 800, lineHeight: 1.04, maxWidth: 880 }}>
            Forecast revenue from every active deal.
          </div>
          <div style={{ marginTop: 28, color: "#607067", fontSize: 30, maxWidth: 820, lineHeight: 1.35 }}>
            Auth, roles, deal CRUD, weighted analytics, CSV export, audit logs, and production-ready docs.
          </div>
        </div>
        <div style={{ display: "flex", gap: 20 }}>
          {["$428K open pipeline", "$251K weighted", "4 core views"].map((item) => (
            <div
              key={item}
              style={{
                border: "2px solid #d8d2c1",
                background: "#ffffff",
                padding: "22px 28px",
                fontSize: 28,
                fontWeight: 700,
                display: "flex",
              }}
            >
              {item}
            </div>
          ))}
        </div>
      </div>
    ),
    size,
  );
}
