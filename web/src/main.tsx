import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { countVisit } from "./visits";
import "./styles.css";

const root = document.getElementById("root");
if (!root) throw new Error("Missing app root.");

if (import.meta.env.VISIT_ENDPOINT) {
    try { countVisit(import.meta.env.VISIT_ENDPOINT); } catch { /* Analytics must never prevent startup. */ }
}

createRoot(root).render(
    <StrictMode>
        <App />
    </StrictMode>,
);
