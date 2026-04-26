import React, { useEffect } from "react";

export interface ChartTypeOption {
  id: string;
  label: string;
  icon: React.ReactNode;
}

export interface IntervalOption {
  granularity: number;
  label: string;
}

export const CHART_TYPES: ChartTypeOption[] = [
  {
    id: "line",
    label: "Area",
    icon: (
      <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
        <path
          d="M3 22 L9 14 L13 18 L19 9 L25 15 L25 22 Z"
          fill="rgba(102,126,234,0.25)"
          stroke="#667eea"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  {
    id: "candle",
    label: "Candle",
    icon: (
      <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
        <line x1="8" y1="4" x2="8" y2="24" stroke="#16a34a" strokeWidth="1.4" />
        <rect x="5" y="9" width="6" height="10" fill="#16a34a" />
        <line x1="20" y1="3" x2="20" y2="25" stroke="#dc2626" strokeWidth="1.4" />
        <rect x="17" y="8" width="6" height="12" fill="#dc2626" />
      </svg>
    ),
  },
  {
    id: "hollow_candle",
    label: "Hollow",
    icon: (
      <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
        <line x1="8" y1="4" x2="8" y2="24" stroke="#16a34a" strokeWidth="1.4" />
        <rect x="5" y="9" width="6" height="10" fill="none" stroke="#16a34a" strokeWidth="1.6" />
        <line x1="20" y1="3" x2="20" y2="25" stroke="#dc2626" strokeWidth="1.4" />
        <rect x="17" y="8" width="6" height="12" fill="none" stroke="#dc2626" strokeWidth="1.6" />
      </svg>
    ),
  },
  {
    id: "colored_bar",
    label: "OHLC",
    icon: (
      <svg width="28" height="28" viewBox="0 0 28 28" fill="none" stroke="#dc2626" strokeWidth="1.6" strokeLinecap="round">
        <line x1="8" y1="4" x2="8" y2="24" stroke="#16a34a" />
        <line x1="4" y1="10" x2="8" y2="10" stroke="#16a34a" />
        <line x1="8" y1="18" x2="12" y2="18" stroke="#16a34a" />
        <line x1="20" y1="3" x2="20" y2="25" />
        <line x1="16" y1="9" x2="20" y2="9" />
        <line x1="20" y1="20" x2="24" y2="20" />
      </svg>
    ),
  },
];

export const INTERVALS: IntervalOption[] = [
  { granularity: 0, label: "1 tick" },
  { granularity: 60, label: "1 minute" },
  { granularity: 120, label: "2 minutes" },
  { granularity: 180, label: "3 minutes" },
  { granularity: 300, label: "5 minutes" },
  { granularity: 600, label: "10 minutes" },
  { granularity: 900, label: "15 minutes" },
  { granularity: 1800, label: "30 minutes" },
  { granularity: 3600, label: "1 hour" },
  { granularity: 7200, label: "2 hours" },
  { granularity: 14400, label: "4 hours" },
  { granularity: 28800, label: "8 hours" },
  { granularity: 86400, label: "1 day" },
];

export interface ChartTypesModalProps {
  open: boolean;
  chartType: string;
  granularity: number;
  onChartType: (id: string) => void;
  onGranularity: (g: number) => void;
  onClose: () => void;
}

const ChartTypesModal: React.FC<ChartTypesModalProps> = ({
  open,
  chartType,
  granularity,
  onChartType,
  onGranularity,
  onClose,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(15,23,42,0.55)",
        zIndex: 99999,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
        animation: "ctmFade 0.18s ease-out",
      }}
    >
      <style>{`
        @keyframes ctmFade { from { opacity:0; } to { opacity:1; } }
        @keyframes ctmPop { from { opacity:0; transform: translateY(8px) scale(0.97); } to { opacity:1; transform: none; } }
      `}</style>
      <div
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Chart types"
        style={{
          width: "min(560px, 100%)",
          background: "#ffffff",
          borderRadius: 12,
          boxShadow: "0 20px 60px rgba(0,0,0,0.25)",
          padding: 24,
          animation: "ctmPop 0.22s cubic-bezier(0.2,0.8,0.2,1)",
          maxHeight: "calc(100vh - 32px)",
          overflowY: "auto",
          fontFamily: "Inter, 'Segoe UI', sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 18,
          }}
        >
          <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: "#111827" }}>
            Chart types
          </h3>
          <button
            onClick={onClose}
            aria-label="Close"
            style={{
              background: "transparent",
              border: "none",
              cursor: "pointer",
              padding: 6,
              borderRadius: 8,
              color: "#6b7280",
              lineHeight: 1,
            }}
          >
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path d="M5 5 L15 15 M15 5 L5 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(4, 1fr)",
            gap: 8,
            marginBottom: 22,
          }}
        >
          {CHART_TYPES.map((ct) => {
            const active = ct.id === chartType;
            return (
              <button
                key={ct.id}
                onClick={() => {
                  onChartType(ct.id);
                }}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 8,
                  padding: "16px 8px",
                  borderRadius: 10,
                  border: active ? "1.5px solid #667eea" : "1.5px solid transparent",
                  background: active ? "#eef2ff" : "#f9fafb",
                  cursor: "pointer",
                  transition: "background 0.15s, border 0.15s",
                  color: "#111827",
                }}
              >
                <span style={{ opacity: active ? 1 : 0.55 }}>{ct.icon}</span>
                <span
                  style={{
                    fontSize: 13,
                    fontWeight: active ? 700 : 500,
                    color: active ? "#111827" : "#6b7280",
                  }}
                >
                  {ct.label}
                </span>
              </button>
            );
          })}
        </div>

        <h4 style={{ margin: "0 0 10px 0", fontSize: 14, fontWeight: 700, color: "#111827" }}>
          Time interval
        </h4>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(4, 1fr)",
            gap: 8,
          }}
        >
          {INTERVALS.map((iv) => {
            const active = iv.granularity === granularity;
            return (
              <button
                key={iv.granularity}
                onClick={() => {
                  onGranularity(iv.granularity);
                }}
                style={{
                  padding: "10px 8px",
                  borderRadius: 8,
                  border: active ? "1.5px solid #667eea" : "1.5px solid transparent",
                  background: active ? "#eef2ff" : "transparent",
                  cursor: "pointer",
                  fontSize: 13,
                  fontWeight: active ? 700 : 500,
                  color: active ? "#111827" : "#374151",
                  transition: "background 0.15s, border 0.15s",
                  textAlign: "center",
                }}
              >
                {iv.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default ChartTypesModal;
