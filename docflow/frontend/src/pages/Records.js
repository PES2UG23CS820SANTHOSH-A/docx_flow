import React, { useEffect, useState } from "react";
import { listRecords, updateRecord } from "../utils/api";
import toast from "react-hot-toast";

const FIELDS = [
  { key: "date", label: "Date", type: "text" },
  { key: "shift", label: "Shift", type: "text" },
  { key: "employee_number", label: "Employee #", type: "text" },
  { key: "operation_code", label: "Op Code", type: "text" },
  { key: "machine_number", label: "Machine #", type: "text" },
  { key: "work_order_number", label: "Work Order", type: "text" },
  { key: "quantity_produced", label: "Qty Produced", type: "number" },
  { key: "time_taken", label: "Time (hrs)", type: "number" },
];

export default function Records() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterErrors, setFilterErrors] = useState(false);
  const [filterUnreviewed, setFilterUnreviewed] = useState(false);
  const [editing, setEditing] = useState(null); // record id
  const [editData, setEditData] = useState({});

  const load = () => {
    const params = {};
    if (search) params.search = search;
    if (filterErrors) params.has_errors = true;
    if (filterUnreviewed) params.is_reviewed = false;
    listRecords(params)
      .then((r) => setRecords(r.data))
      .catch(() => toast.error("Failed to load records"))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [search, filterErrors, filterUnreviewed]);

  const startEdit = (r) => {
    setEditing(r.id);
    setEditData({
      date: r.date || "",
      shift: r.shift || "",
      employee_number: r.employee_number || "",
      operation_code: r.operation_code || "",
      machine_number: r.machine_number || "",
      work_order_number: r.work_order_number || "",
      quantity_produced: r.quantity_produced ?? "",
      time_taken: r.time_taken ?? "",
      notes: r.notes || "",
    });
  };

  const saveEdit = async (id) => {
    try {
      const payload = { ...editData };
      if (payload.quantity_produced !== "") payload.quantity_produced = parseFloat(payload.quantity_produced);
      else payload.quantity_produced = null;
      if (payload.time_taken !== "") payload.time_taken = parseFloat(payload.time_taken);
      else payload.time_taken = null;

      await updateRecord(id, payload);
      toast.success("Record saved");
      setEditing(null);
      load();
    } catch {
      toast.error("Save failed");
    }
  };

  const markReviewed = async (r) => {
    try {
      await updateRecord(r.id, { is_reviewed: true });
      toast.success("Marked as reviewed");
      load();
    } catch {
      toast.error("Failed");
    }
  };

  const confColor = (v) => {
    if (v === undefined || v === null) return "#444";
    if (v >= 0.8) return "var(--ok)";
    if (v >= 0.5) return "var(--warn)";
    return "var(--danger)";
  };

  if (loading) return <div className="loading"><div className="spinner" /><div>Loading records...</div></div>;

  return (
    <div>
      <div className="page-header">
        <div className="page-title">Records</div>
        <div className="page-sub">Extracted data — review, edit, and validate</div>
      </div>

      <div className="search-bar">
        <input
          className="search-input"
          placeholder="Search by employee, work order, machine, operation..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, cursor: "pointer", whiteSpace: "nowrap" }}>
          <input type="checkbox" checked={filterErrors} onChange={(e) => setFilterErrors(e.target.checked)} />
          Errors only
        </label>
        <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, cursor: "pointer", whiteSpace: "nowrap" }}>
          <input type="checkbox" checked={filterUnreviewed} onChange={(e) => setFilterUnreviewed(e.target.checked)} />
          Unreviewed
        </label>
      </div>

      {records.length === 0 && (
        <div className="card" style={{ textAlign: "center", padding: 60, color: "var(--muted)", fontFamily: "Space Mono" }}>
          No records found
        </div>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        {records.map((r) => (
          <div key={r.id} className="card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16 }}>
              <div>
                <span style={{ fontFamily: "Space Mono", fontSize: 11, color: "var(--muted)" }}>REC #{r.id} · DOC #{r.document_id}</span>
                <div style={{ display: "flex", gap: 8, marginTop: 6 }}>
                  {r.has_errors && <span className="badge badge-danger">⚠ VALIDATION ERRORS</span>}
                  {r.is_reviewed && <span className="badge badge-accent">✓ REVIEWED</span>}
                  {!r.has_errors && !r.is_reviewed && <span className="badge badge-ok">CLEAN</span>}
                </div>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                {editing === r.id ? (
                  <>
                    <button className="btn btn-primary" onClick={() => saveEdit(r.id)}>Save</button>
                    <button className="btn btn-ghost" onClick={() => setEditing(null)}>Cancel</button>
                  </>
                ) : (
                  <>
                    <button className="btn btn-ghost" onClick={() => startEdit(r)}>Edit</button>
                    {!r.is_reviewed && (
                      <button className="btn btn-primary" onClick={() => markReviewed(r)}>✓ Review</button>
                    )}
                  </>
                )}
              </div>
            </div>

            {/* Validation Errors */}
            {r.validation_errors?.length > 0 && (
              <div className="error-list" style={{ marginBottom: 16 }}>
                {r.validation_errors.map((e, i) => (
                  <div key={i} className="error-item">
                    <span>▸</span>
                    <span><strong>{e.field}:</strong> {e.message}</span>
                  </div>
                ))}
              </div>
            )}

            {/* Fields */}
            <div className="form-grid">
              {FIELDS.map(({ key, label, type }) => {
                const conf = r.confidence_scores?.[key];
                const isErrorField = r.validation_errors?.some((e) => e.field === key);
                return (
                  <div key={key} className="form-group">
                    <div className="form-label">
                      {label}
                      {conf !== undefined && (
                        <span style={{ color: confColor(conf), fontSize: 10, fontFamily: "Space Mono" }}>
                          {Math.round(conf * 100)}%
                        </span>
                      )}
                    </div>
                    {editing === r.id ? (
                      <input
                        className={`form-input ${isErrorField ? "error" : ""}`}
                        type={type}
                        value={editData[key] ?? ""}
                        onChange={(e) => setEditData((d) => ({ ...d, [key]: e.target.value }))}
                      />
                    ) : (
                      <div style={{
                        fontFamily: "Space Mono",
                        fontSize: 13,
                        padding: "8px 10px",
                        background: "var(--bg)",
                        border: `1px solid ${isErrorField ? "var(--danger)" : "var(--border)"}`,
                        borderRadius: 4,
                        color: r[key] !== null && r[key] !== undefined ? "var(--text)" : "var(--muted)",
                        minHeight: 36,
                      }}>
                        {r[key] !== null && r[key] !== undefined ? String(r[key]) : "—"}
                      </div>
                    )}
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

            {/* Notes */}
            {(r.notes || editing === r.id) && (
              <div className="form-group" style={{ marginTop: 12 }}>
                <div className="form-label">Notes</div>
                {editing === r.id ? (
                  <textarea
                    className="form-input"
                    rows={2}
                    value={editData.notes ?? ""}
                    onChange={(e) => setEditData((d) => ({ ...d, notes: e.target.value }))}
                    style={{ resize: "vertical" }}
                  />
                ) : (
                  <div style={{ fontFamily: "Space Mono", fontSize: 12, color: "var(--muted)", padding: "8px 10px" }}>
                    {r.notes || "—"}
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
