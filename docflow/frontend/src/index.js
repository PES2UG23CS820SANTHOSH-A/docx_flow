import React from "react";
import ReactDOM from "react-dom/client";
import { Toaster } from "react-hot-toast";
import App from "./App";

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(
  <>
    <App />
    <Toaster
      position="bottom-right"
      toastOptions={{
        style: {
          background: "#1a1a1a",
          color: "#f0f0f0",
          border: "1px solid #2a2a2a",
          fontFamily: "Space Mono, monospace",
          fontSize: "13px",
        },
        success: { iconTheme: { primary: "#47ff8a", secondary: "#000" } },
        error: { iconTheme: { primary: "#ff4747", secondary: "#000" } },
      }}
    />
  </>
);
