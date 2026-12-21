import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { HelmetProvider } from "react-helmet-async";
import App, { preloadPage } from "./App.jsx";
import "./index.css";

const render = () =>
  createRoot(document.getElementById("root")).render(
    <StrictMode>
      <HelmetProvider>
        <App />
      </HelmetProvider>
    </StrictMode>,
  );

const waiting = preloadPage(window.location.pathname);
if (waiting) waiting.then(render, render);
else render();
