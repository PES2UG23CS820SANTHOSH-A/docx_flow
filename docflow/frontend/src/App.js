import React, { useState } from "react";
import Dashboard from "./pages/Dashboard";
import Upload from "./pages/Upload";
import Records from "./pages/Records";
import History from "./pages/History";
import "./App.css";

const NAV = [
  { id: "dashboard", label: "Dashboard", icon: "⬛" },
  { id: "upload", label: "Upload", icon: "↑" },
  { id: "records", label: "Records", icon: "▤" },
  { id: "history", label: "History", icon: "◷" },
];

export default function App() {
  const [page, setPage] = useState("dashboard");

  return (
    <div className="app">
      <nav className="sidebar">
        <div className="logo">
          <span className="logo-mark">DF</span>
          <span className="logo-text">DocFlow</span>
        </div>
        <div className="nav-links">
          {NAV.map((n) => (
            <button
              key={n.id}
              className={`nav-btn ${page === n.id ? "active" : ""}`}
              onClick={() => setPage(n.id)}
            >
              <span className="nav-icon">{n.icon}</span>
              <span>{n.label}</span>
            </button>
          ))}
        </div>
        <div className="sidebar-footer">
          <span>Manufacturing OCR</span>
          <span className="version">v1.0</span>
        </div>
      </nav>

      <main className="content">
        {page === "dashboard" && <Dashboard onNavigate={setPage} />}
        {page === "upload" && <Upload onNavigate={setPage} />}
        {page === "records" && <Records />}
        {page === "history" && <History onNavigate={setPage} />}
      </main>
    </div>
  );
}
