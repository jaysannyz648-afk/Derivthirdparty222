import { createRoot } from "react-dom/client";
import * as ReactDOMNs from "react-dom";
import ReactDOMDefault from "react-dom";
import App from "./App";
import "./index.css";

// React 19 removed `findDOMNode`, but the bundled @deriv/deriv-charts ships an
// older react-transition-group whose <Transition> calls it on every update.
// Without this shim, the chart subtree throws
// "import_react_dom.default.findDOMNode is not a function" and crashes.
// Walk the React fiber attached to the class-component instance to locate the
// underlying DOM node, mirroring the legacy behavior.
type FiberLike = {
  stateNode?: unknown;
  child?: FiberLike | null;
  sibling?: FiberLike | null;
};
type ReactInstance = {
  _reactInternals?: FiberLike;
  _reactInternalFiber?: FiberLike;
  nodeType?: number;
};
function isElement(node: unknown): node is Element {
  return (
    typeof node === "object" &&
    node !== null &&
    (node as { nodeType?: number }).nodeType === 1
  );
}
function findHostNode(fiber: FiberLike | null | undefined): Element | null {
  if (!fiber) return null;
  if (isElement(fiber.stateNode)) return fiber.stateNode;
  let child = fiber.child;
  while (child) {
    const found = findHostNode(child);
    if (found) return found;
    child = child.sibling;
  }
  return null;
}
const findDOMNodePolyfill = (
  component: ReactInstance | Element | null,
): Element | null => {
  if (component == null) return null;
  if (isElement(component)) return component;
  const fiber =
    (component as ReactInstance)._reactInternals ||
    (component as ReactInstance)._reactInternalFiber;
  return findHostNode(fiber);
};
// Patch every shape consumers may import: the ESM namespace, the CJS-interop
// default export, and (defensively) any nested `default` chain. The deriv
// chart bundle reaches in via `react_dom.default.findDOMNode`, so the default
// object is the one that actually has to expose the function.
function patchTarget(target: unknown) {
  if (!target || typeof target !== "object") return;
  const t = target as Record<string, unknown>;
  if (typeof t.findDOMNode !== "function") {
    try {
      t.findDOMNode = findDOMNodePolyfill;
    } catch {}
  }
}
patchTarget(ReactDOMNs);
patchTarget(ReactDOMDefault);
patchTarget((ReactDOMNs as { default?: unknown }).default);
patchTarget((ReactDOMDefault as unknown as { default?: unknown }).default);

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
