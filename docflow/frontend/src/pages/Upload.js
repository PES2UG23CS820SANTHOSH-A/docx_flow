import React, { useState, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { uploadDocument } from "../utils/api";
import toast from "react-hot-toast";

const ACCEPTED = { "image/jpeg": [], "image/png": [], "image/webp": [], "application/pdf": [] };

export default function Upload({ onNavigate }) {
  const [files, setFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [results, setResults] = useState([]);

  const onDrop = useCallback((accepted) => {
    setFiles((prev) => [
      ...prev,
      ...accepted.map((f) => ({ file: f, id: Math.random().toString(36).slice(2), progress: 0, status: "pending" })),
    ]);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: ACCEPTED,
    multiple: true,
  });

  const removeFile = (id) => setFiles((prev) => prev.filter((f) => f.id !== id));

  const uploadAll = async () => {
    setUploading(true);
    const newResults = [];

    for (const item of files) {
      setFiles((prev) =>
        prev.map((f) => (f.id === item.id ? { ...f, status: "uploading" } : f))
      );
      try {
        const res = await uploadDocument(item.file, (pct) => {
          setFiles((prev) =>
            prev.map((f) => (f.id === item.id ? { ...f, progress: pct } : f))
          );
        });
        setFiles((prev) =>
          prev.map((f) => (f.id === item.id ? { ...f, status: "done", progress: 100 } : f))
        );
        newResults.push({ name: item.file.name, id: res.data.id, success: true });
        toast.success(`${item.file.name} uploaded!`);
      } catch (e) {
        setFiles((prev) =>
          prev.map((f) => (f.id === item.id ? { ...f, status: "error" } : f))
        );
        newResults.push({ name: item.file.name, success: false, error: e?.response?.data?.detail || "Upload failed" });
        toast.error(`${item.file.name} failed`);
      }
    }

    setResults(newResults);
    setUploading(false);
  };

  const clearDone = () => {
    setFiles((prev) => prev.filter((f) => f.status !== "done"));
    setResults([]);
  };

  return (
    <div>
      <div className="page-header">
        <div className="page-title">Upload Documents</div>
        <div className="page-sub">JPG, PNG, WebP, or PDF — handwritten or semi-structured</div>
      </div>

      <div className="card" style={{ marginBottom: 24 }}>
        <div {...getRootProps({ className: `dropzone ${isDragActive ? "active" : ""}` })}>
          <input {...getInputProps()} />
          <div className="dropzone-icon">📄</div>
          <div className="dropzone-title">
            {isDragActive ? "Drop files here" : "Drag & drop files"}
          </div>
          <div className="dropzone-sub">or click to browse — JPEG, PNG, WebP, PDF supported</div>
        </div>
      </div>

      {files.length > 0 && (
        <div className="card" style={{ marginBottom: 24 }}>
          <div className="section-title">Queue ({files.length})</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 12, marginBottom: 20 }}>
            {files.map((f) => (
              <div key={f.id} style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <div style={{ flex: 1 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                    <span style={{ fontSize: 13, fontWeight: 600 }}>{f.file.name}</span>
                    <StatusChip status={f.status} />
                  </div>
                  <div className="progress-bar">
                    <div className="progress-fill" style={{ width: `${f.progress}%` }} />
                  </div>
                  <div style={{ fontSize: 11, color: "var(--muted)", fontFamily: "Space Mono", marginTop: 2 }}>
                    {(f.file.size / 1024).toFixed(1)} KB
                  </div>
                </div>
                {f.status === "pending" && (
                  <button className="btn btn-ghost" style={{ padding: "4px 8px", fontSize: 12 }} onClick={() => removeFile(f.id)}>✕</button>
                )}
              </div>
            ))}
          </div>

          <div style={{ display: "flex", gap: 10 }}>
            <button
              className="btn btn-primary"
              onClick={uploadAll}
              disabled={uploading || files.every((f) => f.status !== "pending")}
            >
              {uploading ? "Uploading..." : `↑ Upload ${files.filter((f) => f.status === "pending").length} file(s)`}
            </button>
            <button className="btn btn-ghost" onClick={clearDone}>Clear done</button>
          </div>
        </div>
      )}

      {results.length > 0 && (
        <div className="card">
          <div className="section-title">Results</div>
          {results.map((r, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 0", borderBottom: "1px solid var(--border)" }}>
              <span style={{ fontSize: 16 }}>{r.success ? "✓" : "✗"}</span>
              <span style={{ flex: 1, fontSize: 13 }}>{r.name}</span>
              {r.success ? (
                <button className="btn btn-ghost" style={{ fontSize: 12, padding: "4px 10px" }} onClick={() => onNavigate("history")}>
                  View →
                </button>
              ) : (
                <span style={{ fontSize: 12, color: "var(--danger)", fontFamily: "Space Mono" }}>{r.error}</span>
              )}
            </div>
          ))}
          <div style={{ marginTop: 16, color: "var(--muted)", fontFamily: "Space Mono", fontSize: 12 }}>
            Documents are being processed by Gemini AI in background. Check History to view extracted data.
          </div>
        </div>
      )}
    </div>
  );
}

function StatusChip({ status }) {
  const map = {
    pending: ["badge-muted", "PENDING"],
    uploading: ["badge-warn", "UPLOADING"],
    done: ["badge-ok", "DONE"],
    error: ["badge-danger", "ERROR"],
  };
  const [cls, label] = map[status] || ["badge-muted", status];
  return <span className={`badge ${cls}`}>{label}</span>;
}
