import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

// Suppress noisy Deriv SmartChart promise rejections caused by the Flutter
// chart engine probing assets before their proper paths are registered.
// These are non-fatal and fully recovered from internally by SmartChart, but
// the dev runtime-error overlay would otherwise pop up over the chart.
function isSmartChartNoise(text: string): boolean {
  return (
    text.includes("FormatException") ||
    text.includes("Unexpected token '<'") ||
    text.includes("<!DOCTYPE") ||
    text.includes("is not valid JSON") ||
    text.includes("smartcharts") ||
    text.includes("flutter")
  );
}

window.addEventListener(
  "unhandledrejection",
  (event) => {
    const reason = (event as PromiseRejectionEvent).reason;
    const text =
      typeof reason === "string"
        ? reason
        : reason && typeof reason.message === "string"
          ? reason.message
          : "";
    if (isSmartChartNoise(text)) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  },
  true,
);

window.addEventListener(
  "error",
  (event) => {
    const msg = String(event.message || "");
    if (isSmartChartNoise(msg)) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  },
  true,
);

createRoot(document.getElementById("root")!).render(<App />);
