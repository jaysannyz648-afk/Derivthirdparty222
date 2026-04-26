import { Link } from "wouter";
import { useDeriv } from "@/context/DerivContext";
import DerivChart from "@/components/DerivChart";

export default function ChartsPage() {
  const { status, activeSymbols, currentSymbol, setCurrentSymbol, reconnect } = useDeriv();

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#f7f8fa",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <Link
        href="/"
        style={{
          position: "fixed",
          top: 12,
          right: 12,
          zIndex: 10000,
          fontSize: 13,
          color: "#ffffff",
          fontWeight: 700,
          textDecoration: "none",
          padding: "10px 16px",
          borderRadius: 999,
          background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
          boxShadow: "0 4px 14px rgba(102,126,234,0.45)",
          display: "inline-flex",
          alignItems: "center",
          gap: 6,
        }}
      >
        ← Back to Main View
      </Link>
      <header
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 16,
          padding: "12px 20px",
          background: "#ffffff",
          borderBottom: "1px solid #e6e8ec",
          flexWrap: "wrap",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
          <Link
            href="/"
            style={{
              fontSize: 14,
              color: "#1f2937",
              fontWeight: 600,
              textDecoration: "none",
              padding: "8px 14px",
              borderRadius: 8,
              border: "1px solid #c7d2fe",
              background: "#eef2ff",
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            ← Back to Main View
          </Link>
          <h2 style={{ fontSize: 18, margin: 0, color: "#111827", fontWeight: 700 }}>
            Charts
          </h2>
          <span
            style={{
              display: "inline-block",
              padding: "3px 8px",
              borderRadius: 999,
              fontSize: 11,
              fontWeight: 600,
              background: status === "connected" ? "#d1fae5" : "#fee2e2",
              color: status === "connected" ? "#065f46" : "#991b1b",
            }}
          >
            {status === "connected" ? "Live" : "Offline"}
          </span>
        </div>

        <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
          <label style={{ fontSize: 12, color: "#6b7280", fontWeight: 600 }}>Market</label>
          <select
            value={currentSymbol}
            onChange={(e) => setCurrentSymbol(e.target.value)}
            style={{
              padding: "8px 12px",
              borderRadius: 8,
              border: "1px solid #e6e8ec",
              fontSize: 14,
              background: "#ffffff",
              color: "#111827",
              cursor: "pointer",
              minWidth: 200,
            }}
          >
            {activeSymbols.length === 0 && (
              <option value="">Loading markets…</option>
            )}
            {activeSymbols.map((s) => (
              <option key={s.symbol} value={s.symbol}>
                {s.display_name}
              </option>
            ))}
          </select>
          <button
            onClick={reconnect}
            style={{
              padding: "8px 12px",
              borderRadius: 8,
              border: "1px solid #e6e8ec",
              fontSize: 14,
              background: "#ffffff",
              color: "#111827",
              cursor: "pointer",
            }}
          >
            Reconnect
          </button>
        </div>
      </header>

      <main
        style={{
          flex: 1,
          padding: 16,
          display: "flex",
          flexDirection: "column",
        }}
      >
        <div
          style={{
            flex: 1,
            background: "#ffffff",
            border: "1px solid #e6e8ec",
            borderRadius: 12,
            overflow: "hidden",
            minHeight: "calc(100vh - 110px)",
          }}
        >
          <DerivChart
            defaultSymbol={currentSymbol || "R_10"}
            height="calc(100vh - 110px)"
          />
        </div>
      </main>
    </div>
  );
}
