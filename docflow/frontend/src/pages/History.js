import React, { useEffect, useState } from "react";
import { listDocuments, getDocument, deleteDocument } from "../utils/api";
import toast from "react-hot-toast";

export default function History({ onNavigate }) {
  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [detail, setDetail] = useState(null);
  const [polling, setPolling] = useState(null);

  const load = () => {
    listDocuments()
      .then((r) => setDocs(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    const p = setInterval(load, 5000); // poll every 5s for status updates
    setPolling(p);
    return () => clearInterval(p);
  }, []);

  const openDetail = async (id) => {
    setSelected(id);
    try {
      const r = await getDocument(id);
      setDetail(r.data);
    } catch {
      toast.error("Failed to load document");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this document and its records?")) return;
    try {
      await deleteDocument(id);
      toast.success("Deleted");
      setSelected(null);
      setDetail(null);
      load();
    } catch {
      toast.error("Delete failed");
    }
  };

  const statusColor = (s) => ({
    uploaded: "var(--muted)",
    processing: "var(--warn)",
    extracted: "var(--ok)",
    reviewed: "var(--accent)",
    failed: "var(--danger)",
  }[s] || "var(--muted)");

  const confColor = (v) => {
    if (v >= 0.8) return "var(--ok)";
    if (v >= 0.5) return "var(--warn)";
    return "var(--danger)";
  };

  if (loading) return <div className="loading"><div className="spinner" /><div>Loading history...</div></div>;

  return (
    <div style={{ display: "flex", gap: 24 }}>
      {/* List */}
      <div style={{ flex: "0 0 340px" }}>
        <div className="page-header">
          <div className="page-title">History</div>
          <div className="page-sub">{docs.length} document(s)</div>
        </div>

        {docs.length === 0 && (
          <div className="card" style={{ textAlign: "center", padding: 40, color: "var(--muted)", fontFamily: "Space Mono", fontSize: 13 }}>
            No documents uploaded yet.<br />
            <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={() => onNavigate("upload")}>Upload now</button>
          </div>
        )}

        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {docs.map((d) => (
            <div
              key={d.id}
              onClick={() => openDetail(d.id)}
              style={{
                background: selected === d.id ? "var(--surface2)" : "var(--surface)",
                border: `1px solid ${selected === d.id ? "var(--accent)" : "var(--border)"}`,
                borderRadius: 6,
                padding: "14px 16px",
                cursor: "pointer",
                transition: "all 0.15s",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                <span style={{ fontFamily: "Space Mono", fontSize: 11, color: "var(--muted)" }}>#{d.id}</span>
                <span style={{ width: 8, height: 8, borderRadius: "50%", background: statusColor(d.status), display: "inline-block" }} />
              </div>
              <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 4, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {d.filename}
              </div>
              <div style={{ fontSize: 11, color: "var(--muted)", fontFamily: "Space Mono" }}>
                {new Date(d.uploaded_at).toLocaleString()}
              </div>
              <div style={{ marginTop: 6 }}>
                <span className={`badge ${
                  d.status === "extracted" ? "badge-ok" :
                  d.status === "failed" ? "badge-danger" :
                  d.status === "processing" ? "badge-warn" :
                  d.status === "reviewed" ? "badge-accent" : "badge-muted"
                }`}>{d.status.toUpperCase()}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Detail */}
      {selected && detail && (
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 24 }}>
            <div>
              <div style={{ fontSize: 20, fontWeight: 700, marginBottom: 4 }}>{detail.document.filename}</div>
              <div style={{ fontFamily: "Space Mono", fontSize: 12, color: "var(--muted)" }}>
                {detail.document.file_type?.toUpperCase()} · {new Date(detail.document.uploaded_at).toLocaleString()}
              </div>
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              {detail.record && (
                <button className="btn btn-primary" onClick={() => onNavigate("records")}>
                  Edit Records →
                </button>
              )}
              <button className="btn btn-danger" onClick={() => handleDelete(selected)}>Delete</button>
            </div>
          </div>

          {detail.document.status === "processing" && (
            <div className="card" style={{ textAlign: "center", padding: 40 }}>
              <div className="spinner" style={{ margin: "0 auto 12px" }} />
              <div style={{ fontFamily: "Space Mono", fontSize: 13, color: "var(--warn)" }}>
                Gemini AI is processing this document...
              </div>
              <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 6 }}>Auto-refreshing every 5s</div>
            </div>
          )}

          {detail.document.status === "failed" && (
            <div className="error-list">
              <div className="error-item">⚠ Extraction failed: {detail.document.error_message}</div>
            </div>
          )}

          {detail.record && (
            <div className="card">
              <div className="section-title">Extracted Data</div>

              {detail.record.validation_errors?.length > 0 && (
                <div className="error-list" style={{ marginBottom: 20 }}>
                  {detail.record.validation_errors.map((e, i) => (
                    <div key={i} className="error-item">▸ <strong>{e.field}:</strong> {e.message}</div>
                  ))}
                </div>
              )}

              <div className="form-grid">
                {[
                  ["Date", "date"], ["Shift", "shift"], ["Employee #", "employee_number"],
                  ["Operation Code", "operation_code"], ["Machine #", "machine_number"],
                  ["Work Order", "work_order_number"], ["Qty Produced", "quantity_produced"],
                  ["Time (hrs)", "time_taken"],
                ].map(([label, key]) => {
                  const conf = detail.record.confidence_scores?.[key];
                  const isErr = detail.record.validation_errors?.some((e) => e.field === key);
                  return (
                    <div key={key} className="form-group">
                      <div className="form-label">
                        {label}
                        {conf !== undefined && (
                          <span style={{ color: confColor(conf), fontSize: 10 }}>{Math.round(conf * 100)}%</span>
                        )}
                      </div>
                      <div style={{
                        fontFamily: "Space Mono",
                        fontSize: 13,
                        padding: "8px 10px",
                        background: "var(--bg)",
                        border: `1px solid ${isErr ? "var(--danger)" : "var(--border)"}`,
                        borderRadius: 4,
                        color: detail.record[key] !== null ? "var(--text)" : "var(--muted)",
                      }}>
                        {detail.record[key] !== null && detail.record[key] !== undefined ? String(detail.record[key]) : "—"}
                      </div>
                      {conf !== undefined && (
                        <div className="conf-bar">
                          <div className="conf-track">
                            <div className="conf-fill" style={{ width: `${conf * 100}%`, background: confColor(conf) }} />
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {detail.record.notes && (
                <div style={{ marginTop: 16, fontFamily: "Space Mono", fontSize: 12, color: "var(--muted)", padding: "10px", background: "var(--bg)", borderRadius: 4 }}>
                  {detail.record.notes}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
