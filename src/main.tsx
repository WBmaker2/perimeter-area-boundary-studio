import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./app/App";
import "./styles/tokens.css";
import "./styles/app.css";
import "./styles/entrance.css";
import "./styles/report.css";
import "./styles/motion.css";

const rootElement = document.getElementById("root");
if (!rootElement) {
  throw new Error("화면을 그릴 루트 요소를 찾지 못했습니다.");
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
